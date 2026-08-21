/**
 * Guess the Player Domain & Rules Test Suite
 * Validates deterministic generation, clue progression, proximity logic, popularity scoring, and flag conversion.
 */

import { describe, it, expect } from "vitest";
import {
  calculateGuessThePlayerScore,
  calculatePlayerPopularityScore,
  deriveProgressionState,
  evaluateGuessProximity,
  getGuessDifficultyConfig,
  getUnicodeFlagEmoji,
  GuessThePlayerGenerator,
  GuessThePlayerService,
  GuessThePlayerValidator,
} from "../../features/games/guess-the-player";
import { InMemoryPlayerRepository, CURATED_FALLBACK_PLAYERS } from "../../features/football-data";
import type { CareerPathClubStep, ClueItem, GuessTargetPlayerDto } from "../../features/games/guess-the-player";

describe("Guess the Player — Domain Rules & Scoring", () => {
  const sampleTarget: GuessTargetPlayerDto = {
    id: "luka-modric",
    fullName: "Luka Modrić",
    displayName: "Luka Modrić",
    slug: "luka-modric",
    nationality: {
      id: "croatia",
      name: "Croatia",
      code: "HR",
      flagEmoji: "🇭🇷",
    },
    positionCategory: "Midfielder",
    specificPosition: "Central Midfield",
    preferredFoot: "Right",
    dateOfBirth: "1985-09-09T00:00:00.000Z",
    birthYear: 1985,
    currentClubId: "418",
    currentClubName: "Real Madrid",
    marketValueEur: 10_000_000,
    highestMarketValueEur: 55_000_000,
    isRetired: false,
    popularityScore: 85,
    careerTimeline: [
      {
        stepIndex: 1,
        clubId: "dinamo-zagreb",
        clubName: "Dinamo Zagreb",
        startYear: 2003,
        endYear: 2008,
        isHidden: false,
      },
      {
        stepIndex: 2,
        clubId: "tottenham",
        clubName: "Tottenham Hotspur",
        startYear: 2008,
        endYear: 2012,
        isHidden: false,
      },
      {
        stepIndex: 3,
        clubId: "real-madrid",
        clubName: "Real Madrid",
        startYear: 2012,
        endYear: null,
        isCurrent: true,
        isHidden: false,
      },
    ],
    honors: [
      { competitionName: "UEFA Champions League", season: 2024, honorType: "WINNER" },
      { competitionName: "UEFA Champions League", season: 2022, honorType: "WINNER" },
      { competitionName: "La Liga", season: 2024, honorType: "WINNER" },
    ],
    honorsSummary: ["6x UEFA Champions League Winner", "4x La Liga Winner"],
    totalClubs: 3,
  };

  const sampleClues: ClueItem[] = [
    {
      id: "clue_1",
      type: "NATIONALITY",
      level: 1,
      titleKey: "game.guessThePlayer.clues.nationality",
      label: "🇭🇷 Croatia",
      isUnlocked: true,
    },
    {
      id: "clue_2",
      type: "POSITION_FOOT",
      level: 2,
      titleKey: "game.guessThePlayer.clues.position",
      label: "Midfielder (Central Midfield)",
      isUnlocked: false,
    },
    {
      id: "clue_3",
      type: "BIRTH_ERA",
      level: 3,
      titleKey: "game.guessThePlayer.clues.birthEra",
      label: "Born in 1985 (Age 40)",
      isUnlocked: false,
    },
    {
      id: "clue_4",
      type: "CURRENT_CLUB",
      level: 4,
      titleKey: "game.guessThePlayer.clues.currentClub",
      label: "Real Madrid",
      sublabel: "2012–Present",
      isUnlocked: false,
    },
    {
      id: "clue_5",
      type: "HONORS_WON",
      level: 5,
      titleKey: "game.guessThePlayer.clues.honors",
      label: "6x UEFA Champions League Winner",
      isUnlocked: false,
    },
  ];

  describe("Popularity Scoring Engine", () => {
    it("should calculate high popularity for global superstars", () => {
      const score = calculatePlayerPopularityScore({
        marketValueEur: 180_000_000,
        highestMarketValueEur: 200_000_000,
        trophiesWon: ["World Cup", "Ligue 1", "Champions League"],
        honorsCount: 12,
        clubIds: ["583", "418", "as-monaco"],
        appearancesCount: 450,
      });

      expect(score).toBeGreaterThanOrEqual(75);
    });

    it("should calculate lower popularity for obscure niche players", () => {
      const score = calculatePlayerPopularityScore({
        marketValueEur: 250_000,
        highestMarketValueEur: 400_000,
        trophiesWon: [],
        honorsCount: 0,
        clubIds: ["club_small_tier"],
        appearancesCount: 15,
      });

      expect(score).toBeLessThanOrEqual(20);
    });
  });

  describe("Country Flag Conversion", () => {
    it("should convert 2-letter ISO codes to valid Unicode flag emoji", () => {
      expect(getUnicodeFlagEmoji("SN")).toBe("🇸🇳");
      expect(getUnicodeFlagEmoji("TR")).toBe("🇹🇷");
      expect(getUnicodeFlagEmoji("FR")).toBe("🇫🇷");
      expect(getUnicodeFlagEmoji("AR")).toBe("🇦🇷");
      expect(getUnicodeFlagEmoji("BR")).toBe("🇧🇷");
      expect(getUnicodeFlagEmoji("ES")).toBe("🇪🇸");
      expect(getUnicodeFlagEmoji("IT")).toBe("🇮🇹");
    });

    it("should handle slug names and fallback safely", () => {
      expect(getUnicodeFlagEmoji("senegal")).toBe("🇸🇳");
      expect(getUnicodeFlagEmoji("turkey")).toBe("🇹🇷");
      expect(getUnicodeFlagEmoji(null)).toBe("🌐");
      expect(getUnicodeFlagEmoji("")).toBe("🌐");
    });
  });

  describe("Proximity Evaluation", () => {
    it("should correctly identify exact target player match", () => {
      const proximity = evaluateGuessProximity(
        {
          id: "luka-modric",
          displayName: "Luka Modrić",
          fullName: "Luka Modrić",
          nationalityId: "croatia",
          nationalityCode: "HR",
          positionCategory: "Midfielder",
          dateOfBirth: "1985-09-09",
          clubIds: ["real-madrid", "tottenham"],
        },
        sampleTarget,
        ["dinamo-zagreb", "tottenham", "real-madrid"]
      );

      expect(proximity.isCorrect).toBe(true);
      expect(proximity.isSameNationality).toBe(true);
      expect(proximity.isSamePosition).toBe(true);
      expect(proximity.isSameEra).toBe(true);
      expect(proximity.hasSharedClub).toBe(true);
      expect(proximity.similarityScore).toBe(100);
    });

    it("should calculate partial match for player with same nationality and shared club", () => {
      const proximity = evaluateGuessProximity(
        {
          id: "mateo-kovacic",
          displayName: "Mateo Kovačić",
          fullName: "Mateo Kovačić",
          nationalityId: "croatia",
          nationalityCode: "HR",
          positionCategory: "Midfielder",
          dateOfBirth: "1994-05-06",
          clubIds: ["real-madrid", "chelsea", "manchester-city"],
        },
        sampleTarget,
        ["dinamo-zagreb", "tottenham", "real-madrid"]
      );

      expect(proximity.isCorrect).toBe(false);
      expect(proximity.isSameNationality).toBe(true);
      expect(proximity.isSamePosition).toBe(true);
      expect(proximity.isSameEra).toBe(false);
      expect(proximity.hasSharedClub).toBe(true);
      expect(proximity.similarityScore).toBeGreaterThan(60);
    });
  });

  describe("Progressive Clue & Career Unlocking", () => {
    it("should unlock additional clues on each attempt", () => {
      const step0 = deriveProgressionState(sampleClues, sampleTarget.careerTimeline, 0, "medium");
      expect(step0.unlockedClues.filter((c) => c.isUnlocked).length).toBe(2);

      const step1 = deriveProgressionState(sampleClues, sampleTarget.careerTimeline, 1, "medium");
      expect(step1.unlockedClues.filter((c) => c.isUnlocked).length).toBe(3);

      const step2 = deriveProgressionState(sampleClues, sampleTarget.careerTimeline, 2, "medium");
      expect(step2.unlockedClues.filter((c) => c.isUnlocked).length).toBe(4);
    });
  });

  describe("Deterministic Score Calculation", () => {
    it("should award higher points for early solve with zero clues used", () => {
      const firstTryScore = calculateGuessThePlayerScore({
        difficulty: "medium",
        attemptsUsed: 1,
        maxAttempts: 5,
        isSolved: true,
        durationMs: 15000,
      });

      const lastTryScore = calculateGuessThePlayerScore({
        difficulty: "medium",
        attemptsUsed: 5,
        maxAttempts: 5,
        isSolved: true,
        durationMs: 45000,
      });

      expect(firstTryScore.totalScore).toBeGreaterThan(lastTryScore.totalScore);
      expect(firstTryScore.accuracyBonus).toBeGreaterThan(0);
    });

    it("should return 0 score when unsolved", () => {
      const failureScore = calculateGuessThePlayerScore({
        difficulty: "medium",
        attemptsUsed: 5,
        maxAttempts: 5,
        isSolved: false,
      });

      expect(failureScore.totalScore).toBe(0);
    });
  });
});
