#!/usr/bin/env node
// Layout check: loads the static export in headless Chrome, resizes it through
// every width from 320 to 2560 px (portrait and landscape), and fails if
// anything overlaps, is cut off, scrolls sideways or gets too small to read.
//
// Needs a build in out/ and Chrome (CHROME_PATH, or a usual install location).
// Talks to Chrome over its DevTools socket, so there is no dependency.
//
// Usage: npm run build && node scripts/check-layout.mjs
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "out");
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const CHROME = [
  process.env.CHROME_PATH,
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/opt/pw-browsers/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].find((p) => p && existsSync(p));

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".woff2": "font/woff2", ".ttf": "font/ttf", ".txt": "text/plain",
};

function serve() {
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (BASE && path.startsWith(BASE)) path = path.slice(BASE.length) || "/";
    let file = join(OUT, normalize(path));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!file.startsWith(OUT) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

// [width, height]: every 8 px through phones, tablets and laptops, coarser
// above, plus the real devices that sit on awkward edges.
const sizes = [];
for (let w = 320; w <= 1600; w += 8) sizes.push([w, Math.round(w * (w < 700 ? 2 : 1.4))]);
for (let w = 1664; w <= 2560; w += 128) sizes.push([w, Math.round(w * 0.5625)]);
sizes.push(
  [390, 844], [430, 932], [744, 1133], [768, 1024], [820, 1180], [834, 1194], [1024, 1366], // portrait
  [568, 320], [667, 375], [844, 390], [932, 430], [1133, 744], [1180, 820], [1366, 1024], // landscape
  [1280, 720], [1319, 760], [1320, 760], [1599, 900], [1600, 900],
);

// Runs in the page. Returns a list of problems at the current size.
function audit() {
  const problems = [];
  const vw = document.documentElement.clientWidth;
  const box = (el) => el.getBoundingClientRect();
  const name = (el) => (el.textContent || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 30);
  const hit = (a, b, pad = 1) =>
    a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad;

  const extra = document.documentElement.scrollWidth - vw;
  if (extra > 0) problems.push(`page scrolls sideways by ${extra}px`);

  const headings = [...document.querySelectorAll("h1, h2, h3")];
  const charts = [...document.querySelectorAll("section svg")].filter((s) => box(s).width > 80);
  for (const h of headings)
    for (const c of charts) if (hit(box(h), box(c))) problems.push(`chart covers heading "${name(h)}"`);
  for (let i = 0; i < charts.length; i++)
    for (let j = i + 1; j < charts.length; j++)
      if (!charts[i].contains(charts[j]) && hit(box(charts[i]), box(charts[j]))) problems.push("two charts overlap");

  // The h1 box spans the page; measure its letters.
  const title = document.createRange();
  title.selectNodeContents(document.querySelector("h1"));
  const toggle = document.querySelector("button[aria-label^='Switch to']");
  if (hit(title.getBoundingClientRect(), box(toggle))) problems.push("title runs under the theme button");

  for (const svg of charts) {
    const texts = [...svg.querySelectorAll("text")].filter((t) => box(t).width > 0);
    const rects = texts.map((t) => {
      // Trim the line box to roughly the glyphs.
      const r = box(t);
      const v = r.width > r.height ? r.height * 0.2 : 0;
      return { left: r.left, right: r.right, top: r.top + v, bottom: r.bottom - v };
    });
    let smallest = Infinity;
    texts.forEach((t, i) => {
      const px = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(t.getScreenCTM().a, t.getScreenCTM().b);
      smallest = Math.min(smallest, px);
      if (rects[i].left < 0 || rects[i].right > vw) problems.push(`"${name(t)}" is off screen`);
      const s = box(svg);
      if (getComputedStyle(svg).overflow !== "visible" && (rects[i].left < s.left - 1 || rects[i].right > s.right + 1))
        problems.push(`"${name(t)}" is cut off`);
      for (let j = i + 1; j < texts.length; j++)
        if (hit(rects[i], rects[j])) problems.push(`"${name(t)}" overlaps "${name(texts[j])}"`);
    });
    if (smallest < 7.2) problems.push(`chart text shrinks to ${smallest.toFixed(1)}px`);
  }

  for (const table of document.querySelectorAll("table")) {
    const holder = table.parentElement;
    if (table.offsetWidth > holder.clientWidth + 1) problems.push(`table is ${table.offsetWidth - holder.clientWidth}px too wide`);
  }
  for (const cell of document.querySelectorAll("[role=tabpanel] td span"))
    if (cell.getClientRects().length > 1) { problems.push(`"${name(cell)}" wraps`); break; }

  const days = [...document.querySelectorAll("svg[aria-label^='Streak Year'] rect")];
  if (days.some((d) => box(d).right > vw)) problems.push("daily log is cut off");
  const day = Math.min(...days.slice(0, 40).map((d) => box(d).width));
  if (day < 8) problems.push(`daily log days are only ${day.toFixed(1)}px`);

  if (innerHeight >= 360)
    for (const panel of document.querySelectorAll("[role=tabpanel] .aspect-square"))
      if (box(panel).height > innerHeight) problems.push("run map or chart is taller than the screen");
  return [...new Set(problems)];
}

// Second pass: everything opened up, widest table rows, filtered curve.
function openEverything() {
  const click = (sel, text) =>
    [...document.querySelectorAll(sel)].find((e) => e.textContent.includes(text))?.click();
  click("[role=tab]", "Personal Bests");
  click("section tr", "Canada");
  click("section tr", "United States");
  return new Promise((ok) =>
    setTimeout(() => {
      click("section tr", "New York");
      click("button", "Filtered");
      [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === "clear")?.click();
      setTimeout(ok, 300);
    }, 300),
  );
}

async function main() {
  if (!existsSync(join(OUT, "index.html"))) throw new Error("no build in out/ — run npm run build first");
  if (!CHROME) throw new Error("Chrome not found — set CHROME_PATH");
  const server = await serve();
  const profile = mkdtempSync(join(tmpdir(), "layout-"));
  // --no-sandbox: CI containers; the only page opened is our own build.
  const chrome = spawn(CHROME, [
    "--headless=new", "--no-sandbox", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--hide-scrollbars", "about:blank",
  ]);
  try {
    const wsUrl = await new Promise((ok, fail) => {
      let log = "";
      chrome.stderr.on("data", (d) => {
        log += d;
        const m = log.match(/DevTools listening on (ws:\S+)/);
        if (m) ok(m[1]);
      });
      chrome.on("exit", () => fail(new Error(`Chrome did not start:\n${log}`)));
    });
    const ws = new WebSocket(wsUrl);
    await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
    let id = 0;
    const pending = new Map();
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      if (m.error) p.fail(new Error(m.error.message));
      else p.ok(m.result);
    };
    const send = (method, params = {}, sessionId) =>
      new Promise((ok, fail) => {
        pending.set(++id, { ok, fail });
        ws.send(JSON.stringify({ id, method, params, sessionId }));
      });

    const url = `http://127.0.0.1:${server.address().port}${BASE}/`;
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const resize = (width, height) =>
      send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);

    await resize(1280, 900);
    await send("Page.navigate", { url }, sessionId);
    const ready = `(async () => { for (let i = 0; i < 150; i++) { if (document.querySelector("svg[aria-label^='GPX trace']")) { await document.fonts.ready; return true; } await new Promise((r) => setTimeout(r, 100)); } return false; })()`;
    if (!(await run(ready))) throw new Error("the page never finished loading a route");

    const failures = new Map();
    for (const state of ["as loaded", "everything open"]) {
      if (state === "everything open") {
        await resize(1280, 900);
        await run(`(${openEverything})()`);
      }
      for (const [w, h] of sizes) {
        await resize(w, h);
        const problems = await run(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))).then(${audit})`);
        for (const p of problems) {
          const key = `${state}: ${p}`;
          failures.set(key, [...(failures.get(key) ?? []), `${w}x${h}`]);
        }
      }
    }
    for (const [what, at] of failures) console.log(`✖ ${what} — at ${at.length} sizes: ${at.slice(0, 6).join(", ")}${at.length > 6 ? ", …" : ""}`);
    console.log(failures.size ? `\n${failures.size} layout problem(s)` : `Layout OK at ${sizes.length} sizes, 320–2560 px, in 2 states`);
    process.exitCode = failures.size ? 1 : 0;
    ws.close();
  } finally {
    const gone = new Promise((ok) => chrome.on("exit", ok));
    chrome.kill();
    await gone;
    server.close();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
