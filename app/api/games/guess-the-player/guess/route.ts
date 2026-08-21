import { NextRequest } from "next/server";
import { z } from "zod";
import { guessThePlayerService } from "../../../../../server/services/games";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";
import { globalCacheService } from "../../../../../server/lib/cache";
import type { GuessThePlayerSession } from "../../../../../features/games/guess-the-player";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const submitGuessSchema = z.object({
  sessionId: z.string().min(1).max(150),
  sessionToken: z.string().optional(),
  playerId: z.string().min(1).max(100),
  isSurrender: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  // 1. Rate Limiting (120 guesses/min per IP)
  const rateLimit = await checkRateLimit(request, "gtp:guess", 120, 60000);
  if (!rateLimit.isAllowed) {
    return apiError(
      new Error("Rate limit exceeded"),
      `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds} seconds.`,
      429,
      "RATE_LIMITED"
    );
  }

  try {
    const rawBody = await request.json().catch(() => null);
    if (!rawBody) {
      return apiValidationError("Invalid or missing JSON request body", "Malformed JSON");
    }

    const parsed = submitGuessSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Missing or invalid guess parameters");
    }

    const { sessionId, sessionToken, playerId, isSurrender } = parsed.data;

    // 2. Fetch session from server cache
    let session = await globalCacheService.get<GuessThePlayerSession>(`gtp:session:${sessionId}`);

    // If cache missed (e.g. server restart), recover deterministically from secure sessionToken
    if (!session && sessionToken) {
      try {
        const decoded = JSON.parse(Buffer.from(sessionToken, "base64").toString("utf-8"));
        if (decoded.seed && decoded.difficulty) {
          const recovered = await guessThePlayerService.createSession({
            difficulty: decoded.difficulty,
            seed: decoded.seed,
            mode: decoded.mode,
          });
          session = recovered.session;
          session.sessionId = sessionId;
        }
      } catch {
        // Ignored
      }
    }

    if (!session) {
      return apiError(
        new Error("Session expired or not found"),
        "Session expired. Please start a new game.",
        404,
        "SESSION_NOT_FOUND"
      );
    }

    // 3. Handle Surrender vs Normal Guess
    let result;
    if (isSurrender) {
      result = await guessThePlayerService.giveUp(session);
    } else {
      result = await guessThePlayerService.submitGuess(session, playerId);
    }

    // 4. Update session in cache
    await globalCacheService.set(`gtp:session:${sessionId}`, result.session, 7_200_000);

    return apiSuccess({
      isSuccess: result.isSuccess,
      message: result.message,
      isGameOver: result.isGameOver,
      isVictory: result.isVictory,
      game: result.clientDto,
    });
  } catch (error: unknown) {
    return apiError(error, "Failed to evaluate guess", 500, "GUESS_VALIDATION_ERROR");
  }
}
