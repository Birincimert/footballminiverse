import { NextRequest } from "next/server";
import { z } from "zod";
import { ticTacToeGenerator } from "../../../../../server/services/games";
import type { GameDifficulty, GameSeed } from "../../../../../features/games/core";
import { CustomCriteriaGenerationError } from "../../../../../features/games/football-tic-tac-toe/application/tic-tac-toe-generator";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const generateSchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).default("medium"),
  seed: z.string().max(100).optional(),
  mode: z
    .enum(["single-player", "daily", "timed", "challenge", "practice", "local-multiplayer"])
    .default("single-player"),
  customCriteriaIds: z.array(z.string().max(64)).max(150).optional(),
});

export async function POST(request: NextRequest) {
  // 1. Rate Limiting (60 board generations/min per IP)
  const rateLimit = await checkRateLimit(request, "ttt:generate", 60, 60000);
  if (!rateLimit.isAllowed) {
    return apiError(
      new Error("Rate limit exceeded"),
      `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds} seconds.`,
      429,
      "RATE_LIMITED"
    );
  }

  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = generateSchema.safeParse(rawBody);

    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Invalid generation options");
    }

    const difficulty: GameDifficulty = parsed.data.difficulty;
    const seed: GameSeed =
      parsed.data.seed || `seed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const mode = parsed.data.mode;
    const customCriteriaIds = parsed.data.customCriteriaIds;

    const question = await ticTacToeGenerator.generate(
      {
        seed,
        difficulty,
        mode,
      },
      {
        customCriteriaIds,
      }
    );

    return apiSuccess({
      seed,
      difficulty,
      mode,
      board: question.content,
    });
  } catch (error: unknown) {
    if (error instanceof CustomCriteriaGenerationError) {
      return apiError(error, error.message, 422, error.code);
    }
    return apiError(error, "Failed to generate board", 500, "GENERATION_ERROR");
  }
}
