"use client";

/**
 * Cozy Paper-Stationery Procedural BGM Engine (Web Audio API).
 * Zero external audio assets — generates warm electric-piano chords,
 * wooden marimba/kalimba motifs, felt bass, and soft paper-brush percussion.
 *
 * Supports two seamlessly crossfading themes:
 * - "menu": Relaxed 92 BPM F-major cozy café/stationery ambience
 * - "game": Playful 108 BPM C-major tabletop party groove
 */

export type BgmTrack = "menu" | "game";

interface ChordBar {
  bass: number;
  bassAlt: number;
  chord: number[];
}

// Note frequency helper (MIDI note number -> Hz)
function midi(n: number): number {
  return 440 * Math.pow(2, (n - 69) / 12);
}

// 8-bar cozy stationery café progression (F Major)
const MENU_BARS: ChordBar[] = [
  { bass: midi(41), bassAlt: midi(48), chord: [midi(53), midi(57), midi(60), midi(64)] }, // Fmaj7
  { bass: midi(38), bassAlt: midi(45), chord: [midi(53), midi(57), midi(60), midi(64)] }, // Dm9
  { bass: midi(43), bassAlt: midi(50), chord: [midi(55), midi(58), midi(62), midi(65)] }, // Gm7
  { bass: midi(36), bassAlt: midi(43), chord: [midi(55), midi(58), midi(62), midi(64)] }, // C9
  { bass: midi(41), bassAlt: midi(48), chord: [midi(53), midi(57), midi(60), midi(64)] }, // Fmaj7
  { bass: midi(45), bassAlt: midi(52), chord: [midi(57), midi(60), midi(64), midi(67)] }, // Am7
  { bass: midi(46), bassAlt: midi(53), chord: [midi(58), midi(62), midi(65), midi(69)] }, // Bbmaj7
  { bass: midi(36), bassAlt: midi(43), chord: [midi(55), midi(58), midi(62), midi(69)] }, // C13
];

// Sparse, lyrical kalimba/marimba melody over 64 eighth-note steps (0 = rest)
const MENU_MELODY: number[] = [
  // Bar 1 (Fmaj7)
  0, 0, midi(72), 0, midi(69), 0, midi(67), 0,
  // Bar 2 (Dm9)
  midi(65), 0, 0, midi(69), 0, 0, midi(72), 0,
  // Bar 3 (Gm7)
  midi(74), 0, 0, midi(72), midi(69), 0, midi(67), 0,
  // Bar 4 (C9)
  midi(69), 0, midi(67), 0, 0, 0, 0, 0,
  // Bar 5 (Fmaj7)
  0, 0, midi(72), 0, midi(74), 0, midi(77), 0,
  // Bar 6 (Am7)
  midi(76), 0, 0, midi(72), 0, 0, midi(69), 0,
  // Bar 7 (Bbmaj7)
  midi(74), 0, midi(72), 0, midi(69), 0, midi(65), 0,
  // Bar 8 (C13)
  midi(67), 0, 0, midi(69), 0, 0, 0, 0,
];

// 8-bar playful tabletop party groove (C Major)
const GAME_BARS: ChordBar[] = [
  { bass: midi(36), bassAlt: midi(43), chord: [midi(52), midi(55), midi(59), midi(62)] }, // Cmaj7
  { bass: midi(45), bassAlt: midi(40), chord: [midi(52), midi(55), midi(57), midi(60)] }, // Am7
  { bass: midi(38), bassAlt: midi(45), chord: [midi(53), midi(57), midi(60), midi(64)] }, // Dm9
  { bass: midi(43), bassAlt: midi(38), chord: [midi(53), midi(57), midi(59), midi(64)] }, // G13
  { bass: midi(40), bassAlt: midi(47), chord: [midi(52), midi(55), midi(59), midi(62)] }, // Em7
  { bass: midi(45), bassAlt: midi(40), chord: [midi(55), midi(57), midi(60), midi(64)] }, // Am7
  { bass: midi(41), bassAlt: midi(48), chord: [midi(53), midi(57), midi(60), midi(64)] }, // Fmaj7
  { bass: midi(43), bassAlt: midi(47), chord: [midi(53), midi(55), midi(59), midi(62)] }, // G9
];

// Bouncy marimba melody over 64 eighth-note steps (0 = rest)
const GAME_MELODY: number[] = [
  // Bar 1 (Cmaj7)
  midi(72), 0, midi(76), 0, 0, midi(79), 0, midi(76),
  // Bar 2 (Am7)
  0, midi(74), midi(72), 0, midi(69), 0, 0, 0,
  // Bar 3 (Dm9)
  midi(74), 0, midi(76), 0, 0, midi(72), 0, midi(69),
  // Bar 4 (G13)
  midi(71), 0, 0, midi(74), 0, 0, 0, 0,
  // Bar 5 (Em7)
  midi(76), 0, midi(79), 0, 0, midi(81), 0, midi(79),
  // Bar 6 (Am7)
  0, midi(76), midi(74), 0, midi(72), 0, 0, 0,
  // Bar 7 (Fmaj7)
  midi(77), 0, midi(76), 0, midi(74), 0, midi(72), 0,
  // Bar 8 (G9)
  midi(74), 0, 0, midi(71), 0, 0, 0, 0,
];

const BGM_STORAGE_KEY = "wavelength_bgm_enabled";
const MASTER_VOLUME = 0.24;

class StationeryBgmEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private lowpass: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private enabled = true;
  private unlocked = false;
  private hidden = false;
  private track: BgmTrack = "menu";

  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  private currentStep = 0;

  constructor() {
    if (typeof window !== "undefined") {
      try {
        const saved = window.localStorage.getItem(BGM_STORAGE_KEY);
        if (saved === "false") this.enabled = false;
      } catch {
        // ignore storage errors
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getTrack(): BgmTrack {
    return this.track;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      this.ctx = new AudioCtx();

      // Warm global low-pass filter so everything sounds soft & lo-fi stationery
      this.lowpass = this.ctx.createBiquadFilter();
      this.lowpass.type = "lowpass";
      this.lowpass.frequency.value = 2400;
      this.lowpass.Q.value = 0.5;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.lowpass.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Pre-build a short white-noise buffer for soft paper-brush shakers
      const len = Math.floor(this.ctx.sampleRate * 0.08);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return this.ctx;
  }

  /** Call on the first user gesture (pointerdown / keydown) to satisfy browser autoplay policy */
  public unlock(): void {
    this.unlocked = true;
    if (!this.enabled || this.hidden) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().then(() => {
        if (this.enabled && !this.hidden) {
          this.startScheduler();
        }
      }).catch(() => {});
    } else {
      this.startScheduler();
    }
  }

  public setEnabled(enable: boolean): void {
    this.enabled = enable;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(BGM_STORAGE_KEY, String(enable));
      } catch {
        // ignore
      }
    }

    if (enable) {
      this.unlocked = true;
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      if (!this.hidden) {
        this.startScheduler();
      }
    } else {
      this.fadeOutAndStop();
    }
  }

  public setTrack(nextTrack: BgmTrack): void {
    if (this.track === nextTrack) return;
    this.track = nextTrack;

    // Gentle dip & reset phrase on track switch for a smooth transition
    if (this.ctx && this.masterGain && this.schedulerTimer !== null) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(this.masterGain.gain.value, 0.0001),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.02, now + 0.28);
      this.masterGain.gain.linearRampToValueAtTime(MASTER_VOLUME, now + 0.75);
      this.currentStep = 0;
    } else {
      this.currentStep = 0;
    }
  }

  public setDocumentHidden(isHidden: boolean): void {
    this.hidden = isHidden;
    if (isHidden) {
      this.fadeOutAndStop(0.15);
    } else if (this.enabled && this.unlocked) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      this.startScheduler();
    }
  }

  /** Briefly duck BGM during dramatic reveal or victory fanfare */
  public duck(durationSec = 1.0): void {
    if (!this.ctx || !this.masterGain || this.schedulerTimer === null) return;
    if (!this.enabled || this.hidden) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );
    this.masterGain.gain.linearRampToValueAtTime(MASTER_VOLUME * 0.35, now + 0.08);
    this.masterGain.gain.setValueAtTime(
      MASTER_VOLUME * 0.35,
      now + Math.max(0.2, durationSec - 0.35)
    );
    this.masterGain.gain.linearRampToValueAtTime(MASTER_VOLUME, now + durationSec);
  }

  public stop(): void {
    this.fadeOutAndStop(0.1);
  }

  private startScheduler(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(
      Math.max(this.masterGain.gain.value, 0.0001),
      now
    );
    this.masterGain.gain.linearRampToValueAtTime(MASTER_VOLUME, now + 0.65);

    if (this.schedulerTimer !== null) return;

    this.nextStepTime = now + 0.08;
    this.schedulerTimer = window.setInterval(() => this.schedulerTick(), 60);
  }

  private fadeOutAndStop(fadeSec = 0.25): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(
        Math.max(this.masterGain.gain.value, 0.0001),
        now
      );
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    }
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.enabled || this.hidden) return;
    const lookahead = 0.18;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      const bpm = this.track === "menu" ? 92 : 108;
      const eighthNoteSec = 60 / bpm / 2;
      // Subtle cozy swing on odd eighth notes
      const swing = this.currentStep % 2 === 0 ? 1.04 : 0.96;
      this.nextStepTime += eighthNoteSec * swing;
      this.currentStep = (this.currentStep + 1) % 64;
    }
  }

  private scheduleStep(step: number, time: number): void {
    if (!this.ctx || !this.lowpass) return;

    const barIndex = Math.floor(step / 8);
    const beatInBar = step % 8;
    const isMenu = this.track === "menu";
    const bar = isMenu ? MENU_BARS[barIndex] : GAME_BARS[barIndex];
    const melodyNote = isMenu ? MENU_MELODY[step] : GAME_MELODY[step];

    // 1. Warm Rhodes / Electric Piano chords
    if (isMenu) {
      if (beatInBar === 0) {
        this.playEpianoChord(bar.chord, time, 1.45, 0.14);
      } else if (beatInBar === 5) {
        // Gentle syncopated warm comp
        this.playEpianoChord(bar.chord.slice(1), time, 0.55, 0.075);
      }
    } else {
      // Playful bossa/tabletop chord rhythm
      if (beatInBar === 0) {
        this.playEpianoChord(bar.chord, time, 0.55, 0.13);
      } else if (beatInBar === 3) {
        this.playEpianoChord(bar.chord, time, 0.48, 0.1);
      } else if (beatInBar === 6) {
        this.playEpianoChord(bar.chord.slice(1), time, 0.35, 0.085);
      }
    }

    // 2. Warm Felt Upright Bass
    if (beatInBar === 0) {
      this.playBass(bar.bass, time, isMenu ? 1.1 : 0.45, isMenu ? 0.22 : 0.25);
    } else if (!isMenu && beatInBar === 4) {
      this.playBass(bar.bassAlt, time, 0.38, 0.2);
    } else if (isMenu && beatInBar === 4) {
      this.playBass(bar.bassAlt, time, 0.85, 0.15);
    }

    // 3. Wooden Marimba / Kalimba Melody
    if (melodyNote > 0) {
      this.playMarimba(
        melodyNote,
        time,
        isMenu ? 0.42 : 0.28,
        isMenu ? 0.13 : 0.15
      );
    }

    // 4. Soft Paper-Brush Shaker & Pencil Tap (Gameplay track only for light party bounce)
    if (!isMenu) {
      if (beatInBar % 2 === 1) {
        this.playBrushShaker(time, beatInBar === 3 || beatInBar === 7 ? 0.045 : 0.025);
      }
      if (beatInBar === 2 || beatInBar === 6) {
        this.playWoodTap(time, 0.032);
      }
    }
  }

  private playEpianoChord(
    freqs: number[],
    time: number,
    duration: number,
    velocity: number
  ): void {
    if (!this.ctx || !this.lowpass) return;
    const perNoteGain = velocity / Math.max(1, freqs.length);

    freqs.forEach((freq, idx) => {
      if (!this.ctx || !this.lowpass) return;
      // Tiny strum delay (8ms per note) makes it feel human & acoustic
      const t = time + idx * 0.008;
      const osc = this.ctx.createOscillator();
      const harmonic = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const harmGain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);

      harmonic.type = "triangle";
      harmonic.frequency.setValueAtTime(freq * 2, t);
      harmGain.gain.setValueAtTime(0.18, t);
      harmGain.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.25, duration * 0.4));

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(perNoteGain, t + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);

      osc.connect(gain);
      harmonic.connect(harmGain);
      harmGain.connect(gain);
      gain.connect(this.lowpass);

      osc.start(t);
      harmonic.start(t);
      osc.stop(t + duration + 0.04);
      harmonic.stop(t + duration + 0.04);
    });
  }

  private playBass(
    freq: number,
    time: number,
    duration: number,
    velocity: number
  ): void {
    if (!this.ctx || !this.lowpass) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    gain.connect(this.lowpass);

    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  private playMarimba(
    freq: number,
    time: number,
    duration: number,
    velocity: number
  ): void {
    if (!this.ctx || !this.lowpass) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(gain);
    gain.connect(this.lowpass);

    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  private playBrushShaker(time: number, velocity: number): void {
    if (!this.ctx || !this.lowpass || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(4200, time);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(velocity, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.055);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.lowpass);

    src.start(time);
    src.stop(time + 0.065);
  }

  private playWoodTap(time: number, velocity: number): void {
    if (!this.ctx || !this.lowpass) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(760, time);
    osc.frequency.exponentialRampToValueAtTime(340, time + 0.025);

    gain.gain.setValueAtTime(velocity, time);
    gain.gain.exponentialRampToValueAtTime(0.0005, time + 0.03);

    osc.connect(gain);
    gain.connect(this.lowpass);

    osc.start(time);
    osc.stop(time + 0.035);
  }
}

export const bgm = new StationeryBgmEngine();
