import { NextRequest } from "next/server";
import { z } from "zod";
import { marketValueQueryService } from "../../../../../server/services/football-data";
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
      return apiValidationError(parsed.error.issues, "Invalid player ID parameter");
    }

    const { id } = parsed.data;
    const valuations = await marketValueQueryService.getPlayerMarketValueHistory(id);

    if (!valuations) {
      return apiError(new Error("Player valuations not found"), "Player not found", 404, "PLAYER_NOT_FOUND");
    }

    return apiSuccess(valuations);
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve player valuations", 500, "VALUATIONS_LOOKUP_ERROR");
  }
}
