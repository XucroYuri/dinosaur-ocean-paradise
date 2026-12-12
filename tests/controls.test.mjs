import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { withBrowser } from "./browser.mjs";

const idList = ["hideDeep1", "hideDeep2", "hideShallow", "spinRing", "spinDizzy"];
const seed = 121226;

test("the start control is stationary, every portal is tappable and unearned SVG medals stay hidden", () => withBrowser(async (browser, url) => {
  const page = await browser.newPage({ hasTouch:true, isMobile:true });
  await page.goto(url);
  const widths = fc.sample(fc.integer({ min:320, max:960 }), { seed, numRuns:8 });
  await page.waitForTimeout(900);
  const bounds = await page.evaluate(async () => {
    const start = document.querySelector("#start");
    const result = new Set();
    for (let index = 0; index < 15; index++) {
      await new Promise(resolve => requestAnimationFrame(resolve));
      result.add(JSON.stringify(start.getBoundingClientRect()));
    }
    return result.size;
  });
  assert.equal(bounds, 1);
  await page.tap("#start");
  await page.waitForTimeout(1050);
  for (const width of [320,375,...widths]) for (const tall of [true,false]) {
    const height = Math.round(width * 1.78);
    await page.setViewportSize(tall ? { width, height } : { width:height, height:width });
    const reachable = await page.evaluate(() => Array.from(document.querySelectorAll(".portal"), button => {
      const box = button.getBoundingClientRect();
      const top = box.top + box.height / 2;
      return box.width > 64 && box.bottom <= innerHeight && box.top > 0 &&
        document.elementFromPoint(box.left + box.width / 2, top)?.closest("button") === button;
    }));
    assert.deepEqual(reachable, [true,true,true,true,true], JSON.stringify(page.viewportSize()));
  }
  assert.equal(await page.locator(".medal:visible, #guide:visible").count(), 0);
}));

test("stale albums refresh in place, preserving keyboard focus without replaying the narration", () => withBrowser(async (browser, url) => {
  const context = await browser.newContext();
  const [reader, writer] = await Promise.all([context.newPage(),context.newPage()]);
  await Promise.all([reader.goto(url),writer.goto(url)]);
  await reader.click("#book");
  await reader.locator(".stamp").last().focus();
  for (const id of idList) {
    await writer.evaluate(async id => (await import("./src/progress.js")).progress.unlock(id), id);
  }
  await reader.waitForSelector("#parade:visible");
  assert.ok(await reader.evaluate(() => document.activeElement === document.querySelector(".stamp:last-child")));
  assert.equal(await reader.locator(".missing").count(), 0);
  await writer.evaluate(() => localStorage.setItem("dinoAudio", '{"muted":true}'));
  await reader.waitForSelector('#sound[aria-label="打开声音"]');
}));

test("low motion menus go idle, and disabled audio or a failed audio device cannot block navigation", () => withBrowser(async (browser, url) => {
  const page = await browser.newPage({ reducedMotion:"reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    const clear = CanvasRenderingContext2D.prototype.clearRect;
    window.clears = 0;
    CanvasRenderingContext2D.prototype.clearRect = function(...args) {
      window.clears++;
      return clear.call(this,...args);
    };
    window.AudioContext = class { constructor() { throw new Error("unavailable"); } };
  });
  await page.goto(url);
  await page.waitForTimeout(400);
  const start = await page.evaluate(() => window.clears);
  await page.waitForTimeout(250);
  const idle = await page.evaluate(() => window.clears);
  await page.click("#start");
  await page.waitForSelector("#map:visible");
  assert.deepEqual(errors, []);
  assert.equal(idle, start);
}));

test("all local prompts decode and only the latest requested voice can play, even after muting", () => withBrowser(async (browser, url) => {
  const page = await browser.newPage();
  await page.goto(url);
  await page.click("#sound");
  await page.click("#sound");
  const result = await page.evaluate(async () => {
    const { audio } = await import("./src/audio.js");
    const names = "again album all back choose clue dance dizzy faster find follow hello parade point sticker stop twirl up yay yes".split(" ");
    await Promise.all(names.map(name => audio.say(name)));
    const buffers = await Promise.all(names.map(name => audio.clips.get(name)));
    const latest = audio.speaker?.buffer === buffers.at(-1);
    const pending = audio.say("hello");
    audio.set("muted",true);
    await pending;
    return { count:buffers.filter(buffer => buffer?.duration > .9).length, latest, muted: !audio.speaker };
  });
  assert.deepEqual(result, { count:20, latest:true, muted:true });
}));

test("home ignores accidental repeats and an expired confirmation even when frames stall", () => withBrowser(async (browser, url) => {
  const page = await browser.newPage({ reducedMotion:"reduce", hasTouch:true });
  await page.goto(url);
  await page.tap("#start");
  await page.waitForTimeout(250);
  await page.tap(".portal:first-child");
  await page.waitForTimeout(300);
  const gaps = [0, 1, 80, 429, 430, 6000, 7000, ...fc.sample(fc.integer({min:0, max:430}), {seed,numRuns:8})];
  const confirmed = await page.evaluate(gaps => {
    const now = performance.now.bind(performance);
    const back = document.querySelector("#back");
    const hint = document.querySelector("#hint");
    let time = now();
    performance.now = () => time;
    for (const delay of gaps) {
      hint.click();
      back.click();
      time += delay;
      back.click();
      if (!back.classList.contains("confirm")) return false;
      hint.click();
      if (back.classList.contains("confirm")) return false;
    }
    hint.click();
    back.click();
    time += 550;
    back.click();
    performance.now = now;
    return true;
  },gaps);
  assert.ok(confirmed);
  await page.waitForSelector("#map:visible", {timeout:2000});
  assert.equal(await page.locator("#back.confirm").count(),0);
}, ".", ["--disable-webgl"]));
