import { NextRequest } from "next/server";
import { z } from "zod";
import { matchQueryService } from "../../../../../server/services/football-data";
import { apiError, apiSuccess, apiValidationError } from "../../../../../server/lib/api-response";

const paramsSchema = z.object({
  id: z.string().min(1).max(100),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const rawParams = await context.params;
    const parsed = paramsSchema.safeParse(rawParams);

    if (!parsed.success) {
      return apiValidationError(parsed.error.issues, "Invalid game ID parameter");
    }

    const { id } = parsed.data;
    const lineup = await matchQueryService.getGameLineup(id);

    return apiSuccess(lineup, {
      gameId: id,
      count: lineup.length,
    });
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve game lineup", 500, "GAME_LINEUP_ERROR");
  }
}
