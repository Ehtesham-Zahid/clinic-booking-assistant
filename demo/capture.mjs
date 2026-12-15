// Records the real app at 1920x1080 for the demo video. Run with the dev server on :3017.
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.HOME + "/.claude/skills/reel-studio/node_modules/playwright");
const BASE = "http://localhost:3017";
const OUT = new URL("./clips/", import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
const only = process.argv[2];

// a visible cursor, since recorded video has none
const CURSOR = `
addEventListener('DOMContentLoaded', () => {
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;z-index:99999;left:0;top:0;width:22px;height:22px;border-radius:50%;background:rgba(30,27,24,.85);border:3px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;transform:translate(-50%,-50%);transition:width .12s,height .12s';
  document.body.appendChild(c);
  addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; });
  addEventListener('mousedown', () => { c.style.width = c.style.height = '16px'; });
  addEventListener('mouseup', () => { c.style.width = c.style.height = '22px'; });
});`;

const browser = await chromium.launch();
async function clip(name, fn) {
  if (only && only !== name) return;
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } } });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks = [];
  page.mark = (m) => marks.push([m, (Date.now() - t0) / 1000]);
  try { await fn(page); } catch (e) { await page.screenshot({ path: OUT + name + "-fail.png" }); throw e; }
  await page.waitForTimeout(800);
  const v = page.video();
  await ctx.close();
  fs.renameSync(await v.path(), OUT + name + ".webm");
  fs.writeFileSync(OUT + name + ".marks.json", JSON.stringify(marks, null, 1));
  console.log(name, "done", marks);
}
const glide = async (page, loc, steps = 25) => { const b = await loc.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps }); };
const click = async (page, loc) => { await glide(page, loc); await page.waitForTimeout(250); await loc.click(); };
const login = async (page, email) => {
  await page.goto(BASE + "/login"); await page.waitForTimeout(1200);
  await click(page, page.locator('input[type="email"]'));
  await page.keyboard.type(email, { delay: 35 });
  await click(page, page.locator('input[type="password"]'));
  await page.keyboard.type("Demo123!", { delay: 60 });
  await click(page, page.getByRole("button", { name: /Sign in/ }));
  await page.waitForURL(/patient|reception|doctor/); await page.waitForTimeout(1800);
};
const ask = async (page, text) => {
  const box = page.getByLabel("Message Raabta");
  await click(page, box);
  await page.keyboard.type(text, { delay: 55 });
  await page.waitForTimeout(400);
  await page.keyboard.press("Enter");
  page.mark("sent:" + text);
};

await clip("landing", async (page) => {
  await page.goto(BASE + "/"); page.mark("load");
  await page.mouse.move(300, 500);
  await page.waitForTimeout(1500);
  await page.mouse.move(700, 420, { steps: 60 });
  await page.waitForTimeout(4000);
  await page.mouse.move(1300, 560, { steps: 60 });
  await page.waitForTimeout(5000);
  page.mark("scroll");
  for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 90); await page.waitForTimeout(60); }
  await page.waitForTimeout(2500);
});

await clip("patient", async (page) => {
  await login(page, "bilal@shifacare.example"); page.mark("in");
  await page.waitForTimeout(1500);
  await ask(page, "Thursday wala appointment Friday same time kar do");
  await page.locator("#chat button").filter({ hasText: /^Confirm$/ }).last().waitFor({ timeout: 90000 });
  page.mark("proposal");
  await page.waitForTimeout(3500);
  await click(page, page.locator("#chat button").filter({ hasText: /^Confirm$/ }).last());
  page.mark("confirmed");
  await page.waitForTimeout(4000);
  await ask(page, "Saturday morning ho sakta hai?");
  await page.waitForTimeout(2000);
  await page.getByRole("status").waitFor({ state: "detached", timeout: 90000 }).catch(() => {});
  page.mark("saturday-reply");
  await page.waitForTimeout(5000);
  await ask(page, "Book me with the dentist on Wednesday at 4");
  const chip = page.locator("#chat button").filter({ hasText: /Wed 16 Dec 16:30/ }).last();
  await chip.waitFor({ timeout: 90000 });
  page.mark("taken-reply");
  await page.waitForTimeout(4000);
  await click(page, chip);
  await page.locator("#chat button").filter({ hasText: /^Confirm$/ }).last().waitFor({ timeout: 90000 });
  page.mark("proposal2");
  await page.waitForTimeout(3000);
  await click(page, page.locator("#chat button").filter({ hasText: /^Confirm$/ }).last());
  page.mark("confirmed2");
  await page.waitForTimeout(4500);
});

await clip("reception", async (page) => {
  await login(page, "reception@shifacare.example"); page.mark("in");
  await page.mouse.move(900, 500, { steps: 40 });
  await page.waitForTimeout(3000);
  await click(page, page.getByLabel("Doctor"));
  await page.getByLabel("Doctor").selectOption({ index: 1 }).catch(() => {});
  page.mark("filter");
  await page.waitForTimeout(3500);
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 90); await page.waitForTimeout(60); }
  await page.waitForTimeout(3500);
});

await clip("doctor", async (page) => {
  await login(page, "nadia@shifacare.example"); page.mark("in");
  await page.mouse.move(1000, 500, { steps: 40 });
  await page.waitForTimeout(5000);
});

await browser.close();
