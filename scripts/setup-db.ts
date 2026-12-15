// Creates tables, seeds doctors + demo accounts, and (unless --keep-data) restores the seed appointments.
// Usage: npm run db:setup            (fresh demo state)
//        npm run db:setup -- --keep-data   (schema + accounts only, used on deploy)
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { seedUsers, resetDemoData } from "../src/lib/seed";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const sql = postgres(url, { ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require", max: 1 });
  try {
    await sql.unsafe(readFileSync("db/schema.sql", "utf8"));
    await seedUsers(sql);
    const keep = process.argv.includes("--keep-data");
    const [{ count }] = await sql`SELECT count(*)::int AS count FROM appointments`;
    if (!keep || count === 0) {
      await resetDemoData(sql);
      console.log("Seed appointments restored.");
    }
    console.log("Database ready.");
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
