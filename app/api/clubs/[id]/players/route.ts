import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clubQueryService } from "../../../../../server/services/football-data";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(30),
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
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { limit } = parsed.data;
    const players = await clubQueryService.getClubSquad(id, limit);

    return NextResponse.json({
      data: players,
      meta: {
        clubId: id,
        count: players.length,
        limit,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
