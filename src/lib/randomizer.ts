import { BUILTIN_SPECTRUMS } from "@/data/spectrums";
import type {
  CategoryId,
  CustomDeck,
  RoomSettings,
  SpectrumCard,
} from "@/types/game";

const CUSTOM_CARDS_KEY = "wavelength_custom_cards_v1";
const SAVED_DECKS_KEY = "wavelength_saved_decks_v1";

export function loadCustomCards(): SpectrumCard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCards(cards: SpectrumCard[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_CARDS_KEY, JSON.stringify(cards));
  } catch {
    // ignore quota errors
  }
}

export function loadSavedDecks(): CustomDeck[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SAVED_DECKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSavedDecks(decks: CustomDeck[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVED_DECKS_KEY, JSON.stringify(decks));
  } catch {
    // ignore quota errors
  }
}

/**
 * Builds the active card pool based on room settings and custom cards.
 */
export function getActiveCardPool(
  settings: RoomSettings,
  customCards: SpectrumCard[]
): SpectrumCard[] {
  if (settings.customOnly && customCards.length > 0) {
    return [...customCards];
  }

  const enabledSet = new Set<CategoryId>(settings.enabledCategories);
  const builtIn = BUILTIN_SPECTRUMS.filter((c) => enabledSet.has(c.category));

  const pool = [...builtIn];
  if (settings.includeCustomDeck && customCards.length > 0) {
    pool.push(...customCards);
  }

  // Fallback to entire built-in deck if user unchecked every category
  return pool.length > 0 ? pool : [...BUILTIN_SPECTRUMS];
}

/**
 * Smart Topic Randomizer:
 * 1. Never repeats cards used earlier in the session (resets cleanly only when exhausted).
 * 2. Rotates categories so the last 2 categories are heavily deprioritized for fresh variety.
 * 3. Paces difficulty: early rounds favor intuitive/fun (1-2), mid/late rounds blend in spicy/nuanced (2-3),
 *    while preventing back-to-back extreme difficulty fatigue.
 * 4. Slightly boosts custom cards so player-authored topics show up delightfully often.
 */
export function pickSmartSpectrumCard(params: {
  settings: RoomSettings;
  customCards: SpectrumCard[];
  usedCardIds: string[];
  recentCategories: CategoryId[];
  roundNumber: number;
  excludeCardId?: string;
}): { card: SpectrumCard; resetHistory: boolean } {
  const {
    settings,
    customCards,
    usedCardIds,
    recentCategories,
    roundNumber,
    excludeCardId,
  } = params;

  const fullPool = getActiveCardPool(settings, customCards);
  const usedSet = new Set(usedCardIds);

  let candidates = fullPool.filter(
    (c) => !usedSet.has(c.id) && c.id !== excludeCardId
  );
  let resetHistory = false;

  if (candidates.length === 0) {
    resetHistory = true;
    candidates = fullPool.filter((c) => c.id !== excludeCardId);
    if (candidates.length === 0) {
      candidates = fullPool;
    }
  }

  if (!settings.smartRandomizer) {
    const idx = Math.floor(Math.random() * candidates.length);
    return { card: candidates[idx], resetHistory };
  }

  const lastCat = recentCategories[recentCategories.length - 1];
  const prevCat = recentCategories[recentCategories.length - 2];

  // Desired difficulty curve by round number
  // Rounds 1-2: warm-up (prefer 1 & 2)
  // Rounds 3+: balanced wave with occasional 3
  const preferredDiff: 1 | 2 | 3 =
    roundNumber <= 2
      ? roundNumber === 1
        ? 1
        : 2
      : roundNumber % 3 === 0
      ? 3
      : roundNumber % 2 === 0
      ? 2
      : 1;

  const weighted = candidates.map((card) => {
    let weight = 10;

    // Category rotation bonus/penalty
    if (card.category === lastCat) {
      weight *= 0.15;
    } else if (card.category === prevCat) {
      weight *= 0.45;
    } else {
      weight *= 1.6;
    }

    // Difficulty pacing
    if (card.difficulty === preferredDiff) {
      weight *= 1.75;
    } else if (Math.abs(card.difficulty - preferredDiff) === 1) {
      weight *= 1.0;
    } else {
      weight *= 0.45;
    }

    // Give user's own custom cards a nice visibility boost
    if (card.isCustom) {
      weight *= 1.5;
    }

    return { card, weight };
  });

  const totalWeight = weighted.reduce((acc, item) => acc + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      return { card: item.card, resetHistory };
    }
  }

  return { card: weighted[weighted.length - 1].card, resetHistory };
}

/**
 * Generates a fair target angle between 15 and 165 degrees,
 * ensuring the 2-3-4-3-2 wedge fits comfortably inside the 0..180 dial.
 */
export function generateTargetAngle(): number {
  return Math.round(16 + Math.random() * 148);
}
