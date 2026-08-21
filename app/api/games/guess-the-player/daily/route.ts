import { NextRequest } from "next/server";
import { z } from "zod";
import { dailyChallengeService, guessThePlayerService } from "../../../../../server/services/games";
import type { GameDifficulty } from "../../../../../features/games/core";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";
import { globalCacheService } from "../../../../../server/lib/cache";
import type { GuessThePlayerSession } from "../../../../../features/games/guess-the-player";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const dailyQuerySchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard", "expert"]).default("medium"),
});

export async function GET(request: NextRequest) {
  // 1. Rate Limiting (60 daily requests/min per IP)
  const rateLimit = await checkRateLimit(request, "gtp:daily", 60, 60000);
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
    const parsed = dailyQuerySchema.safeParse({
      difficulty: searchParams.get("difficulty") ?? undefined,
    });

    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Invalid daily options");
    }

    const difficulty: GameDifficulty = parsed.data.difficulty;
    const dateKey = dailyChallengeService.getDailyDateKey();
    const seed = dailyChallengeService.getDailySeed();

    const cacheKey = `gtp:daily:${dateKey}:${difficulty}`;
    let cachedSession = await globalCacheService.get<GuessThePlayerSession>(cacheKey);

    if (!cachedSession) {
      const { session } = await guessThePlayerService.createSession({
        difficulty,
        seed: `gtp_daily_${dateKey}_${difficulty}`,
        mode: "daily",
        dateKey,
      });

      cachedSession = session;
      await globalCacheService.set(cacheKey, session, 86_400_000); // 24 hours TTL
      await globalCacheService.set(`gtp:session:${session.sessionId}`, session, 86_400_000);
    }

    // Convert to client safe DTO
    const clientDto = {
      questionId: `gtp_q_${cachedSession.sessionId}`,
      sessionId: cachedSession.sessionId,
      sessionToken: Buffer.from(
        JSON.stringify({
          sessionId: cachedSession.sessionId,
          targetPlayerId: cachedSession.targetPlayer.id,
          seed: cachedSession.seed,
          difficulty: cachedSession.difficulty,
          mode: "daily",
          startedAt: cachedSession.startedAt,
        })
      ).toString("base64"),
      seed: cachedSession.seed,
      dateKey,
      difficulty,
      mode: "daily" as const,
      maxAttempts: cachedSession.maxAttempts,
      currentAttempt: 0,
      totalClues: cachedSession.allClues.length,
      unlockedClues: cachedSession.unlockedClues,
      careerPath: cachedSession.careerPath,
      attempts: [],
      isCompleted: false,
      isVictory: false,
    };

    return apiSuccess({
      dateKey,
      seed,
      difficulty,
      mode: "daily",
      game: clientDto,
    });
  } catch (error: unknown) {
    return apiError(error, "Failed to retrieve daily Guess the Player game", 500, "DAILY_GAME_ERROR");
  }
}
