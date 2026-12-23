/**
 * Wavelength Dial Scoring Geometry (0..180 degrees)
 *
 * Standard Wavelength target strip spans ~36 degrees total:
 * - Bullseye (4 pts): ±3.6 deg from targetAngle (total 7.2 deg)
 * - Inner    (3 pts): ±10.8 deg from targetAngle (each side 7.2 deg)
 * - Outer    (2 pts): ±18.0 deg from targetAngle (each side 7.2 deg)
 */

export const ZONE_HALF_WIDTH_4 = 4.0;
export const ZONE_HALF_WIDTH_3 = 11.5;
export const ZONE_HALF_WIDTH_2 = 19.0;

export function calculateDialPoints(
  targetAngle: number,
  guessAngle: number
): 0 | 2 | 3 | 4 {
  const diff = Math.abs(targetAngle - guessAngle);
  if (diff <= ZONE_HALF_WIDTH_4) return 4;
  if (diff <= ZONE_HALF_WIDTH_3) return 3;
  if (diff <= ZONE_HALF_WIDTH_2) return 2;
  return 0;
}

/**
 * Evaluates the opposing team's Left / Right steal call in 2-Team mode.
 * If the active team hit a 4-point bullseye, the opposing team cannot steal
 * (classic Wavelength rule: bullseye blocks the steal bonus).
 * Otherwise, if targetAngle < guessAngle -> "left", targetAngle > guessAngle -> "right".
 */
export function evaluateStealCall(
  targetAngle: number,
  guessAngle: number,
  stealCall: "left" | "right" | null
): boolean {
  if (!stealCall) return false;
  const activePoints = calculateDialPoints(targetAngle, guessAngle);
  if (activePoints === 4) return false;
  if (stealCall === "left") return targetAngle < guessAngle;
  return targetAngle > guessAngle;
}

/**
 * Computes FFA Psychic bonus:
 * Rewards the Psychic for giving a calibrated clue that helps guessers score!
 */
export function calculateFfaPsychicBonus(guesserPoints: number[]): number {
  if (guesserPoints.length === 0) return 0;
  const avg =
    guesserPoints.reduce((sum, p) => sum + p, 0) / guesserPoints.length;
  if (avg >= 3.2) return 3;
  if (avg >= 2.0) return 2;
  if (avg >= 1.0) return 1;
  return 0;
}

export const PLAYER_COLORS = [
  "#D87259", // Terracotta Coral
  "#4A7FA7", // Fountain Pen Blue
  "#4A8B66", // Matcha Sage
  "#745B9A", // Lavender Ink
  "#B58724", // Honey Ochre
  "#B4496D", // Berry Rose
  "#3E7D7D", // Teal Ink
  "#8C5E3C", // Kraft Espresso
];

export function generateRoomCode(): string {
  // Unambiguous uppercase letters & digits (no O/0/I/1)
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
