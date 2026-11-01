import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@/server/db/client";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface DiagnosticQueryResult {
  database: string;
  server_ip: string | null;
  server_port: number | null;
  server_time: Date | string;
  postgres_version: string;
}

function timingSafeSecretMatch(expectedSecret: string, providedSecret: string): boolean {
  const expectedBuffer = Buffer.from(expectedSecret, "utf8");
  const providedBuffer = Buffer.from(providedSecret, "utf8");

  if (expectedBuffer.length !== providedBuffer.length) {
    // Perform dummy timingSafeEqual to minimize timing leak on length comparison
    crypto.timingSafeEqual(expectedBuffer, expectedBuffer);
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}

export async function GET(req: NextRequest) {
  const expectedSecret = process.env.DIAGNOSTIC_SECRET?.trim();

  // If DIAGNOSTIC_SECRET is not configured or empty, safely deny all access
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const providedSecret = req.headers.get("x-diagnostic-secret")?.trim() ?? "";

  if (!providedSecret || !timingSafeSecretMatch(expectedSecret, providedSecret)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const rows = await db.$queryRaw<DiagnosticQueryResult[]>`
      SELECT 
        current_database() AS database, 
        inet_server_addr()::text AS server_ip, 
        inet_server_port() AS server_port, 
        NOW() AS server_time, 
        version() AS postgres_version
    `;

    const result = rows?.[0];

    if (!result) {
      throw new Error("No diagnostic row returned from PostgreSQL");
    }

    return NextResponse.json(
      {
        status: "connected",
        database: result.database,
        server_ip: result.server_ip,
        server_port: result.server_port,
        server_time: result.server_time,
        postgres_version: result.postgres_version,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  } catch (err: unknown) {
    // Log details securely on the server only, never leaking connection details or credentials to the client
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error("[Database Diagnostic Error]:", errorMessage);

    return NextResponse.json(
      {
        status: "disconnected",
        error: "Database connection failed",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        },
      }
    );
  }
}

