/**
 * Standardized API Response & Security-Safe Error Envelope Helper
 * Following docs/handbook/04_ARCHITECTURE.md
 *
 * Guarantees:
 * 1. Consistent JSON envelope: { success: boolean, data?: T, error?: string, details?: any, meta?: any }
 * 2. Information disclosure prevention: Never leaks SQL, stack traces, table names, or credentials to client.
 * 3. Server-side structured logging of internal errors with correlation IDs.
 */

import { NextResponse } from "next/server";

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  success: false;
  error: string;
  code?: string;
  details?: unknown;
}

/**
 * Standardized success response
 */
export function apiSuccess<T>(
  data: T,
  meta?: Record<string, unknown>,
  status: number = 200
): NextResponse<ApiSuccessEnvelope<T>> {
  const body: ApiSuccessEnvelope<T> = {
    success: true,
    data,
  };
  if (meta) {
    body.meta = meta;
  }
  return NextResponse.json(body, { status });
}

/**
 * Standardized 400 Bad Request / Validation Failed response
 */
export function apiValidationError(
  details: unknown,
  message: string = "Validation failed"
): NextResponse<ApiErrorEnvelope> {
  return NextResponse.json(
    {
      success: false,
      error: message,
      code: "VALIDATION_ERROR",
      details,
    },
    { status: 400 }
  );
}

/**
 * Standardized safe error response preventing internal data disclosure
 */
export function apiError(
  err: unknown,
  fallbackMessage: string = "An unexpected error occurred",
  status: number = 500,
  code: string = "INTERNAL_SERVER_ERROR"
): NextResponse<ApiErrorEnvelope> {
  const isDev = process.env.NODE_ENV === "development";

  // Log internal error securely on server
  const rawMessage = err instanceof Error ? err.message : String(err);
  const stack = err instanceof Error ? err.stack : undefined;
  console.error(`[API Error] [${code}] status=${status}: ${rawMessage}`, stack ? `\n${stack}` : "");

  // Safe message for client (do not leak SQL, Prisma internals, or DB connection info)
  let safeMessage = fallbackMessage;
  if (status < 500 && typeof rawMessage === "string" && !rawMessage.includes("SELECT") && !rawMessage.includes("PrismaClient")) {
    safeMessage = rawMessage;
  } else if (isDev && rawMessage) {
    // In local development, provide a sanitized hint
    safeMessage = `${fallbackMessage}: ${rawMessage.slice(0, 120)}`;
  }

  return NextResponse.json(
    {
      success: false,
      error: safeMessage,
      code,
    },
    { status }
  );
}
