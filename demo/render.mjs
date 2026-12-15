// node render.mjs stills 1,10,20   |  node render.mjs all
// Steps comp/index.html through time in Playwright (files served via page.route, no server) and saves frames.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.HOME + "/.claude/skills/reel-studio/node_modules/playwright");
const ROOT = process.cwd();
const URL_ = "http://demo.local/comp/index.html";
const TYPES = { ".html": "text/html", ".json": "application/json", ".jpg": "image/jpeg" };
const mode = process.argv[2];
const plan = JSON.parse(fs.readFileSync("comp/plan.json"));
const FPS = 30, N = Math.round(plan.total * FPS);
fs.mkdirSync("out/frames", { recursive: true });
fs.mkdirSync("review", { recursive: true });
const browser = await chromium.launch();
async function worker(frames, tag) {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.route("http://demo.local/**", (r) => {
    const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "" });
    r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || "application/octet-stream" });
  });
  await p.goto(URL_);
  await p.evaluate(() => window.init());
  for (const [i, t, file] of frames) {
    await p.evaluate((t) => window.render(t), t);
    await p.screenshot({ path: file, type: "jpeg", quality: 93 });
    if (i % 300 === 0) console.log(tag, i);
  }
  await p.close();
}
if (mode === "stills") {
  const ts = process.argv[3].split(",").map(Number);
  await worker(ts.map((t, i) => [i, t, `review/still-${t}.jpg`]), "s");
} else {
  const W = 5, all = [];
  const [from, to] = mode === "range" ? [Math.round(+process.argv[3] * FPS), Math.round(+process.argv[4] * FPS)] : [0, N];
  for (let i = from; i < to; i++) all.push([i, i / FPS, `out/frames/${String(i + 1).padStart(5, "0")}.jpg`]);
  await Promise.all(Array.from({ length: W }, (_, w) => worker(all.filter((_, i) => i % W === w), "w" + w)));
}
await browser.close();
