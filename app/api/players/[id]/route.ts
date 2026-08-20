import { NextRequest } from "next/server";
import { z } from "zod";
import { playerQueryService } from "../../../../server/services/football-data";
import { apiError, apiSuccess, apiValidationError } from "../../../../server/lib/api-response";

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
    const player = await playerQueryService.getPlayerById(id);

    if (!player) {
      return apiError(new Error("Player not found"), "Player not found", 404, "PLAYER_NOT_FOUND");
    }

    return apiSuccess(player);
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve player", 500, "PLAYER_LOOKUP_ERROR");
  }
}
