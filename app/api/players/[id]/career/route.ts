import { NextRequest, NextResponse } from "next/server";
import { careerQueryService } from "../../../../../server/services/football-data";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Player ID is required" }, { status: 400 });
    }

    const career = await careerQueryService.getPlayerCareer(id);
    if (!career) {
      return NextResponse.json({ error: "Player or career not found" }, { status: 404 });
    }

    return NextResponse.json({ data: career });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
