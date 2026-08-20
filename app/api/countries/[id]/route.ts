import { NextRequest } from "next/server";
import { z } from "zod";
import { countryRepository } from "../../../../server/services/football-data";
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
      return apiValidationError(parsed.error.issues, "Invalid country ID parameter");
    }

    const { id } = parsed.data;
    const country =
      (await countryRepository.getById(id)) ||
      (await countryRepository.getByCode(id.toUpperCase()));

    if (!country) {
      return apiError(new Error("Country not found"), "Country not found", 404, "COUNTRY_NOT_FOUND");
    }

    return apiSuccess({
      id: country.id,
      name: country.name,
      code: country.code,
      flagEmoji: country.flagEmoji,
      flagUrl: country.flagUrl,
      continent: country.continent,
      subContinent: country.subContinent,
      media: {
        type: country.flagUrl ? "verified" : "fallback",
        url:
          country.flagUrl ||
          `/media/football/countries/${country.code.toUpperCase()}/flag-128.webp`,
      },
    });
  } catch (err: unknown) {
    return apiError(err, "Failed to retrieve country", 500, "COUNTRY_LOOKUP_ERROR");
  }
}
