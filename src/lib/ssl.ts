/** SSL off for local and Render-internal hosts (no dot in the hostname), required for public hosts like Neon. */
export function sslFor(url: string): false | "require" {
  if (process.env.DATABASE_SSL === "disable") return false;
  if (process.env.DATABASE_SSL === "require") return "require";
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || !host.includes(".") ? false : "require";
}

