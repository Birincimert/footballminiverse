import { NextRequest, NextResponse } from "next/server";
import { ticTacToeHintProvider } from "../../../../../server/services/games";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { cell, level } = body;

    if (!cell || level == null) {
      return NextResponse.json(
        { success: false, error: "Missing required hint parameters (cell, level)." },
        { status: 400 }
      );
    }

    const hint = await ticTacToeHintProvider.generateHint(cell, Number(level));

    return NextResponse.json({
      success: true,
      data: hint,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate hint";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
