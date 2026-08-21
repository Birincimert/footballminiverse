import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as postGenerateRoute } from "../../app/api/games/guess-the-player/generate/route";
import { POST as postGuessRoute } from "../../app/api/games/guess-the-player/guess/route";
import { GET as getDailyRoute } from "../../app/api/games/guess-the-player/daily/route";

describe("Game Engine — Guess the Player API Endpoints", () => {
  it("POST /api/games/guess-the-player/generate generates deterministic puzzle", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/guess-the-player/generate", {
      method: "POST",
      body: JSON.stringify({
        seed: "api_test_seed_101",
        difficulty: "medium",
        mode: "single-player",
      }),
    });

    const res = await postGenerateRoute(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.seed).toBe("api_test_seed_101");
    expect(body.data.difficulty).toBe("medium");
    expect(body.data.unlockedClues.length).toBeGreaterThan(0);
    expect(body.data.careerPath.length).toBeGreaterThan(0);
    expect(body.data.targetPlayer).toBeUndefined(); // Must NOT leak target player!
  });

  it("POST /api/games/guess-the-player/guess validates guess and reveals clues", async () => {
    // 1. Generate a game
    const genReq = new NextRequest("http://localhost:3000/api/games/guess-the-player/generate", {
      method: "POST",
      body: JSON.stringify({
        seed: "api_test_guess_flow",
        difficulty: "easy",
      }),
    });
    const genRes = await postGenerateRoute(genReq);
    const genBody = await genRes.json();
    const sessionId = genBody.data.sessionId;
    const sessionToken = genBody.data.sessionToken;

    // 2. Submit a guess
    const guessReq = new NextRequest("http://localhost:3000/api/games/guess-the-player/guess", {
      method: "POST",
      body: JSON.stringify({
        sessionId,
        sessionToken,
        playerId: "lionel-messi",
      }),
    });

    const guessRes = await postGuessRoute(guessReq);
    expect(guessRes.status).toBe(200);

    const guessBody = await guessRes.json();
    expect(guessBody.success).toBe(true);
    expect(guessBody.data.game).toBeDefined();
    expect(guessBody.data.game.attempts.length).toBe(1);
  });

  it("GET /api/games/guess-the-player/daily returns deterministic daily challenge", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/guess-the-player/daily?difficulty=medium");
    const res = await getDailyRoute(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.dateKey).toBeDefined();
    expect(body.data.mode).toBe("daily");
    expect(body.data.game.unlockedClues.length).toBeGreaterThan(0);
  });

  it("POST /api/games/guess-the-player/guess rejects missing parameters with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/games/guess-the-player/guess", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const res = await postGuessRoute(req);
    expect(res.status).toBe(400);
  });
});
