import { NextRequest } from "next/server";
import { z } from "zod";
import { ticTacToeValidator } from "../../../../../server/services/games";
import type { CandidatePlayerDto, GridCell, TicTacToeSession } from "../../../../../features/games/football-tic-tac-toe";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";

const validateMoveSchema = z.object({
  questionId: z.string().max(100).optional().default("current"),
  row: z.number().int().min(0).max(2),
  col: z.number().int().min(0).max(2),
  player: z
    .object({
      id: z.string().min(1).max(100),
      displayName: z.string().min(1).max(100),
    })
    .passthrough(),
  currentGrid: z.array(z.array(z.unknown())).length(3),
  currentStats: z.unknown().optional(),
});

export async function POST(request: NextRequest) {
  // 1. Rate Limiting (120 moves/min per IP)
  const rateLimit = await checkRateLimit(request, "ttt:validate", 120, 60000);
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

    const parsed = validateMoveSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Missing or invalid move parameters");
    }

    const { questionId, row, col, player, currentGrid, currentStats } = parsed.data;

    const validation = await ticTacToeValidator.validate({
      questionId,
      timestamp: Date.now(),
      payload: {
        row,
        col,
        player: player as unknown as CandidatePlayerDto,
        currentGrid: currentGrid as unknown as GridCell[][],
        currentStats: currentStats as unknown as TicTacToeSession["stats"],
      },
    });

    return apiSuccess(validation);
  } catch (error: unknown) {
    return apiError(error, "Failed to validate move", 500, "VALIDATION_ENGINE_ERROR");
  }
}
