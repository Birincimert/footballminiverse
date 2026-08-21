import { NextRequest } from "next/server";
import { z } from "zod";
import { footballPlayerSearchService } from "../../../../server/services/football-data";
import type { PositionCategory } from "../../../../features/football-data";
import { apiError, apiSuccess, apiValidationError } from "../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../server/lib/rate-limiter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const searchSchema = z.object({
  q: z.string().max(100).default(""),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
  position: z.enum(["Goalkeeper", "Defender", "Midfielder", "Forward"]).optional(),
  nationalityId: z.string().max(50).optional(),
  clubId: z.string().max(50).optional(),
  isRetired: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export async function GET(req: NextRequest) {
  // 1. Rate Limiting Check (5000 req/min for instant unblocked player search)
  const rateLimit = await checkRateLimit(req, "players:search", 5000, 60000);
  if (!rateLimit.isAllowed) {
    return apiError(
      new Error("Rate limit exceeded"),
      `Rate limit exceeded. Try again in ${rateLimit.retryAfterSeconds} seconds.`,
      429,
      "RATE_LIMITED"
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const parsed = searchSchema.safeParse({
      q: searchParams.get("q") ?? "",
      limit: searchParams.get("limit") ?? undefined,
      offset: searchParams.get("offset") ?? undefined,
      position: searchParams.get("position") ?? undefined,
      nationalityId: searchParams.get("nationalityId") ?? undefined,
      clubId: searchParams.get("clubId") ?? undefined,
      isRetired: searchParams.get("isRetired") ?? undefined,
    });

    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Validation failed");
    }

    const { q, limit, offset, position, nationalityId, clubId, isRetired } = parsed.data;

    const formatted = await footballPlayerSearchService.searchDto(q, {
      limit,
      offset,
      positionCategory: position as PositionCategory | undefined,
      nationalityId,
      clubId,
      isRetired,
    });

    return apiSuccess(formatted, {
      query: q,
      count: formatted.length,
      limit,
      offset,
    });
  } catch (err: unknown) {
    return apiError(err, "Failed to search players", 500, "PLAYER_SEARCH_ERROR");
  }
}
