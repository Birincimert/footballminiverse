import { NextRequest } from "next/server";
import { z } from "zod";
import { careerQueryService } from "../../../../../server/services/football-data";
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
    const career = await careerQueryService.getPlayerCareer(id);

    if (!career) {
      return apiError(new Error("Career not found"), "Player career not found", 404, "CAREER_NOT_FOUND");
    }

    return apiSuccess(career);
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve player career", 500, "CAREER_LOOKUP_ERROR");
  }
}
