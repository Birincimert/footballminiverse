import { NextRequest } from "next/server";
import { z } from "zod";
import { dailyChallengeService, ticTacToeGenerator } from "../../../../../server/services/games";
import type { GameDifficulty } from "../../../../../features/games/core";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";

const dailySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).default("medium"),
});

export async function GET(request: NextRequest) {
  // 1. Rate Limiting (120 req/min)
  const rateLimit = await checkRateLimit(request, "ttt:daily", 120, 60000);
  if (!rateLimit.isAllowed) {
    return apiError(
      new Error("Rate limit exceeded"),
      `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds} seconds.`,
      429,
      "RATE_LIMITED"
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const parsed = dailySchema.safeParse({
      date: searchParams.get("date") ?? undefined,
      difficulty: searchParams.get("difficulty") ?? undefined,
    });

    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Invalid daily challenge query parameters");
    }

    const { date: dateParam, difficulty: difficultyParam } = parsed.data;

    const date =
      dateParam && dailyChallengeService.isDateKeyValid(dateParam)
        ? new Date(`${dateParam}T00:00:00Z`)
        : new Date();

    const dateKey = dailyChallengeService.getDailyDateKey(date);
    const seed = dailyChallengeService.getDailySeed(date, "football-tic-tac-toe");

    const question = await ticTacToeGenerator.generate({
      seed,
      difficulty: difficultyParam as GameDifficulty,
      mode: "daily",
      dateKey,
    });

    return apiSuccess({
      mode: "daily",
      dateKey,
      seed,
      difficulty: difficultyParam,
      board: question.content,
    });
  } catch (error: unknown) {
    return apiError(error, "Failed to generate daily puzzle", 500, "DAILY_PUZZLE_ERROR");
  }
}
