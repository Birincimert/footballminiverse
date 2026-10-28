/**
 * Database Client Singleton (Prisma 7 with PostgreSQL Driver Adapter)
 * Following docs/handbook/05_FOLDER_STRUCTURE.md #17 and 07_DATABASE.md
 * Server-only boundary.
 */

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";
import "dotenv/config";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: pg.Pool | undefined;
};

export function createPrismaClient(): PrismaClient {
  const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/footballminiverse?schema=public";

  const isCloudPostgres =
    connectionString.includes("neon.tech") ||
    connectionString.includes("supabase.co") ||
    connectionString.includes("vercel-storage.com") ||
    connectionString.includes("sslmode=require") ||
    connectionString.includes("pooler");

  const pool =
    globalForPrisma.pgPool ??
    new pg.Pool({
      connectionString,
      max: process.env.NODE_ENV === "production" ? 10 : 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 25000,
      keepAlive: true,
      ssl: isCloudPostgres ? { rejectUnauthorized: false } : undefined,
    });

  globalForPrisma.pgPool = pool;

  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  });
}

export const db: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

// Maintain client singleton across all serverless invocations and dev reloads
globalForPrisma.prisma = db;
