import { NextRequest } from "next/server";
import { z } from "zod";
import { competitionQueryService } from "../../../../server/services/football-data";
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
      return apiValidationError(parsed.error.issues, "Invalid competition ID parameter");
    }

    const { id } = parsed.data;
    const competition = await competitionQueryService.getCompetitionById(id);

    if (!competition) {
      return apiError(new Error("Competition not found"), "Competition not found", 404, "COMPETITION_NOT_FOUND");
    }

    return apiSuccess(competition);
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve competition", 500, "COMPETITION_LOOKUP_ERROR");
  }
}
