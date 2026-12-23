import {
  generateTargetAngle,
  pickSmartSpectrumCard,
} from "@/lib/randomizer";
import {
  PLAYER_COLORS,
  calculateDialPoints,
  calculateFfaPsychicBonus,
  evaluateStealCall,
} from "@/lib/scoring";
import type {
  GameState,
  PlayConnection,
  Player,
  RoomSettings,
  SpectrumCard,
  TeamId,
} from "@/types/game";

export const DEFAULT_SETTINGS: RoomSettings = {
  gameMode: "teams",
  targetScore: 10,
  useRoundLimit: false,
  maxRounds: 10,
  clueTimerSec: 60,
  guessTimerSec: 60,
  enabledCategories: [
    "general",
    "food",
    "popculture",
    "relationships",
    "philosophy",
    "party",
  ],
  smartRandomizer: true,
  catchUpRule: true,
  enableSteal: true,
  includeCustomDeck: true,
  customOnly: false,
};

export function createInitialGameState(params: {
  connection: PlayConnection;
  roomCode: string;
  hostPlayer: { id: string; name: string };
  customCards: SpectrumCard[];
}): GameState {
  const { connection, roomCode, hostPlayer, customCards } = params;

  const initialPlayers: Player[] =
    connection === "local"
      ? [
          {
            id: hostPlayer.id,
            name: hostPlayer.name || "Player 1",
            team: "A",
            color: PLAYER_COLORS[0],
            score: 0,
            isHost: true,
            connected: true,
          },
          {
            id: "local-p2",
            name: "Player 2",
            team: "B",
            color: PLAYER_COLORS[1],
            score: 0,
            isHost: false,
            connected: true,
          },
        ]
      : [
          {
            id: hostPlayer.id,
            name: hostPlayer.name || "Host",
            team: "A",
            color: PLAYER_COLORS[0],
            score: 0,
            isHost: true,
            connected: true,
          },
        ];

  return {
    connection,
    roomCode,
    phase: "lobby",
    settings: { ...DEFAULT_SETTINGS },
    players: initialPlayers,
    teamNames: { A: "Team Matcha", B: "Team Coral" },
    teamScores: { A: 0, B: 0 },
    coopScore: 0,
    coopCardsLeft: 7,
    roundNumber: 0,
    activeTeam: "A",
    psychicId: initialPlayers[0].id,
    currentCard: null,
    targetAngle: 90,
    dialAngle: 90,
    clue: "",
    stealGuess: null,
    ffaGuesses: {},
    localFfaTurnIndex: 0,
    revealResult: null,
    usedCardIds: [],
    recentCategories: [],
    customCards,
    history: [],
    timerEndsAt: null,
    rerollsUsedThisRound: 0,
    winnerText: null,
  };
}

function getNextPsychicId(
  players: Player[],
  gameMode: RoomSettings["gameMode"],
  activeTeam: TeamId,
  previousPsychicId: string,
  roundNumber: number
): string {
  const activePool = players.filter((p) => p.connected);
  const pool = activePool.length > 0 ? activePool : players;

  if (gameMode === "teams") {
    const teamPlayers = pool.filter((p) => p.team === activeTeam);
    if (teamPlayers.length > 0) {
      // Rotate smoothly through members of activeTeam
      const idx = Math.floor((roundNumber - 1) / 2) % teamPlayers.length;
      return teamPlayers[idx].id;
    }
  }

  const prevIdx = pool.findIndex((p) => p.id === previousPsychicId);
  if (prevIdx === -1) return pool[0]?.id ?? "";
  return pool[(prevIdx + 1) % pool.length].id;
}

export function startNewMatch(state: GameState): GameState {
  const resetPlayers = state.players.map((p) => ({ ...p, score: 0 }));
  const firstTeam: TeamId = "A";
  const firstPsychic =
    state.settings.gameMode === "teams"
      ? resetPlayers.find((p) => p.team === "A")?.id ?? resetPlayers[0]?.id ?? ""
      : resetPlayers[0]?.id ?? "";

  const coopInitialCards =
    state.settings.targetScore <= 10
      ? 7
      : state.settings.targetScore <= 15
      ? 9
      : 12;

  const baseState: GameState = {
    ...state,
    players: resetPlayers,
    teamScores: { A: 0, B: 0 },
    coopScore: 0,
    coopCardsLeft: coopInitialCards,
    roundNumber: 0,
    activeTeam: firstTeam,
    psychicId: firstPsychic,
    usedCardIds: [],
    recentCategories: [],
    history: [],
    winnerText: null,
    revealResult: null,
  };

  return startRound(baseState, firstTeam, firstPsychic);
}

export function startRound(
  state: GameState,
  activeTeam: TeamId,
  psychicId: string
): GameState {
  const nextRound = state.roundNumber + 1;
  const { card, resetHistory } = pickSmartSpectrumCard({
    settings: state.settings,
    customCards: state.customCards,
    usedCardIds: state.usedCardIds,
    recentCategories: state.recentCategories,
    roundNumber: nextRound,
  });

  const targetAngle = generateTargetAngle();
  const nextPhase =
    state.connection === "local" ? "pass_to_psychic" : "psychic_clue";

  const timerEndsAt =
    nextPhase === "psychic_clue" && state.settings.clueTimerSec > 0
      ? Date.now() + state.settings.clueTimerSec * 1000
      : null;

  return {
    ...state,
    phase: nextPhase,
    roundNumber: nextRound,
    activeTeam,
    psychicId,
    currentCard: card,
    targetAngle,
    dialAngle: 90,
    clue: "",
    stealGuess: null,
    ffaGuesses: {},
    localFfaTurnIndex: 0,
    revealResult: null,
    usedCardIds: resetHistory ? [card.id] : [...state.usedCardIds, card.id],
    recentCategories: [...state.recentCategories.slice(-4), card.category],
    timerEndsAt,
    rerollsUsedThisRound: 0,
  };
}

export function confirmPassToPsychic(state: GameState): GameState {
  if (state.phase !== "pass_to_psychic") return state;
  const timerEndsAt =
    state.settings.clueTimerSec > 0
      ? Date.now() + state.settings.clueTimerSec * 1000
      : null;
  return {
    ...state,
    phase: "psychic_clue",
    timerEndsAt,
  };
}

export function rerollCurrentCard(state: GameState): GameState {
  if (state.phase !== "psychic_clue") return state;
  const { card, resetHistory } = pickSmartSpectrumCard({
    settings: state.settings,
    customCards: state.customCards,
    usedCardIds: state.usedCardIds,
    recentCategories: state.recentCategories,
    roundNumber: state.roundNumber,
    excludeCardId: state.currentCard?.id,
  });

  return {
    ...state,
    currentCard: card,
    targetAngle: generateTargetAngle(),
    usedCardIds: resetHistory ? [card.id] : [...state.usedCardIds, card.id],
    recentCategories: [...state.recentCategories.slice(-4), card.category],
    rerollsUsedThisRound: state.rerollsUsedThisRound + 1,
  };
}

export function submitPsychicClue(state: GameState, clueText: string): GameState {
  if (state.phase !== "psychic_clue") return state;
  const trimmed = clueText.trim();
  if (!trimmed) return state;

  const timerEndsAt =
    state.settings.guessTimerSec > 0
      ? Date.now() + state.settings.guessTimerSec * 1000
      : null;

  return {
    ...state,
    clue: trimmed,
    phase: "guessing",
    dialAngle: 90,
    ffaGuesses: {},
    localFfaTurnIndex: 0,
    timerEndsAt,
  };
}

export function getFfaGuessers(state: GameState): Player[] {
  return state.players.filter(
    (p) => p.id !== state.psychicId && (state.connection === "local" || p.connected)
  );
}

export function lockGuess(
  state: GameState,
  playerId: string,
  angle: number
): GameState {
  if (state.phase !== "guessing") return state;
  const clamped = Math.max(0, Math.min(180, Math.round(angle * 10) / 10));

  // FFA mode: every non-psychic player locks their own guess
  if (state.settings.gameMode === "ffa") {
    const guessers = getFfaGuessers(state);
    const updatedGuesses = {
      ...state.ffaGuesses,
      [playerId]: { playerId, angle: clamped, locked: true },
    };

    const allLocked =
      guessers.length > 0 &&
      guessers.every((g) => updatedGuesses[g.id]?.locked);

    if (allLocked) {
      return resolveRoundReveal({
        ...state,
        dialAngle: clamped,
        ffaGuesses: updatedGuesses,
      });
    }

    return {
      ...state,
      dialAngle: state.connection === "local" ? 90 : clamped,
      ffaGuesses: updatedGuesses,
      localFfaTurnIndex:
        state.connection === "local"
          ? Math.min(state.localFfaTurnIndex + 1, guessers.length - 1)
          : state.localFfaTurnIndex,
    };
  }

  // 2-Team mode: go to opponent Left/Right steal if enabled
  if (state.settings.gameMode === "teams" && state.settings.enableSteal) {
    return {
      ...state,
      dialAngle: clamped,
      phase: "opponent_steal",
      stealGuess: null,
      timerEndsAt: null,
    };
  }

  // Co-op or 2-Team without steal -> reveal immediately
  return resolveRoundReveal({
    ...state,
    dialAngle: clamped,
  });
}

export function submitOpponentSteal(
  state: GameState,
  side: "left" | "right"
): GameState {
  if (state.phase !== "opponent_steal") return state;
  return resolveRoundReveal({
    ...state,
    stealGuess: side,
  });
}

export function resolveRoundReveal(state: GameState): GameState {
  const { gameMode } = state.settings;
  const psychic = state.players.find((p) => p.id === state.psychicId);
  const psychicName = psychic?.name ?? "Psychic";

  if (gameMode === "ffa") {
    const guessers = getFfaGuessers(state);
    const ffaScores: Record<string, number> = {};
    const earnedList: number[] = [];

    for (const g of guessers) {
      const guess = state.ffaGuesses[g.id];
      const pts = guess
        ? calculateDialPoints(state.targetAngle, guess.angle)
        : 0;
      ffaScores[g.id] = pts;
      earnedList.push(pts);
    }

    const psychicBonus = calculateFfaPsychicBonus(earnedList);
    ffaScores[state.psychicId] = psychicBonus;

    const updatedPlayers = state.players.map((p) => ({
      ...p,
      score: p.score + (ffaScores[p.id] ?? 0),
    }));

    const bestPts = earnedList.length > 0 ? Math.max(...earnedList) : 0;

    return {
      ...state,
      phase: "reveal",
      timerEndsAt: null,
      players: updatedPlayers,
      revealResult: {
        pointsAwarded: bestPts,
        ffaScores,
        psychicBonus,
      },
      history: state.currentCard
        ? [
            {
              roundNumber: state.roundNumber,
              card: state.currentCard,
              clue: state.clue,
              targetAngle: state.targetAngle,
              guessAngle: state.dialAngle,
              pointsAwarded: bestPts,
              psychicName,
            },
            ...state.history,
          ]
        : state.history,
    };
  }

  const pts = calculateDialPoints(state.targetAngle, state.dialAngle);

  if (gameMode === "coop") {
    const newCoopScore = state.coopScore + pts;
    // In Co-op: hitting 4 points earns a bonus card (doesn't consume a card!)
    const cardsDelta = pts === 4 ? 0 : -1;
    const newCardsLeft = Math.max(0, state.coopCardsLeft + cardsDelta);

    return {
      ...state,
      phase: "reveal",
      timerEndsAt: null,
      coopScore: newCoopScore,
      coopCardsLeft: newCardsLeft,
      revealResult: {
        pointsAwarded: pts,
      },
      history: state.currentCard
        ? [
            {
              roundNumber: state.roundNumber,
              card: state.currentCard,
              clue: state.clue,
              targetAngle: state.targetAngle,
              guessAngle: state.dialAngle,
              pointsAwarded: pts,
              psychicName,
            },
            ...state.history,
          ]
        : state.history,
    };
  }

  // 2-Team Mode
  const activeTeam = state.activeTeam;
  const otherTeam: TeamId = activeTeam === "A" ? "B" : "A";
  const stealCorrect = state.settings.enableSteal
    ? evaluateStealCall(state.targetAngle, state.dialAngle, state.stealGuess)
    : false;

  const newScores = {
    A: state.teamScores.A,
    B: state.teamScores.B,
  };
  newScores[activeTeam] += pts;
  if (stealCorrect) {
    newScores[otherTeam] += 1;
  }

  // Catch-up rule: if active team hits 4 pts AND is STILL strictly trailing after scoring
  const catchUpTriggered =
    state.settings.catchUpRule &&
    pts === 4 &&
    newScores[activeTeam] < newScores[otherTeam];

  return {
    ...state,
    phase: "reveal",
    timerEndsAt: null,
    teamScores: newScores,
    revealResult: {
      pointsAwarded: pts,
      stealCorrect,
      stealTeam: otherTeam,
      catchUpTriggered,
    },
    history: state.currentCard
      ? [
          {
            roundNumber: state.roundNumber,
            card: state.currentCard,
            clue: state.clue,
            targetAngle: state.targetAngle,
            guessAngle: state.dialAngle,
            pointsAwarded: pts,
            psychicName,
            activeTeam,
          },
          ...state.history,
        ]
      : state.history,
  };
}

export function advanceAfterReveal(state: GameState): GameState {
  if (state.phase !== "reveal") return state;
  const { gameMode, targetScore, useRoundLimit, maxRounds } = state.settings;

  // Check game over conditions
  if (gameMode === "teams") {
    const scoreReached =
      !useRoundLimit &&
      (state.teamScores.A >= targetScore || state.teamScores.B >= targetScore);
    const roundsDone = useRoundLimit && state.roundNumber >= maxRounds;

    if (scoreReached || roundsDone) {
      let winnerText = "Tie Game!";
      if (state.teamScores.A > state.teamScores.B) {
        winnerText = state.teamNames.A;
      } else if (state.teamScores.B > state.teamScores.A) {
        winnerText = state.teamNames.B;
      }
      return {
        ...state,
        phase: "game_over",
        winnerText,
      };
    }

    const nextTeam: TeamId = state.revealResult?.catchUpTriggered
      ? state.activeTeam
      : state.activeTeam === "A"
      ? "B"
      : "A";
    const nextPsychic = getNextPsychicId(
      state.players,
      "teams",
      nextTeam,
      state.psychicId,
      state.roundNumber + 1
    );
    return startRound(state, nextTeam, nextPsychic);
  }

  if (gameMode === "coop") {
    const won = state.coopScore >= targetScore;
    const outOfCards = state.coopCardsLeft <= 0;
    const roundsDone = useRoundLimit && state.roundNumber >= maxRounds;

    if (won || outOfCards || roundsDone) {
      return {
        ...state,
        phase: "game_over",
        winnerText: won
          ? `Co-op Victory! (${state.coopScore} pts)`
          : `Co-op Score: ${state.coopScore} / ${targetScore}`,
      };
    }

    const nextPsychic = getNextPsychicId(
      state.players,
      "coop",
      "A",
      state.psychicId,
      state.roundNumber + 1
    );
    return startRound(state, "A", nextPsychic);
  }

  // FFA mode
  const topPlayer = [...state.players].sort((a, b) => b.score - a.score)[0];
  const scoreReached =
    !useRoundLimit && topPlayer && topPlayer.score >= targetScore;
  const roundsDone = useRoundLimit && state.roundNumber >= maxRounds;

  if (scoreReached || roundsDone) {
    return {
      ...state,
      phase: "game_over",
      winnerText: topPlayer ? topPlayer.name : "Winner",
    };
  }

  const nextPsychic = getNextPsychicId(
    state.players,
    "ffa",
    "A",
    state.psychicId,
    state.roundNumber + 1
  );
  return startRound(state, "A", nextPsychic);
}

/**
 * Masks the secret target angle before sending state to non-psychic online guests
 * during hidden phases so nobody can peek at network traffic.
 */
export function sanitizeStateForPlayer(
  state: GameState,
  recipientId: string
): GameState {
  const isHiddenPhase =
    state.phase === "psychic_clue" ||
    state.phase === "guessing" ||
    state.phase === "opponent_steal";

  if (!isHiddenPhase) return state;

  const isPsychic = state.psychicId === recipientId;
  if (isPsychic) return state;

  return {
    ...state,
    targetAngle: 90, // masked sentinel until reveal
  };
}
