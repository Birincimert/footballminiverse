import { NextRequest, NextResponse } from "next/server";
import { marketValueQueryService } from "../../../../../server/services/football-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Player ID is required" }, { status: 400 });
    }

    const valuations = await marketValueQueryService.getPlayerMarketValueHistory(id);
    if (!valuations) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    return NextResponse.json({ data: valuations });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
