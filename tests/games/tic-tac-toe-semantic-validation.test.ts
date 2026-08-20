/**
 * Semantic Validation Codes & Parameters Test Suite
 * Authoritatively validates that TicTacToeValidator returns structured,
 * localized error codes and interpolation payloads.
 */

import { describe, it, expect } from "vitest";
import { TicTacToeValidator } from "../../features/games/football-tic-tac-toe/application/tic-tac-toe-validator";
import type {
  CandidatePlayerDto,
  CellCriterion,
  GridCell,
} from "../../features/games/football-tic-tac-toe/domain/types";

describe("Tic-Tac-Toe Semantic Validation Codes", () => {
  const validator = new TicTacToeValidator();

  const mockCriterionClubReal: CellCriterion = {
    id: "club-real-madrid",
    type: "CLUB",
    label: "Real Madrid",
    value: "418",
  };

  const mockCriterionClubBarca: CellCriterion = {
    id: "club-barcelona",
    type: "CLUB",
    label: "FC Barcelona",
    value: "131",
  };

  const mockCriterionNatArgentina: CellCriterion = {
    id: "nat-argentina",
    type: "NATIONALITY",
    label: "Argentina",
    value: "Argentina",
  };

  const mockCriterionNatBrazil: CellCriterion = {
    id: "nat-brazil",
    type: "NATIONALITY",
    label: "Brazil",
    value: "Brazil",
  };

  const mockMessi: CandidatePlayerDto = {
    id: "28003",
    fullName: "Lionel Messi",
    displayName: "Lionel Messi",
    slug: "lionel-messi",
    nationality: {
      id: "argentina",
      name: "Argentina",
      code: "AR",
      flagEmoji: "🇦🇷",
    },
    positionCategory: "Forward",
    specificPosition: "Right Winger",
    clubsPlayedFor: ["131", "583"], // Barca, PSG
  };

  const mockRonaldo: CandidatePlayerDto = {
    id: "8198",
    fullName: "Cristiano Ronaldo",
    displayName: "Cristiano Ronaldo",
    slug: "cristiano-ronaldo",
    nationality: {
      id: "portugal",
      name: "Portugal",
      code: "PT",
      flagEmoji: "🇵🇹",
    },
    positionCategory: "Forward",
    specificPosition: "Left Winger",
    clubsPlayedFor: ["418", "985", "506"], // Real Madrid, Man Utd, Juventus
  };

  function createEmptyGrid(): GridCell[][] {
    return [
      [
        { row: 0, col: 0, rowCriterion: mockCriterionClubBarca, colCriterion: mockCriterionNatArgentina, occupiedBy: null, status: "EMPTY" },
        { row: 0, col: 1, rowCriterion: mockCriterionClubBarca, colCriterion: mockCriterionNatBrazil, occupiedBy: null, status: "EMPTY" },
        { row: 0, col: 2, rowCriterion: mockCriterionClubBarca, colCriterion: mockCriterionClubReal, occupiedBy: null, status: "EMPTY" },
      ],
      [
        { row: 1, col: 0, rowCriterion: mockCriterionClubReal, colCriterion: mockCriterionNatArgentina, occupiedBy: null, status: "EMPTY" },
        { row: 1, col: 1, rowCriterion: mockCriterionClubReal, colCriterion: mockCriterionNatBrazil, occupiedBy: null, status: "EMPTY" },
        { row: 1, col: 2, rowCriterion: mockCriterionClubReal, colCriterion: mockCriterionClubReal, occupiedBy: null, status: "EMPTY" },
      ],
      [
        { row: 2, col: 0, rowCriterion: mockCriterionClubBarca, colCriterion: mockCriterionNatArgentina, occupiedBy: null, status: "EMPTY" },
        { row: 2, col: 1, rowCriterion: mockCriterionClubBarca, colCriterion: mockCriterionNatBrazil, occupiedBy: null, status: "EMPTY" },
        { row: 2, col: 2, rowCriterion: mockCriterionClubBarca, colCriterion: mockCriterionClubReal, occupiedBy: null, status: "EMPTY" },
      ],
    ];
  }

  it("should return MOVE_VALID when player satisfies both cell criteria", async () => {
    const grid = createEmptyGrid();
    // Cell (0, 0) is Barca x Argentina -> Messi matches both!
    const result = await validator.validate({
      questionId: "test_board",
      timestamp: Date.now(),
      payload: {
        row: 0,
        col: 0,
        player: mockMessi,
        currentGrid: grid,
      },
    });

    expect(result.isValid).toBe(true);
    expect(result.code).toBe("MOVE_VALID");
    expect(result.params?.player).toBe("Lionel Messi");
    expect(result.updatedGrid?.[0][0].occupiedBy?.id).toBe(mockMessi.id);
  });

  it("should return CELL_ALREADY_OCCUPIED when attempting to place in an occupied cell", async () => {
    const grid = createEmptyGrid();
    grid[0][0].occupiedBy = mockMessi;

    const result = await validator.validate({
      questionId: "test_board",
      timestamp: Date.now(),
      payload: {
        row: 0,
        col: 0,
        player: mockRonaldo,
        currentGrid: grid,
      },
    });

    expect(result.isValid).toBe(false);
    expect(result.code).toBe("CELL_ALREADY_OCCUPIED");
    expect(result.params?.player).toBe("Lionel Messi");
  });

  it("should return DUPLICATE_PLAYER when attempting to place the same player twice", async () => {
    const grid = createEmptyGrid();
    grid[0][0].occupiedBy = mockMessi;

    const result = await validator.validate({
      questionId: "test_board",
      timestamp: Date.now(),
      payload: {
        row: 2,
        col: 0,
        player: mockMessi,
        currentGrid: grid,
      },
    });

    expect(result.isValid).toBe(false);
    expect(result.isDuplicate).toBe(true);
    expect(result.code).toBe("DUPLICATE_PLAYER");
    expect(result.params?.player).toBe("Lionel Messi");
  });

  it("should return INVALID_COORDINATES when row or col is out of bounds", async () => {
    const grid = createEmptyGrid();

    const result = await validator.validate({
      questionId: "test_board",
      timestamp: Date.now(),
      payload: {
        row: 3,
        col: 0,
        player: mockMessi,
        currentGrid: grid,
      },
    });

    expect(result.isValid).toBe(false);
    expect(result.code).toBe("INVALID_COORDINATES");
  });
});
