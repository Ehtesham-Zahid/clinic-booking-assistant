import postgres from "postgres";
import { sslFor } from "./ssl";

export { sslFor };

declare global {
  // eslint-disable-next-line no-var
  var __sql: ReturnType<typeof postgres> | undefined;
}

function makeClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  return postgres(url, {
    max: 5,
    ssl: sslFor(url),
    idle_timeout: 20,
    connect_timeout: 15,
  });
}

// Reuse one pool across hot reloads in dev.
export const sql = globalThis.__sql ?? (globalThis.__sql = makeClient());

export function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";
}

