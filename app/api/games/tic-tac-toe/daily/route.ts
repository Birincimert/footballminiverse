import { NextRequest, NextResponse } from "next/server";
import { dailyChallengeService, ticTacToeGenerator } from "../../../../../server/services/games";
import type { GameDifficulty } from "../../../../../features/games/core";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get("date");
    const difficultyParam = (searchParams.get("difficulty") || "medium") as GameDifficulty;

    const date = dateParam && dailyChallengeService.isDateKeyValid(dateParam)
      ? new Date(`${dateParam}T00:00:00Z`)
      : new Date();

    const dateKey = dailyChallengeService.getDailyDateKey(date);
    const seed = dailyChallengeService.getDailySeed(date, "football-tic-tac-toe");

    const question = await ticTacToeGenerator.generate({
      seed,
      difficulty: difficultyParam,
      mode: "daily",
      dateKey,
    });

    return NextResponse.json({
      success: true,
      data: {
        mode: "daily",
        dateKey,
        seed,
        difficulty: difficultyParam,
        board: question.content,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate daily puzzle";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
