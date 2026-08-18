import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { footballPlayerSearchService } from "../../../../server/services/football-data";
import type { PositionCategory } from "../../../../features/football-data";

const searchSchema = z.object({
  q: z.string().default(""),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  position: z.enum(["Goalkeeper", "Defender", "Midfielder", "Forward"]).optional(),
  nationalityId: z.string().optional(),
  clubId: z.string().optional(),
  isRetired: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = searchSchema.safeParse({
      q: searchParams.get("q") ?? "",
      limit: searchParams.get("limit") ?? undefined,
      offset: searchParams.get("offset") ?? undefined,
      position: searchParams.get("position") ?? undefined,
      nationalityId: searchParams.get("nationalityId") ?? undefined,
      clubId: searchParams.get("clubId") ?? undefined,
      isRetired: searchParams.get("isRetired") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { q, limit, offset, position, nationalityId, clubId, isRetired } = parsed.data;

    const formatted = await footballPlayerSearchService.searchDto(q, {
      limit,
      offset,
      positionCategory: position as PositionCategory | undefined,
      nationalityId,
      clubId,
      isRetired,
    });

    return NextResponse.json({
      success: true,
      data: formatted,
      meta: {
        query: q,
        count: formatted.length,
        limit,
        offset,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal Server Error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
