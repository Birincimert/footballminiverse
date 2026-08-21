import { NextRequest } from "next/server";
import { z } from "zod";
import { ticTacToeHintProvider } from "../../../../../server/services/games";
import type { GridCell } from "../../../../../features/games/football-tic-tac-toe";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../../server/lib/rate-limiter";

const hintRequestSchema = z.object({
  cell: z
    .object({
      rowCriterion: z.object({
        id: z.string(),
        type: z.string(),
        label: z.string(),
        value: z.string(),
      }),
      colCriterion: z.object({
        id: z.string(),
        type: z.string(),
        label: z.string(),
        value: z.string(),
      }),
    })
    .passthrough(),
  level: z.coerce.number().int().min(1).max(3),
});

export async function POST(request: NextRequest) {
  // 1. Rate Limiting (60 hints/min)
  const rateLimit = await checkRateLimit(request, "ttt:hint", 60, 60000);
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
      return apiValidationError("Invalid or missing JSON body", "Malformed JSON");
    }

    const parsed = hintRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Missing or invalid hint parameters (cell, level 1-3)");
    }

    const { cell, level } = parsed.data;
    const hint = await ticTacToeHintProvider.generateHint(cell as unknown as GridCell, level);

    return apiSuccess(hint);
  } catch (error: unknown) {
    return apiError(error, "Failed to generate hint", 500, "HINT_PROVIDER_ERROR");
  }
}
