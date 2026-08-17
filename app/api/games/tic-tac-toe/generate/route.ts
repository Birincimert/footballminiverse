import { NextRequest, NextResponse } from "next/server";
import { ticTacToeGenerator } from "../../../../../server/services/games";
import type { GameDifficulty, GameSeed } from "../../../../../features/games/core";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const difficulty: GameDifficulty = body.difficulty || "medium";
    const seed: GameSeed = body.seed || `seed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const mode = body.mode || "single-player";

    const question = await ticTacToeGenerator.generate({
      seed,
      difficulty,
      mode,
    });

    return NextResponse.json({
      success: true,
      data: {
        seed,
        difficulty,
        mode,
        board: question.content,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate board";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
