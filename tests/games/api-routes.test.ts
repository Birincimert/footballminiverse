import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as getDailyRoute } from "../../app/api/games/tic-tac-toe/daily/route";
import { POST as postGenerateRoute } from "../../app/api/games/tic-tac-toe/generate/route";
import { POST as postValidateRoute } from "../../app/api/games/tic-tac-toe/validate/route";
import { POST as postHintRoute } from "../../app/api/games/tic-tac-toe/hint/route";

describe("Game Engine - Tic-Tac-Toe API Endpoints", () => {
  it("GET /api/games/tic-tac-toe/daily returns deterministic daily challenge board", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/daily?date=2026-08-17&difficulty=medium");
    const res = await getDailyRoute(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.dateKey).toBe("2026-08-17");
    expect(body.data.difficulty).toBe("medium");
    expect(body.data.board.grid.length).toBe(3);
    expect(body.data.board.rowCriteria.length).toBe(3);
    expect(body.data.board.colCriteria.length).toBe(3);
  }, 30000);

  it("POST /api/games/tic-tac-toe/generate generates board from seed", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/generate", {
      method: "POST",
      body: JSON.stringify({
        seed: "custom-test-seed-42",
        difficulty: "hard",
      }),
    });

    const res = await postGenerateRoute(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.difficulty).toBe("hard");
    expect(body.data.board.seed).toBe("custom-test-seed-42");
    expect(body.data.board.grid).toHaveLength(3);
  }, 30000);

  it("POST /api/games/tic-tac-toe/validate rejects missing parameters with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/validate", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const res = await postValidateRoute(req);
    expect(res.status).toBe(400);
  });

  it("POST /api/games/tic-tac-toe/hint returns progressive hint", async () => {
    const cell = {
      row: 0,
      col: 0,
      rowCriterion: { id: "rc-rm", type: "CLUB", label: "Real Madrid", value: "real-madrid" },
      colCriterion: { id: "cc-br", type: "NATIONALITY", label: "Brazil", value: "brazil" },
      occupiedBy: null,
      status: "EMPTY",
    };

    const req = new NextRequest("http://localhost:3000/api/games/tic-tac-toe/hint", {
      method: "POST",
      body: JSON.stringify({ cell, level: 1 }),
    });

    const res = await postHintRoute(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.level).toBe(1);
    expect(body.data.type).toBe("NATIONALITY");
  });
});
