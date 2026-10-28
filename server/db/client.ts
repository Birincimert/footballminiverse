/**
 * Database Client Singleton (Prisma 7 with PostgreSQL Driver Adapter)
 * Following docs/handbook/05_FOLDER_STRUCTURE.md #17 and 07_DATABASE.md
 * Server-only boundary.
 */

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";
import "dotenv/config";

export interface DatabaseDiagnosticSummary {
  envSource: "DATABASE_URL" | "POSTGRES_PRISMA_URL" | "POSTGRES_URL" | "FALLBACK_LOCALHOST";
  isLocalhost: boolean;
  isCloudManaged: boolean;
  isPooledEndpoint: boolean;
  sslEnabled: boolean;
  poolMax: number;
  connectionTimeoutMillis: number;
  circuitBreakerOpen: boolean;
}

const CIRCUIT_BREAKER_COOLDOWN_MS = 15_000;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: pg.Pool | undefined;
  dbUnreachableUntilMs: number | undefined;
  diagnosticsLogged: boolean | undefined;
};

function resolveConnectionConfig(): {
  connectionString: string;
  envSource: DatabaseDiagnosticSummary["envSource"];
} {
  if (process.env.DATABASE_URL?.trim()) {
    return { connectionString: process.env.DATABASE_URL.trim(), envSource: "DATABASE_URL" };
  }
  if (process.env.POSTGRES_PRISMA_URL?.trim()) {
    return {
      connectionString: process.env.POSTGRES_PRISMA_URL.trim(),
      envSource: "POSTGRES_PRISMA_URL",
    };
  }
  if (process.env.POSTGRES_URL?.trim()) {
    return { connectionString: process.env.POSTGRES_URL.trim(), envSource: "POSTGRES_URL" };
  }
  return {
    connectionString:
      "postgresql://postgres:postgres@localhost:5432/footballminiverse?schema=public",
    envSource: "FALLBACK_LOCALHOST",
  };
}

export function isConnectionTimeoutError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("timeout exceeded when trying to connect") ||
    msg.includes("connection terminated due to connection timeout") ||
    msg.includes("timeout expired") ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("ehostunreach") ||
    msg.includes("enotfound") ||
    msg.includes("can't reach database server")
  );
}

export function recordDatabaseQueryFailure(err: unknown): void {
  if (isConnectionTimeoutError(err)) {
    globalForPrisma.dbUnreachableUntilMs = Date.now() + CIRCUIT_BREAKER_COOLDOWN_MS;
  }
}

export function isDatabaseTemporarilyUnreachable(): boolean {
  const until = globalForPrisma.dbUnreachableUntilMs ?? 0;
  return Date.now() < until;
}

export function resetDatabaseCircuitBreaker(): void {
  globalForPrisma.dbUnreachableUntilMs = 0;
}

export function getDatabaseDiagnosticSummary(): DatabaseDiagnosticSummary {
  const { connectionString, envSource } = resolveConnectionConfig();
  const isLocalhost =
    connectionString.includes("@localhost") || connectionString.includes("@127.0.0.1");
  const isCloudManaged =
    connectionString.includes("neon.tech") ||
    connectionString.includes("supabase.co") ||
    connectionString.includes("vercel-storage.com") ||
    connectionString.includes("sslmode=require");
  const isPooledEndpoint =
    connectionString.includes("pooler") ||
    connectionString.includes("pgbouncer=true") ||
    connectionString.includes(":6543") ||
    connectionString.includes(":6432");
  const sslEnabled = isCloudManaged || isPooledEndpoint;
  const poolMax =
    Number(process.env.DB_POOL_MAX) || (process.env.NODE_ENV === "production" ? 3 : 5);
  const connectionTimeoutMillis = Number(process.env.DB_CONNECT_TIMEOUT_MS) || 4000;

  return {
    envSource,
    isLocalhost,
    isCloudManaged,
    isPooledEndpoint,
    sslEnabled,
    poolMax,
    connectionTimeoutMillis,
    circuitBreakerOpen: isDatabaseTemporarilyUnreachable(),
  };
}

export function createPrismaClient(): PrismaClient {
  const { connectionString } = resolveConnectionConfig();
  const diagnostics = getDatabaseDiagnosticSummary();

  if (
    !globalForPrisma.diagnosticsLogged &&
    (process.env.NODE_ENV === "production" || process.env.VERCEL === "1")
  ) {
    globalForPrisma.diagnosticsLogged = true;
    if (diagnostics.envSource === "FALLBACK_LOCALHOST" || diagnostics.isLocalhost) {
      console.error(
        `[DB Config Warning] Production runtime resolved datasource to localhost (source=${diagnostics.envSource}). Verify DATABASE_URL in Vercel Environment Variables.`
      );
    } else {
      console.info(
        `[DB Config] Initialized Prisma PG Pool (source=${diagnostics.envSource}, pooled=${diagnostics.isPooledEndpoint}, ssl=${diagnostics.sslEnabled}, max=${diagnostics.poolMax}, connectTimeoutMs=${diagnostics.connectionTimeoutMillis})`
      );
    }
  }

  let pool = globalForPrisma.pgPool;
  if (!pool) {
    pool = new pg.Pool({
      connectionString,
      max: diagnostics.poolMax,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: diagnostics.connectionTimeoutMillis,
      query_timeout: 5000,
      statement_timeout: 5000,
      keepAlive: true,
      ssl: diagnostics.sslEnabled ? { rejectUnauthorized: false } : undefined,
    });

    pool.on("error", (err) => {
      recordDatabaseQueryFailure(err);
      console.error("[DB Pool Error] Idle client error:", err.message);
    });

    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
}

export const db: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

// Maintain client singleton across all serverless invocations and dev reloads
globalForPrisma.prisma = db;
