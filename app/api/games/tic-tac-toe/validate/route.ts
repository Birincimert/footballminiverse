import { NextRequest, NextResponse } from "next/server";
import { ticTacToeValidator } from "../../../../../server/services/games";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { questionId, row, col, player, currentGrid, currentStats } = body;

    if (row == null || col == null || !player || !currentGrid) {
      return NextResponse.json(
        { success: false, error: "Missing required move parameters (row, col, player, currentGrid)." },
        { status: 400 }
      );
    }

    const validation = await ticTacToeValidator.validate({
      questionId: questionId || "current",
      timestamp: Date.now(),
      payload: {
        row,
        col,
        player,
        currentGrid,
        currentStats,
      },
    });

    return NextResponse.json({
      success: true,
      data: validation,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to validate move";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
