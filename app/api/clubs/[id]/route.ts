import { NextRequest } from "next/server";
import { z } from "zod";
import { clubQueryService } from "../../../../server/services/football-data";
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
      return apiValidationError(parsed.error.issues, "Invalid club ID parameter");
    }

    const { id } = parsed.data;
    const club = await clubQueryService.getClubById(id);

    if (!club) {
      return apiError(new Error("Club not found"), "Club not found", 404, "CLUB_NOT_FOUND");
    }

    return apiSuccess(club);
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve club", 500, "CLUB_LOOKUP_ERROR");
  }
}
