import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clubQueryService } from "../../../../server/services/football-data";

const searchSchema = z.object({
  q: z.string().default(""),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = searchSchema.safeParse({
      q: searchParams.get("q") ?? "",
      limit: searchParams.get("limit") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { q, limit } = parsed.data;
    const clubs = await clubQueryService.searchClubs(q, limit);

    return NextResponse.json({
      data: clubs,
      meta: {
        query: q,
        count: clubs.length,
        limit,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
