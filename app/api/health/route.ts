import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

/**
 * Liveness/readiness probe. Verifies the process is up *and* that PostgreSQL
 * answers a trivial query — used by deployments and by `npm run dev` smoke
 * tests. Returns 503 when the database is unreachable.
 */
export async function GET() {
  const startedAt = Date.now();

  try {
    await db.execute(sql`select 1`);

    return NextResponse.json({
      status: "ok",
      checks: { database: "up" },
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error("Health check failed", error);

    return NextResponse.json(
      {
        status: "error",
        checks: { database: "down" },
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
