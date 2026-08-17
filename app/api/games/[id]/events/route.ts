import { NextRequest, NextResponse } from "next/server";
import { matchQueryService } from "../../../../../server/services/football-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Game ID is required" }, { status: 400 });
    }

    const events = await matchQueryService.getGameEvents(id);

    return NextResponse.json({
      data: events,
      meta: {
        gameId: id,
        count: events.length,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
