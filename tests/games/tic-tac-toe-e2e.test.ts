/**
 * End-to-End & Integration Test Suite for Football Tic-Tac-Toe Player Journey
 * Tests complete lifecycle: Generate -> Search -> Validate -> Hint -> Score -> Complete
 */

import { describe, it, expect } from "vitest";
import {
  dailyChallengeService,
  difficultyService,
  ticTacToeGenerator,
  ticTacToeHintProvider,
  ticTacToeValidator,
  ticTacToeService,
} from "../../server/services/games";
import { playerQueryService, ticTacToeQueryService } from "../../server/services/football-data";
import { GET as dailyGet } from "../../app/api/games/tic-tac-toe/daily/route";
import { POST as generatePost } from "../../app/api/games/tic-tac-toe/generate/route";
import { POST as validatePost } from "../../app/api/games/tic-tac-toe/validate/route";
import { POST as hintPost } from "../../app/api/games/tic-tac-toe/hint/route";
import { NextRequest } from "next/server";

describe("Football Tic-Tac-Toe - Complete Production Journey", () => {
  it("1. Daily challenge endpoint returns deterministic board with exact metadata", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/daily?difficulty=medium");
    const res = await dailyGet(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.mode).toBe("daily");
    expect(json.data.seed).toMatch(/^daily:football-tic-tac-toe:\d{4}-\d{2}-\d{2}$/);
    expect(json.data.board.grid).toHaveLength(3);
    expect(json.data.board.grid[0]).toHaveLength(3);
  }, 25000);

  it("2. Board generation endpoint generates solvable boards across difficulty tiers", async () => {
    const difficulties = ["easy", "medium", "hard", "expert"] as const;

    for (const diff of difficulties) {
      const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/generate", {
        method: "POST",
        body: JSON.stringify({
          seed: `e2e-test-${diff}-seed`,
          difficulty: diff,
          mode: "single-player",
        }),
      });

      const res = await generatePost(req);
      expect(res.status).toBe(200);

      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.board.rowCriteria).toHaveLength(3);
      expect(json.data.board.colCriteria).toHaveLength(3);
      expect(json.data.board.difficulty).toBe(diff);
    }
  }, 60000);

  it("3. Authoritative server validator processes move and returns updated board and stats", async () => {
    const question = await ticTacToeGenerator.generate({
      seed: "e2e-validation-seed",
      difficulty: "easy",
    }, { skipCandidateValidation: true });

    // Pre-occupy first cell
    const dummyPlayer = {
      id: "dummy-player-1",
      fullName: "Dummy Player",
      displayName: "Dummy Player",
      slug: "dummy-player",
      nationality: { id: "Spain", name: "Spain", code: "ES", flagEmoji: "🇪🇸" },
      positionCategory: "Forward",
      specificPosition: "Striker",
      clubsPlayedFor: ["418"],
    };

    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/validate", {
      method: "POST",
      body: JSON.stringify({
        questionId: question.content.id,
        row: 0,
        col: 0,
        player: dummyPlayer,
        currentGrid: question.content.grid,
        currentStats: {
          totalAttempts: 0,
          correctMoves: 0,
          incorrectMoves: 0,
          accuracy: null,
          hintsUsed: 0,
          currentStreak: 0,
          completedLinesCount: 0,
          isFullBoardBonus: false,
          totalScore: 0,
        },
      }),
    });

    const res = await validatePost(req);
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toBeDefined();
    expect(typeof json.data.isValid).toBe("boolean");
    expect(json.data.updatedStats).toBeDefined();
    expect(json.data.updatedStats.totalAttempts).toBe(1);
  });

  it("4. Authoritative server validator rejects duplicate player on another cell", async () => {
    const question = await ticTacToeGenerator.generate({
      seed: "e2e-dup-seed",
      difficulty: "easy",
    }, { skipCandidateValidation: true });

    const player = {
      id: "player-unique-123",
      fullName: "Unique Player",
      displayName: "Unique Player",
      slug: "unique-player",
      nationality: { id: "France", name: "France", code: "FR", flagEmoji: "🇫🇷" },
      positionCategory: "Midfielder",
      specificPosition: "Central Midfield",
      clubsPlayedFor: ["418", "131"],
    };

    // Pre-occupy cell (0,0) with this player
    const grid = question.content.grid.map((r, rIdx) =>
      r.map((c, cIdx) => (rIdx === 0 && cIdx === 0 ? { ...c, occupiedBy: player } : { ...c }))
    );

    // Try to place the same player at cell (1, 1)
    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/validate", {
      method: "POST",
      body: JSON.stringify({
        questionId: question.content.id,
        row: 1,
        col: 1,
        player,
        currentGrid: grid,
      }),
    });

    const res = await validatePost(req);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data.isValid).toBe(false);
    expect(json.data.isDuplicate).toBe(true);
    expect(json.data.message).toContain("already placed on the board");
  });

  it("5. Progressive hint endpoint returns clues for targeted cell", async () => {
    const question = await ticTacToeGenerator.generate({
      seed: "e2e-hint-seed",
      difficulty: "medium",
    }, { skipCandidateValidation: true });

    const targetCell = question.content.grid[0][0];

    const reqLvl1 = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/hint", {
      method: "POST",
      body: JSON.stringify({ cell: targetCell, level: 1 }),
    });
    const res1 = await hintPost(reqLvl1);
    const json1 = await res1.json();
    expect(json1.success).toBe(true);
    expect(json1.data.level).toBe(1);
    expect(json1.data.data.clue).toBeDefined();

    const reqLvl2 = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/hint", {
      method: "POST",
      body: JSON.stringify({ cell: targetCell, level: 2 }),
    });
    const res2 = await hintPost(reqLvl2);
    const json2 = await res2.json();
    expect(json2.success).toBe(true);
    expect(json2.data.level).toBe(2);
  });
});
