import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clubQueryService } from "../../../../../server/services/football-data";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Club ID is required" }, { status: 400 });
    }

    const { searchParams } = new URL(req.url);
    const parsed = querySchema.safeParse({
      limit: searchParams.get("limit") ?? undefined,
      offset: searchParams.get("offset") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { limit, offset } = parsed.data;
    const matches = await clubQueryService.getClubMatches(id, limit, offset);

    return NextResponse.json({
      data: matches,
      meta: {
        clubId: id,
        count: matches.length,
        limit,
        offset,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
