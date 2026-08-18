import { NextRequest, NextResponse } from "next/server";
import { countryRepository } from "../../../../server/services/football-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Country ID is required" }, { status: 400 });
    }

    const country =
      (await countryRepository.getById(id)) ||
      (await countryRepository.getByCode(id.toUpperCase()));

    if (!country) {
      return NextResponse.json({ error: "Country not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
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
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
