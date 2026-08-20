import { NextRequest } from "next/server";
import { z } from "zod";
import { clubQueryService } from "../../../../server/services/football-data";
import { apiError, apiSuccess, apiValidationError } from "../../../../server/lib/api-response";
import { checkRateLimit } from "../../../../server/lib/rate-limiter";

const searchSchema = z.object({
  q: z.string().max(100).default(""),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(req: NextRequest) {
  // 1. Rate Limiting Check (120 req/min)
  const rateLimit = await checkRateLimit(req, "clubs:search", 120, 60000);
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
    });

    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Validation failed");
    }

    const { q, limit } = parsed.data;
    const clubs = await clubQueryService.searchClubs(q, limit);

    return apiSuccess(clubs, {
      query: q,
      count: clubs.length,
      limit,
    });
  } catch (err: unknown) {
    return apiError(err, "Failed to search clubs", 500, "CLUB_SEARCH_ERROR");
  }
}
