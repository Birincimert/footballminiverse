import { NextRequest } from "next/server";
import { z } from "zod";
import { guessThePlayerService } from "../../../../../server/services/games";
import type { GameDifficulty, GameSeed } from "../../../../../features/games/core";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";
import { globalCacheService } from "../../../../../server/lib/cache";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const generateSchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).default("medium"),
  seed: z.string().max(100).optional(),
  mode: z.enum(["single-player", "daily", "timed", "challenge", "practice"]).default("single-player"),
});

export async function POST(request: NextRequest) {
  // 1. Rate Limiting (60 puzzle generations/min per IP)
  const rateLimit = await checkRateLimit(request, "gtp:generate", 60, 60000);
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
      return apiValidationError(parsed.error.issues, "Invalid generation parameters");
    }

    const difficulty: GameDifficulty = parsed.data.difficulty;
    const seed: GameSeed =
      parsed.data.seed || `seed_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const mode = parsed.data.mode;

    const { session, clientDto } = await guessThePlayerService.createSession({
      difficulty,
      seed,
      mode,
    });

    // Store authoritative session in cache (TTL: 2 hours)
    await globalCacheService.set(`gtp:session:${session.sessionId}`, session, 7_200_000);

    return apiSuccess(clientDto);
  } catch (error: unknown) {
    return apiError(error, "Failed to generate Guess the Player puzzle", 500, "GENERATION_ERROR");
  }
}
