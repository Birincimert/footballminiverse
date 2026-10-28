import { describe, expect, it } from "vitest";
import {
  TIER_1_CLUBS,
  TIER_1_NATIONS,
  buildShareEmojiGrid,
  calculateTicTacToeStats,
  evaluateLocalMultiplayerBoard,
  formatElapsedDuration,
  getDefaultCustomCriteriaIds,
  parseCustomModeSettings,
  resolveTurnDurationSeconds,
  sanitizeCustomCriteriaIds,
  sanitizeTeamName,
  validateCustomCriteriaSelection,
  type CandidatePlayerDto,
  type GridCell,
  type MultiplayerTeamId,
  type TicTacToeMove,
} from "../../features/games/football-tic-tac-toe";

function createMockGrid(occupiedMatrix: boolean[][]): GridCell[][] {
  const dummyPlayer: CandidatePlayerDto = {
    id: "4257",
    fullName: "Samuel Eto'o",
    displayName: "Samuel Eto'o",
    slug: "samuel-etoo",
    avatarUrl: null,
    avatarInitial: "SE",
    nationality: { id: "31", name: "Cameroon", code: "CM", flagEmoji: "🇨🇲" },
    positionCategory: "Forward",
    specificPosition: "Centre-Forward",
    clubsPlayedFor: ["131", "46", "418"],
  };

  return [0, 1, 2].map((r) =>
    [0, 1, 2].map((c) => ({
      row: r,
      col: c,
      rowCriterion: TIER_1_CLUBS[r],
      colCriterion: TIER_1_NATIONS[c],
      occupiedBy: occupiedMatrix[r][c] ? dummyPlayer : null,
      status: occupiedMatrix[r][c] ? ("OCCUPIED" as const) : ("EMPTY" as const),
    }))
  );
}

describe("Tic-Tac-Toe V3 — Stats, Timer, Share Grid, Local Multiplayer & Custom Mode", () => {
  describe("1. Singleplayer Elapsed Timer & Stats Formatting", () => {
    it("formats elapsed duration as MM:SS and scales to HH:MM:SS above 1 hour", () => {
      expect(formatElapsedDuration(0)).toBe("00:00");
      expect(formatElapsedDuration(9_000)).toBe("00:09");
      expect(formatElapsedDuration(157_400)).toBe("02:37");
      expect(formatElapsedDuration(3_599_000)).toBe("59:59");
      expect(formatElapsedDuration(3_665_000)).toBe("01:01:05");
    });

    it("handles negative, NaN, null, or undefined durations safely without throwing", () => {
      expect(formatElapsedDuration(-5000)).toBe("00:00");
      expect(formatElapsedDuration(Number.NaN)).toBe("00:00");
      expect(formatElapsedDuration(Number.POSITIVE_INFINITY)).toBe("00:00");
      expect(formatElapsedDuration(null)).toBe("00:00");
      expect(formatElapsedDuration(undefined)).toBe("00:00");
    });

    it("calculates accuracy, correct, wrong, and total attempts consistently without NaN on 0 attempts", () => {
      const zeroStats = calculateTicTacToeStats({
        correctMoves: 0,
        incorrectMoves: 0,
        completedLines: 0,
        claimedCount: 0,
        difficulty: "medium",
      });

      expect(zeroStats.totalAttempts).toBe(0);
      expect(zeroStats.accuracy).toBeNull();
      expect(Number.isNaN(zeroStats.accuracy ?? 0)).toBe(false);

      const gameStats = calculateTicTacToeStats({
        correctMoves: 16,
        incorrectMoves: 9,
        completedLines: 3,
        claimedCount: 9,
        difficulty: "medium",
        durationMs: 157_000,
      });

      expect(gameStats.correctMoves).toBe(16);
      expect(gameStats.incorrectMoves).toBe(9);
      expect(gameStats.totalAttempts).toBe(25);
      expect(gameStats.accuracy).toBe(64);
      expect(gameStats.elapsedMs).toBe(157_000);
    });
  });

  describe("2. Result Share Card Emoji Grid", () => {
    it("renders 🟩 for clean first-try solved cells and 🟥 for cells with wrong attempts or unsolved cells", () => {
      const grid = createMockGrid([
        [true, true, true],
        [true, true, true],
        [true, true, true],
      ]);

      const dummyPlayer = grid[0][0].occupiedBy!;
      const moveHistory: TicTacToeMove[] = [
        // Cell (0, 2) had a wrong guess before being solved
        { timestamp: 1, row: 0, col: 2, player: dummyPlayer, isValid: false },
        { timestamp: 2, row: 0, col: 2, player: dummyPlayer, isValid: true },
        // Cell (2, 0) had a wrong guess before being solved
        { timestamp: 3, row: 2, col: 0, player: dummyPlayer, isValid: false },
        { timestamp: 4, row: 2, col: 0, player: dummyPlayer, isValid: true },
      ];

      const emojiGrid = buildShareEmojiGrid(grid, moveHistory);
      expect(emojiGrid).toBe(["🟩🟩🟥", "🟩🟩🟩", "🟥🟩🟩"].join("\n"));
    });
  });

  describe("3. Local Multiplayer Team Sanitization, Turn Timer & Win/Draw Evaluation", () => {
    it("sanitizes team names and falls back to defaults when blank or control-only", () => {
      expect(sanitizeTeamName("  Galatasaray  ", "Blue Team")).toBe("Galatasaray");
      expect(sanitizeTeamName("   ", "Blue Team")).toBe("Blue Team");
      expect(sanitizeTeamName(null, "Red Team")).toBe("Red Team");
      expect(sanitizeTeamName("A".repeat(40), "Blue Team")).toHaveLength(24);
    });

    it("resolves preset and custom turn durations with safe clamping (5s to 600s)", () => {
      expect(resolveTurnDurationSeconds(15)).toBe(15);
      expect(resolveTurnDurationSeconds(30)).toBe(30);
      expect(resolveTurnDurationSeconds(60)).toBe(60);
      expect(resolveTurnDurationSeconds("custom", 45, "seconds")).toBe(45);
      expect(resolveTurnDurationSeconds("custom", 2, "minutes")).toBe(120);
      expect(resolveTurnDurationSeconds("custom", 1, "seconds")).toBe(5);
      expect(resolveTurnDurationSeconds("custom", 20, "minutes")).toBe(600);
    });

    it("detects Blue Team 3-in-a-row win and awards winning cell coordinates", () => {
      const grid = createMockGrid([
        [true, true, true],
        [true, true, false],
        [false, false, false],
      ]);
      const owners: (MultiplayerTeamId | null)[][] = [
        ["BLUE", "BLUE", "BLUE"],
        ["RED", "RED", null],
        [null, null, null],
      ];

      const result = evaluateLocalMultiplayerBoard(grid, owners);
      expect(result.isRoundOver).toBe(true);
      expect(result.outcome).toBe("BLUE_WIN");
      expect(result.winnerTeam).toBe("BLUE");
      expect(result.winningCells).toEqual(["0-0", "0-1", "0-2"]);
    });

    it("detects Red Team diagonal 3-in-a-row win", () => {
      const grid = createMockGrid([
        [false, true, true],
        [true, true, false],
        [true, false, false],
      ]);
      const owners: (MultiplayerTeamId | null)[][] = [
        [null, "BLUE", "RED"],
        ["BLUE", "RED", null],
        ["RED", null, null],
      ];

      const result = evaluateLocalMultiplayerBoard(grid, owners);
      expect(result.isRoundOver).toBe(true);
      expect(result.outcome).toBe("RED_WIN");
      expect(result.winnerTeam).toBe("RED");
      expect(result.winningCells).toEqual(["0-2", "1-1", "2-0"]);
    });

    it("detects a DRAW when all 9 cells are claimed and neither team has 3-in-a-row", () => {
      const grid = createMockGrid([
        [true, true, true],
        [true, true, true],
        [true, true, true],
      ]);
      // Classic cat's game pattern with no 3-in-a-row
      const owners: (MultiplayerTeamId | null)[][] = [
        ["BLUE", "RED", "BLUE"],
        ["BLUE", "RED", "RED"],
        ["RED", "BLUE", "BLUE"],
      ];

      const result = evaluateLocalMultiplayerBoard(grid, owners);
      expect(result.isRoundOver).toBe(true);
      expect(result.outcome).toBe("DRAW");
      expect(result.winnerTeam).toBeNull();
      expect(result.winningCells).toEqual([]);
    });
  });

  describe("4. Custom Mode Validation & Persistence Resilience", () => {
    it("validates custom criteria pools and rejects < 6 criteria or Nationality-only pools", () => {
      const tooFew = validateCustomCriteriaSelection(["club-real-madrid", "club-fc-barcelona"]);
      expect(tooFew.isValid).toBe(false);
      expect(tooFew.errorCode).toBe("MIN_SIX_CRITERIA");

      const natOnly = validateCustomCriteriaSelection([
        "nat-brazil",
        "nat-france",
        "nat-argentina",
        "nat-england",
        "nat-spain",
        "nat-germany",
      ]);
      expect(natOnly.isValid).toBe(false);
      expect(natOnly.errorCode).toBe("NATIONALITY_ONLY_INVALID");

      const validClubsOnly = validateCustomCriteriaSelection(
        TIER_1_CLUBS.slice(0, 6).map((c) => c.id)
      );
      expect(validClubsOnly.isValid).toBe(true);
    });

    it("recovers safely from corrupt localStorage JSON and strips unknown criterion IDs", () => {
      const fallback = parseCustomModeSettings("{bad-json");
      expect(fallback.version).toBe(1);
      expect(fallback.enabledCriteriaIds.length).toBeGreaterThanOrEqual(6);

      const cleaned = sanitizeCustomCriteriaIds([
        "club-real-madrid",
        "unknown-fake-id-999",
        "club-barcelona",
      ]);
      expect(cleaned).toEqual(["club-real-madrid", "club-barcelona"]);
      expect(getDefaultCustomCriteriaIds().length).toBeGreaterThanOrEqual(20);
    });
  });
});
