import { NextRequest } from "next/server";
import { z } from "zod";
import { matchRepository } from "../../../../../server/services/football-data";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";

const paramsSchema = z.object({
  id: z.string().min(1).max(100),
});

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const rawParams = await context.params;
    const parsedParams = paramsSchema.safeParse(rawParams);

    if (!parsedParams.success) {
      return apiValidationError(parsedParams.error.issues, "Invalid player ID parameter");
    }

    const { id } = parsedParams.data;
    const { searchParams } = new URL(req.url);
    const parsedQuery = querySchema.safeParse({
      limit: searchParams.get("limit") ?? undefined,
      offset: searchParams.get("offset") ?? undefined,
    });

    if (!parsedQuery.success) {
      return apiValidationError(parsedQuery.error.issues, "Invalid match query parameters");
    }

    const { limit, offset } = parsedQuery.data;
    const appearances = await matchRepository.getAppearancesByPlayer(id, limit, offset);

    return apiSuccess(appearances, {
      playerId: id,
      count: appearances.length,
      limit,
      offset,
    });
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve player matches", 500, "PLAYER_MATCHES_ERROR");
  }
}
