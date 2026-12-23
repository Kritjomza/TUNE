export type Language = "th" | "en";

export type PlayConnection = "local" | "online";

export type GameMode = "teams" | "ffa" | "coop";

export type CategoryId =
  | "general"
  | "food"
  | "popculture"
  | "relationships"
  | "philosophy"
  | "party"
  | "custom";

export interface SpectrumCard {
  id: string;
  leftTh: string;
  rightTh: string;
  leftEn: string;
  rightEn: string;
  category: CategoryId;
  difficulty: 1 | 2 | 3; // 1 = intuitive, 2 = medium, 3 = spicy/nuanced
  isCustom?: boolean;
}

export interface CustomDeck {
  id: string;
  name: string;
  cards: SpectrumCard[];
  createdAt: number;
}

export interface RoomSettings {
  gameMode: GameMode;
  targetScore: number; // 10 | 15 | 20 (for teams/ffa/coop)
  useRoundLimit: boolean;
  maxRounds: number; // 6 | 10 | 14 | 20
  clueTimerSec: number; // 0 (off) | 30 | 60 | 90
  guessTimerSec: number; // 0 (off) | 30 | 60 | 90
  enabledCategories: CategoryId[];
  smartRandomizer: boolean;
  catchUpRule: boolean; // 2-team rule: hit 4pts while trailing -> bonus turn
  enableSteal: boolean; // 2-team rule: opposing team guesses Left / Right for +1
  includeCustomDeck: boolean;
  customOnly: boolean;
}

export type TeamId = "A" | "B";

export interface Player {
  id: string;
  name: string;
  team: TeamId;
  color: string;
  score: number;
  isHost: boolean;
  connected: boolean;
}

export type GamePhase =
  | "lobby"
  | "pass_to_psychic" // Local mode privacy curtain before Psychic peeks
  | "psychic_clue"    // Psychic views target, optionally rerolls, submits clue
  | "guessing"        // Guessers move dial and lock in
  | "opponent_steal"  // 2-Team mode: opposite team guesses Left or Right
  | "reveal"          // Shutter opens, ink stamp + confetti + score update
  | "game_over";      // Final podium & summary

export interface FfaGuess {
  playerId: string;
  angle: number; // 0..180
  locked: boolean;
}

export interface RoundRevealResult {
  pointsAwarded: number; // 0, 2, 3, 4 (for active team or coop)
  stealCorrect?: boolean;
  stealTeam?: TeamId;
  catchUpTriggered?: boolean;
  ffaScores?: Record<string, number>; // playerId -> points earned this round
  psychicBonus?: number; // FFA psychic gets bonus if players scored well
}

export interface RoundHistoryEntry {
  roundNumber: number;
  card: SpectrumCard;
  clue: string;
  targetAngle: number;
  guessAngle: number;
  pointsAwarded: number;
  psychicName: string;
  activeTeam?: TeamId;
}

export interface GameState {
  connection: PlayConnection;
  roomCode: string;
  phase: GamePhase;
  settings: RoomSettings;
  players: Player[];
  teamNames: { A: string; B: string };
  teamScores: { A: number; B: number };
  coopScore: number;
  coopCardsLeft: number;
  roundNumber: number;
  activeTeam: TeamId;
  psychicId: string;
  currentCard: SpectrumCard | null;
  targetAngle: number; // 14..166 degrees (safe inside semicircle)
  dialAngle: number;   // 0..180 degrees (current live needle position)
  clue: string;
  stealGuess: "left" | "right" | null;
  ffaGuesses: Record<string, FfaGuess>;
  localFfaTurnIndex: number; // For local FFA sequential guessing
  revealResult: RoundRevealResult | null;
  usedCardIds: string[];
  recentCategories: CategoryId[];
  customCards: SpectrumCard[];
  history: RoundHistoryEntry[];
  timerEndsAt: number | null; // epoch ms for countdown sync
  rerollsUsedThisRound: number;
  winnerText: string | null;
}

export type ReactionId = "fire" | "mindblown" | "thinking" | "clap" | "target";

export interface FloatingReaction {
  id: string;
  reaction: ReactionId;
  senderName: string;
  xPercent: number;
}

export type PeerAction =
  | { type: "JOIN"; player: { id: string; name: string } }
  | { type: "UPDATE_PLAYER"; playerId: string; name?: string; team?: TeamId }
  | { type: "SYNC_DIAL"; playerId: string; angle: number }
  | { type: "SUBMIT_CLUE"; playerId: string; clue: string }
  | { type: "REROLL_CARD"; playerId: string }
  | { type: "LOCK_GUESS"; playerId: string; angle: number }
  | { type: "SUBMIT_STEAL"; playerId: string; side: "left" | "right" }
  | { type: "SKIP_STEAL"; playerId: string }
  | { type: "FORCE_REVEAL"; playerId: string }
  | { type: "NEXT_ROUND"; playerId: string }
  | { type: "END_GAME"; playerId: string }
  | { type: "SYNC_CUSTOM_CARDS"; cards: SpectrumCard[] }
  | { type: "SEND_REACTION"; reaction: ReactionId; senderName: string };

export type PeerBroadcast =
  | { type: "STATE_SYNC"; state: GameState }
  | { type: "DIAL_PREVIEW"; angle: number; playerId: string }
  | { type: "REACTION_EVENT"; reaction: ReactionId; senderName: string }
  | { type: "ROOM_CLOSED" }
  | { type: "ERROR"; message: string };
