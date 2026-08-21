/**
 * Guess the Player Domain & Rules Test Suite
 * Validates deterministic generation, clue progression, proximity logic, and scoring.
 */

import { describe, it, expect } from "vitest";
import {
  calculateGuessThePlayerScore,
  deriveProgressionState,
  evaluateGuessProximity,
  getGuessDifficultyConfig,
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
      label: "Midfielder · Central Midfield",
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
      type: "HONORS_WON",
      level: 4,
      titleKey: "game.guessThePlayer.clues.honors",
      label: "6x UEFA Champions League Winner",
      isUnlocked: false,
    },
    {
      id: "clue_5",
      type: "CAREER_PATH",
      level: 5,
      titleKey: "game.guessThePlayer.clues.careerPath",
      label: "3 Clubs across career",
      isUnlocked: false,
    },
  ];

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
    });

    it("should detect partial proximity for a different player", () => {
      // Toni Kroos: German midfielder, born 1990, played for Real Madrid
      const proximity = evaluateGuessProximity(
        {
          id: "toni-kroos",
          displayName: "Toni Kroos",
          fullName: "Toni Kroos",
          nationalityId: "germany",
          nationalityCode: "DE",
          positionCategory: "Midfielder",
          dateOfBirth: "1990-01-04",
          clubIds: ["bayern-munich", "real-madrid"],
        },
        sampleTarget,
        ["dinamo-zagreb", "tottenham", "real-madrid"]
      );

      expect(proximity.isCorrect).toBe(false);
      expect(proximity.isSameNationality).toBe(false); // Germany vs Croatia
      expect(proximity.isSamePosition).toBe(true); // Both Midfielders
      expect(proximity.isSameEra).toBe(false); // 1990 vs 1985 (diff 5 > 3)
      expect(proximity.hasSharedClub).toBe(true); // Both played for Real Madrid
    });

    it("should detect same era when birth year is within ±3 years", () => {
      // Karim Benzema: born 1987 (1987 vs 1985 -> diff 2 <= 3)
      const proximity = evaluateGuessProximity(
        {
          id: "karim-benzema",
          displayName: "Karim Benzema",
          fullName: "Karim Benzema",
          nationalityId: "france",
          positionCategory: "Forward",
          dateOfBirth: "1987-12-19",
          clubIds: ["lyon", "real-madrid", "al-ittihad"],
        },
        sampleTarget,
        ["dinamo-zagreb", "tottenham", "real-madrid"]
      );

      expect(proximity.isCorrect).toBe(false);
      expect(proximity.isSamePosition).toBe(false); // Forward vs Midfielder
      expect(proximity.isSameEra).toBe(true); // ±2 years
      expect(proximity.hasSharedClub).toBe(true);
    });
  });

  describe("Progressive Clue & Career Unlocking", () => {
    it("should unlock progressive clues on each consecutive attempt", () => {
      // Attempt 0 (initial state on Medium)
      const step0 = deriveProgressionState(sampleClues, sampleTarget.careerTimeline, 0, "medium");
      expect(step0.unlockedClues.filter((c) => c.isUnlocked).length).toBe(2);
      expect(step0.careerPath.filter((c) => !c.isHidden).length).toBe(1);
      expect(step0.careerPath[1].isHidden).toBe(true);
      expect(step0.careerPath[1].clubName).toBe("???");

      // Attempt 1 (after 1st wrong guess)
      const step1 = deriveProgressionState(sampleClues, sampleTarget.careerTimeline, 1, "medium");
      expect(step1.unlockedClues.filter((c) => c.isUnlocked).length).toBe(3);
      expect(step1.careerPath.filter((c) => !c.isHidden).length).toBe(2);
      expect(step1.careerPath[1].isHidden).toBe(false);
      expect(step1.careerPath[1].clubName).toBe("Tottenham Hotspur");

      // Attempt 2 (after 2nd wrong guess)
      const step2 = deriveProgressionState(sampleClues, sampleTarget.careerTimeline, 2, "medium");
      expect(step2.unlockedClues.filter((c) => c.isUnlocked).length).toBe(4);
      expect(step2.careerPath.filter((c) => !c.isHidden).length).toBe(3);
    });
  });

  describe("Deterministic Scoring Calculation", () => {
    it("should return 0 total score if game is not solved", () => {
      const score = calculateGuessThePlayerScore({
        difficulty: "medium",
        attemptsUsed: 5,
        maxAttempts: 5,
        isSolved: false,
      });

      expect(score.totalScore).toBe(0);
    });

    it("should reward 1st attempt solve with maximum efficiency bonus and multiplier", () => {
      const score = calculateGuessThePlayerScore({
        difficulty: "hard", // 1.5x multiplier
        attemptsUsed: 1,
        maxAttempts: 5,
        isSolved: true,
        durationMs: 10_000,
        currentStreak: 3,
      });

      expect(score.baseScore).toBe(1000);
      expect(score.accuracyBonus).toBe(1500); // 1st attempt bonus
      expect(score.difficultyMultiplier).toBe(1.5);
      expect(score.speedBonus).toBeGreaterThan(0);
      expect(score.streakBonus).toBe(150); // 3 * 50
      expect(score.totalScore).toBeGreaterThan(3500);
    });
  });

  describe("Generator & Service Integration", () => {
    const memoryRepo = new InMemoryPlayerRepository(CURATED_FALLBACK_PLAYERS);
    const generator = new GuessThePlayerGenerator(memoryRepo);
    const validator = new GuessThePlayerValidator(memoryRepo);
    const service = new GuessThePlayerService(generator, validator);

    it("should deterministically generate the same player for identical seed and difficulty", async () => {
      const seed = "test_deterministic_seed_999";
      const pkg1 = await generator.generateGamePackage({
        seed,
        difficulty: "medium",
        mode: "single-player",
      });
      const pkg2 = await generator.generateGamePackage({
        seed,
        difficulty: "medium",
        mode: "single-player",
      });

      expect(pkg1.targetPlayer.id).toBe(pkg2.targetPlayer.id);
      expect(pkg1.targetPlayer.displayName).toBe(pkg2.targetPlayer.displayName);
      expect(pkg1.allClues.length).toBe(pkg2.allClues.length);
      expect(pkg1.fullCareerTimeline.length).toBe(pkg2.fullCareerTimeline.length);
    });

    it("should execute a complete game session lifecycle to victory", async () => {
      const { session, clientDto } = await service.createSession({
        difficulty: "medium",
        seed: "victory_test_seed",
      });

      expect(session.status).toBe("RUNNING");
      expect(clientDto.isCompleted).toBe(false);
      expect(clientDto.targetPlayer).toBeUndefined(); // Protected!

      // Submit correct guess
      const result = await service.submitGuess(session, session.targetPlayer.id);

      expect(result.isSuccess).toBe(true);
      expect(result.isGameOver).toBe(true);
      expect(result.isVictory).toBe(true);
      expect(result.clientDto.targetPlayer?.id).toBe(session.targetPlayer.id);
      expect(result.clientDto.stats?.isSolved).toBe(true);
    });
  });
});
