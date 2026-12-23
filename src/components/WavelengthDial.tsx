"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { sfx } from "@/lib/audio";
import {
  ZONE_HALF_WIDTH_2,
  ZONE_HALF_WIDTH_3,
  ZONE_HALF_WIDTH_4,
} from "@/lib/scoring";

export interface DialMarker {
  id: string;
  name: string;
  color: string;
  angle: number;
  points?: number;
}

interface WavelengthDialProps {
  /** Current dial needle angle: 0 (far left) .. 180 (far right) */
  angle: number;
  /** Target center angle: 0 .. 180 */
  targetAngle: number;
  /** Whether the paper shutter is open (revealing colored target wedges) */
  shutterOpen: boolean;
  /** Whether user can drag / click / nudge the dial needle */
  interactive?: boolean;
  /** Called whenever user changes dial angle */
  onAngleChange?: (angle: number) => void;
  /** Optional left/right mini labels under the semicircular edge */
  leftLabel?: string;
  rightLabel?: string;
  /** Optional multi-player pin markers for FFA reveal */
  markers?: DialMarker[];
  /** Optional compact sizing */
  compact?: boolean;
  /** Celebratory highlight when bullseye (4 pts) is hit */
  highlightBullseye?: boolean;
}

const CX = 240;
const CY = 228;
const R_OUTER = 192;
const R_INNER = 46;

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleDeg: number
) {
  const rad = ((180 - angleDeg) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy - radius * Math.sin(rad),
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
): string {
  const s = Math.max(0, Math.min(180, startDeg));
  const e = Math.max(0, Math.min(180, endDeg));
  if (e <= s) return "";

  const outerStart = polarToCartesian(cx, cy, rOuter, s);
  const outerEnd = polarToCartesian(cx, cy, rOuter, e);
  const innerEnd = polarToCartesian(cx, cy, rInner, e);
  const innerStart = polarToCartesian(cx, cy, rInner, s);
  const largeArc = e - s > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function WavelengthDial({
  angle,
  targetAngle,
  shutterOpen,
  interactive = false,
  onAngleChange,
  leftLabel,
  rightLabel,
  markers = [],
  compact = false,
  highlightBullseye = false,
}: WavelengthDialProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const needleGroupRef = useRef<SVGGElement | null>(null);
  const shutterGroupRef = useRef<SVGGElement | null>(null);
  const isDraggingRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const lastSoundStepRef = useRef<number>(Math.round(angle / 4));

  // Smooth spring needle physics writing directly to native SVG transform attribute
  const rawRotation = useMotionValue(angle - 90);
  const springRotation = useSpring(rawRotation, {
    stiffness: 380,
    damping: 25,
    mass: 0.62,
  });

  useEffect(() => {
    rawRotation.set(angle - 90);
  }, [angle, rawRotation]);

  useEffect(() => {
    const apply = (deg: number) => {
      if (needleGroupRef.current) {
        needleGroupRef.current.setAttribute(
          "transform",
          `rotate(${deg.toFixed(2)} ${CX} ${CY})`
        );
      }
    };
    apply(springRotation.get());
    return springRotation.on("change", apply);
  }, [springRotation]);

  // Smooth spring paper shutter writing directly to native SVG transform attribute
  const rawShutter = useMotionValue(shutterOpen ? 182 : 0);
  const springShutter = useSpring(rawShutter, {
    stiffness: 118,
    damping: 18,
    mass: 0.84,
  });

  useEffect(() => {
    rawShutter.set(shutterOpen ? 182 : 0);
  }, [shutterOpen, rawShutter]);

  useEffect(() => {
    const apply = (deg: number) => {
      if (shutterGroupRef.current) {
        shutterGroupRef.current.setAttribute(
          "transform",
          `rotate(${deg.toFixed(2)} ${CX} ${CY})`
        );
      }
    };
    apply(springShutter.get());
    return springShutter.on("change", apply);
  }, [springShutter]);

  const computeAngleFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      const vbX = ((clientX - rect.left) / rect.width) * 480;
      const vbY = ((clientY - rect.top) / rect.height) * 268;
      const dx = vbX - CX;
      const dy = CY - vbY;
      if (dy < -12) {
        return dx < 0 ? 0 : 180;
      }
      const rad = Math.atan2(Math.max(0, dy), dx);
      const deg = 180 - (rad * 180) / Math.PI;
      return Math.max(0, Math.min(180, Math.round(deg * 2) / 2));
    },
    []
  );

  const emitAngle = useCallback(
    (nextAngle: number) => {
      if (!onAngleChange) return;
      const step = Math.round(nextAngle / 4);
      if (step !== lastSoundStepRef.current) {
        lastSoundStepRef.current = step;
        sfx.playDialTick(nextAngle);
      }
      onAngleChange(nextAngle);
    },
    [onAngleChange]
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    isDraggingRef.current = true;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    const next = computeAngleFromClientPoint(e.clientX, e.clientY);
    if (next !== null) emitAngle(next);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || !isDraggingRef.current) return;
    const next = computeAngleFromClientPoint(e.clientX, e.clientY);
    if (next !== null) emitAngle(next);
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  // Keyboard fine tuning
  useEffect(() => {
    if (!interactive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        emitAngle(Math.max(0, angle - (e.shiftKey ? 5 : 1.5)));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        emitAngle(Math.min(180, angle + (e.shiftKey ? 5 : 1.5)));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [interactive, angle, emitAngle]);

  // Dynamic ambient polarity tint (left = coral, right = sky-blue, center = warm butter)
  const leftStrength = Math.max(0, (90 - angle) / 90);
  const rightStrength = Math.max(0, (angle - 90) / 90);
  const haloStyle: React.CSSProperties = {
    background: highlightBullseye
      ? "radial-gradient(ellipse 75% 65% at 50% 80%, rgba(255, 94, 91, 0.28), rgba(255, 209, 102, 0.2), transparent 72%)"
      : `radial-gradient(ellipse 70% 60% at ${25 + (angle / 180) * 50}% 75%, rgba(255, 107, 91, ${(
          0.08 +
          leftStrength * 0.18
        ).toFixed(2)}), rgba(62, 149, 229, ${(0.08 + rightStrength * 0.18).toFixed(
          2
        )}), transparent 72%)`,
  };

  // Zone wedge paths
  const left2 = describeAnnularSector(
    CX,
    CY,
    R_INNER,
    R_OUTER,
    targetAngle - ZONE_HALF_WIDTH_2,
    targetAngle - ZONE_HALF_WIDTH_3
  );
  const left3 = describeAnnularSector(
    CX,
    CY,
    R_INNER,
    R_OUTER,
    targetAngle - ZONE_HALF_WIDTH_3,
    targetAngle - ZONE_HALF_WIDTH_4
  );
  const center4 = describeAnnularSector(
    CX,
    CY,
    R_INNER,
    R_OUTER,
    targetAngle - ZONE_HALF_WIDTH_4,
    targetAngle + ZONE_HALF_WIDTH_4
  );
  const right3 = describeAnnularSector(
    CX,
    CY,
    R_INNER,
    R_OUTER,
    targetAngle + ZONE_HALF_WIDTH_4,
    targetAngle + ZONE_HALF_WIDTH_3
  );
  const right2 = describeAnnularSector(
    CX,
    CY,
    R_INNER,
    R_OUTER,
    targetAngle + ZONE_HALF_WIDTH_3,
    targetAngle + ZONE_HALF_WIDTH_2
  );

  const labelRadius = R_OUTER - 26;
  const starRadius = R_OUTER - 50;
  const posL2 = polarToCartesian(
    CX,
    CY,
    labelRadius,
    targetAngle - (ZONE_HALF_WIDTH_2 + ZONE_HALF_WIDTH_3) / 2
  );
  const posL3 = polarToCartesian(
    CX,
    CY,
    labelRadius,
    targetAngle - (ZONE_HALF_WIDTH_3 + ZONE_HALF_WIDTH_4) / 2
  );
  const posC4 = polarToCartesian(CX, CY, labelRadius, targetAngle);
  const posStar = polarToCartesian(CX, CY, starRadius, targetAngle);
  const posR3 = polarToCartesian(
    CX,
    CY,
    labelRadius,
    targetAngle + (ZONE_HALF_WIDTH_3 + ZONE_HALF_WIDTH_4) / 2
  );
  const posR2 = polarToCartesian(
    CX,
    CY,
    labelRadius,
    targetAngle + (ZONE_HALF_WIDTH_2 + ZONE_HALF_WIDTH_3) / 2
  );

  const ticks = Array.from({ length: 37 }, (_, i) => i * 5);

  return (
    <motion.div
      animate={
        highlightBullseye
          ? { scale: [1, 1.028, 1], rotate: [0, -0.8, 0.8, 0] }
          : { scale: 1, rotate: 0 }
      }
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={`relative mx-auto w-full select-none ${
        compact ? "max-w-[360px]" : "max-w-[550px]"
      }`}
    >
      {/* Dynamic Polarity Warmth Halo behind dial */}
      <div
        aria-hidden="true"
        style={haloStyle}
        className="pointer-events-none absolute -inset-x-4 -inset-y-3 rounded-full transition-all duration-300"
      />

      <svg
        ref={svgRef}
        viewBox="0 0 480 268"
        role="slider"
        aria-label="TUNE! Dial"
        aria-valuemin={0}
        aria-valuemax={180}
        aria-valuenow={Math.round(angle)}
        tabIndex={interactive ? 0 : -1}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative h-auto w-full overflow-visible touch-none ${
          interactive ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <defs>
          <clipPath id="dial-wheel-clip">
            <path
              d={`M ${CX - R_OUTER} ${CY} A ${R_OUTER} ${R_OUTER} 0 0 1 ${CX + R_OUTER} ${CY} Z`}
            />
          </clipPath>

          {/* Playful striped pastel-kraft shutter pattern */}
          <pattern
            id="kraft-hatch"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(35)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="12"
              stroke="#B89F82"
              strokeWidth="1.3"
              strokeOpacity="0.28"
            />
          </pattern>

          <linearGradient id="shutter-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EFE4CF" />
            <stop offset="50%" stopColor="#E6D7BC" />
            <stop offset="100%" stopColor="#DFCEAF" />
          </linearGradient>

          <linearGradient id="dial-face-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFF5F0" />
            <stop offset="50%" stopColor="#FFFDF7" />
            <stop offset="100%" stopColor="#F0F8FF" />
          </linearGradient>

          <filter
            id="tabletop-dial-shadow"
            x="-12%"
            y="-12%"
            width="124%"
            height="135%"
          >
            <feDropShadow
              dx="0"
              dy="8"
              stdDeviation="8"
              floodColor="#27221E"
              floodOpacity="0.14"
            />
          </filter>
        </defs>

        {/* Tactile 3D Board-Game Outer Housing (with warm bottom lip) */}
        <path
          d={`M ${CX - R_OUTER - 14} ${CY + 8} A ${R_OUTER + 14} ${R_OUTER + 14} 0 0 1 ${CX + R_OUTER + 14} ${CY + 8} L ${CX + R_OUTER + 14} ${CY + 24} Q ${CX + R_OUTER + 14} ${CY + 34} ${CX + R_OUTER + 2} ${CY + 34} L ${CX - R_OUTER - 2} ${CY + 34} Q ${CX - R_OUTER - 14} ${CY + 34} ${CX - R_OUTER - 14} ${CY + 24} Z`}
          fill="#2C2622"
          opacity="0.13"
          transform="translate(0, 4)"
        />
        <path
          d={`M ${CX - R_OUTER - 14} ${CY + 6} A ${R_OUTER + 14} ${R_OUTER + 14} 0 0 1 ${CX + R_OUTER + 14} ${CY + 6} L ${CX + R_OUTER + 14} ${CY + 20} Q ${CX + R_OUTER + 14} ${CY + 30} ${CX + R_OUTER + 2} ${CY + 30} L ${CX - R_OUTER - 2} ${CY + 30} Q ${CX - R_OUTER - 14} ${CY + 30} ${CX - R_OUTER - 14} ${CY + 20} Z`}
          fill="#FFFFFF"
          stroke="#38312B"
          strokeOpacity="0.28"
          strokeWidth="1.8"
          filter="url(#tabletop-dial-shadow)"
        />

        {/* Subtle colorful left/right accent bar along bezel base */}
        <line
          x1={CX - R_OUTER - 4}
          y1={CY + 4}
          x2={CX - 34}
          y2={CY + 4}
          stroke="#FF8C7A"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        <line
          x1={CX + 34}
          y1={CY + 4}
          x2={CX + R_OUTER + 4}
          y2={CY + 4}
          stroke="#6EC1F8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />

        {/* Dial inner cream-tinted wheel face */}
        <g clipPath="url(#dial-wheel-clip)">
          <rect
            x={CX - R_OUTER}
            y={CY - R_OUTER}
            width={R_OUTER * 2}
            height={R_OUTER}
            fill="url(#dial-face-grad)"
          />

          {/* Concentric game radar arcs */}
          <circle
            cx={CX}
            cy={CY}
            r={R_OUTER - 40}
            fill="none"
            stroke="#CBBFA9"
            strokeWidth="1.1"
            strokeDasharray="4 5"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R_OUTER - 92}
            fill="none"
            stroke="#D6CCB9"
            strokeWidth="1"
            strokeDasharray="3 6"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R_OUTER - 134}
            fill="none"
            stroke="#E0D8C8"
            strokeWidth="1"
          />

          {/* Vivid Candy-Risograph Target Score Wedges */}
          <g>
            {left2 && (
              <path
                d={left2}
                fill="#7BC8FA"
                stroke="#27221E"
                strokeWidth="1.4"
                strokeOpacity="0.45"
              />
            )}
            {left3 && (
              <path
                d={left3}
                fill="#FFD166"
                stroke="#27221E"
                strokeWidth="1.4"
                strokeOpacity="0.45"
              />
            )}
            {center4 && (
              <path
                d={center4}
                fill={highlightBullseye ? "#FF4742" : "#FF645B"}
                stroke="#27221E"
                strokeWidth="1.6"
                strokeOpacity="0.6"
              />
            )}
            {right3 && (
              <path
                d={right3}
                fill="#FFD166"
                stroke="#27221E"
                strokeWidth="1.4"
                strokeOpacity="0.45"
              />
            )}
            {right2 && (
              <path
                d={right2}
                fill="#7BC8FA"
                stroke="#27221E"
                strokeWidth="1.4"
                strokeOpacity="0.45"
              />
            )}

            {/* Point Badges + Tiny Bullseye Star */}
            <g
              fontFamily="var(--font-fredoka), sans-serif"
              fontWeight="700"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#27221E"
            >
              {targetAngle - ZONE_HALF_WIDTH_2 >= 2 && (
                <text x={posL2.x} y={posL2.y} fontSize="14" fill="#174D7A">
                  2
                </text>
              )}
              {targetAngle - ZONE_HALF_WIDTH_3 >= 2 && (
                <text x={posL3.x} y={posL3.y} fontSize="15" fill="#7A4C00">
                  3
                </text>
              )}
              <text x={posC4.x} y={posC4.y} fontSize="16" fill="#FFFFFF">
                4
              </text>
              {/* Tiny crisp white 4-pt star inside the Bullseye wedge */}
              <path
                d={`M ${posStar.x} ${posStar.y - 6} L ${posStar.x + 1.8} ${posStar.y - 1.8} L ${posStar.x + 6} ${posStar.y} L ${posStar.x + 1.8} ${posStar.y + 1.8} L ${posStar.x} ${posStar.y + 6} L ${posStar.x - 1.8} ${posStar.y + 1.8} L ${posStar.x - 6} ${posStar.y} L ${posStar.x - 1.8} ${posStar.y - 1.8} Z`}
                fill="#FFF4D6"
                opacity="0.92"
              />
              {targetAngle + ZONE_HALF_WIDTH_3 <= 178 && (
                <text x={posR3.x} y={posR3.y} fontSize="15" fill="#7A4C00">
                  3
                </text>
              )}
              {targetAngle + ZONE_HALF_WIDTH_2 <= 178 && (
                <text x={posR2.x} y={posR2.y} fontSize="14" fill="#174D7A">
                  2
                </text>
              )}
            </g>
          </g>

          {/* Animated Kraft Paper Shutter Curtain (native SVG pivot around CX, CY) */}
          <g
            ref={shutterGroupRef}
            transform={`rotate(${shutterOpen ? 182 : 0} ${CX} ${CY})`}
          >
            <path
              d={`M ${CX - R_OUTER - 4} ${CY + 2} A ${R_OUTER + 4} ${R_OUTER + 4} 0 0 1 ${CX + R_OUTER + 4} ${CY + 2} Z`}
              fill="url(#shutter-grad)"
              stroke="#38312B"
              strokeWidth="1.6"
              strokeOpacity="0.4"
            />
            <path
              d={`M ${CX - R_OUTER - 4} ${CY + 2} A ${R_OUTER + 4} ${R_OUTER + 4} 0 0 1 ${CX + R_OUTER + 4} ${CY + 2} Z`}
              fill="url(#kraft-hatch)"
            />
            <path
              d={`M ${CX - R_OUTER + 18} ${CY - 2} A ${R_OUTER - 18} ${R_OUTER - 18} 0 0 1 ${CX + R_OUTER - 18} ${CY - 2}`}
              fill="none"
              stroke="#9C876E"
              strokeWidth="1.4"
              strokeDasharray="6 5"
            />
            {/* Playful Wavelength emblem stamped on shutter */}
            <g
              transform={`translate(${CX}, ${CY - 100})`}
              stroke="#7A6955"
              strokeWidth="2"
              fill="none"
              opacity="0.72"
            >
              <circle cx="0" cy="0" r="28" fill="#FAF6ED" fillOpacity="0.55" strokeDasharray="4 4" />
              <path
                d="M -16 0 Q -8 -12 0 0 T 16 0"
                strokeLinecap="round"
                strokeWidth="2.6"
                stroke="#C84B3D"
              />
            </g>
          </g>
        </g>

        {/* Crisp semicircle bezel rim & graduation ticks */}
        <path
          d={`M ${CX - R_OUTER} ${CY} A ${R_OUTER} ${R_OUTER} 0 0 1 ${CX + R_OUTER} ${CY}`}
          fill="none"
          stroke="#27221E"
          strokeWidth="2.2"
          strokeOpacity="0.65"
        />

        <g>
          {ticks.map((deg) => {
            const isMajor = deg % 30 === 0;
            const isMid = deg % 15 === 0;
            const len = isMajor ? 12 : isMid ? 7 : 4;
            const p1 = polarToCartesian(CX, CY, R_OUTER, deg);
            const p2 = polarToCartesian(CX, CY, R_OUTER - len, deg);
            return (
              <line
                key={deg}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#27221E"
                strokeWidth={isMajor ? 1.8 : 1}
                strokeOpacity={isMajor ? 0.6 : 0.28}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* FFA Multi-player pin markers during reveal */}
        {markers.map((m) => {
          const tip = polarToCartesian(CX, CY, R_OUTER - 6, m.angle);
          const outer = polarToCartesian(CX, CY, R_OUTER + 20, m.angle);
          const pivotLine = polarToCartesian(CX, CY, R_INNER + 4, m.angle);
          return (
            <motion.g
              key={m.id}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 340, damping: 18 }}
            >
              <line
                x1={pivotLine.x}
                y1={pivotLine.y}
                x2={tip.x}
                y2={tip.y}
                stroke={m.color}
                strokeWidth="2.4"
                strokeDasharray="4 3"
                strokeOpacity="0.9"
              />
              <circle
                cx={outer.x}
                cy={outer.y}
                r="12"
                fill={m.color}
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text
                x={outer.x}
                y={outer.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="10"
                fontWeight="700"
                fill="#FFFFFF"
                fontFamily="var(--font-fredoka), sans-serif"
              >
                {m.name.slice(0, 2).toUpperCase()}
              </text>
            </motion.g>
          );
        })}

        {/* Spring-Animated Tactile Coral-Red Game Needle */}
        {markers.length === 0 && (
          <g
            ref={needleGroupRef}
            transform={`rotate(${angle - 90} ${CX} ${CY})`}
          >
            {/* Soft elevation shadow */}
            <path
              d={`M ${CX - 5} ${CY} L ${CX - 1.5} ${CY - R_OUTER + 10} L ${CX + 1.5} ${CY - R_OUTER + 10} L ${CX + 5} ${CY} Z`}
              fill="#27221E"
              opacity="0.16"
              transform="translate(2.5, 3)"
            />
            {/* Main vibrant crimson needle */}
            <path
              d={`M ${CX - 6} ${CY} L ${CX - 1.8} ${CY - R_OUTER + 7} Q ${CX} ${CY - R_OUTER + 1} ${CX + 1.8} ${CY - R_OUTER + 7} L ${CX + 6} ${CY} Z`}
              fill="#FF5A4E"
              stroke="#27221E"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Interactive grip thumb-knob + subtle drag pulse */}
            {interactive && (
              <g>
                {isDragging && (
                  <circle
                    cx={CX}
                    cy={CY - R_OUTER + 44}
                    r="16"
                    fill="#FF5A4E"
                    opacity="0.2"
                  />
                )}
                <circle
                  cx={CX}
                  cy={CY - R_OUTER + 44}
                  r="9.5"
                  fill="#FFFFFF"
                  stroke="#FF5A4E"
                  strokeWidth="3"
                />
                <circle cx={CX} cy={CY - R_OUTER + 44} r="2.5" fill="#FF5A4E" />
              </g>
            )}
          </g>
        )}

        {/* Base ruler bar */}
        <line
          x1={CX - R_OUTER - 6}
          y1={CY}
          x2={CX + R_OUTER + 6}
          y2={CY}
          stroke="#27221E"
          strokeWidth="2.2"
          strokeOpacity="0.65"
          strokeLinecap="round"
        />

        {/* Center Tactile Pivot Cap + Coral Rivet */}
        <path
          d={`M ${CX - 32} ${CY} A 32 32 0 0 1 ${CX + 32} ${CY} Z`}
          fill="#FFFFFF"
          stroke="#27221E"
          strokeWidth="2"
          strokeOpacity="0.72"
        />
        <circle
          cx={CX}
          cy={CY - 2}
          r="11"
          fill="#FF6B5B"
          stroke="#27221E"
          strokeWidth="1.8"
        />
        <circle cx={CX - 2.5} cy={CY - 4.5} r="2.8" fill="#FFFFFF" opacity="0.78" />

        {/* Left / Right pole labels along base housing */}
        {leftLabel && (
          <text
            x={CX - R_OUTER + 2}
            y={CY + 20}
            fontSize="11.5"
            fontWeight="700"
            fill="#C84B3D"
            textAnchor="start"
          >
            ◄ {leftLabel.length > 17 ? leftLabel.slice(0, 16) + "…" : leftLabel}
          </text>
        )}
        {rightLabel && (
          <text
            x={CX + R_OUTER - 2}
            y={CY + 20}
            fontSize="11.5"
            fontWeight="700"
            fill="#2870B5"
            textAnchor="end"
          >
            {rightLabel.length > 17 ? rightLabel.slice(0, 16) + "…" : rightLabel}{" "}
            ►
          </text>
        )}
      </svg>
    </motion.div>
  );
}
