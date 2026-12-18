import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load `.env.local` (Next.js convention) with `.env` as a fallback so the
// Drizzle CLI and the running app always resolve identical credentials.
config({ path: ".env.local" });
config({ path: ".env" });

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is missing. Copy .env.example to .env.local and set it.",
  );
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
  verbose: true,
  strict: true,
});
