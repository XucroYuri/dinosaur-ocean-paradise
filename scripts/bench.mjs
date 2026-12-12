import { withBrowser } from "../tests/browser.mjs";

const viewport = { width: 390, height: 844 };
const percentile = (values, ratio) => +values.sort((first, second) => first - second)[Math.floor(values.length * ratio)].toFixed(2);
await withBrowser(async (browser, url) => {
  for (let run = 0; run < Number(process.env.RUNS || 1); run++) {
    const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true });
    await page.addInitScript(seed => {
      Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
      const proto = WebGL2RenderingContext.prototype;
      const draw = proto.drawElements;
      window.stats = { calls: 0, triangles: 0 };
      proto.drawElements = function(mode, count, ...args) {
        stats.calls++;
        stats.triangles += count / 3;
        return draw.call(this, mode, count, ...args);
      };
    }, 20261212 + run);
    await page.goto(url);
    await page.waitForTimeout(1200);
    const start = await page.evaluate(() => ({
      titleBytes: performance.getEntries().reduce((sum, entry) => sum + (entry.encodedBodySize || 0), 0),
      loadMs: Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd),
      firstPaint: performance.getEntriesByName("first-contentful-paint")[0]?.startTime
    }));
    await page.tap("#start");
    await page.waitForTimeout(1050);
    await page.tap('[data-game="2"]');
    await page.waitForSelector(".target");
    await page.waitForFunction(() => window.stats.triangles > 0, undefined, { timeout:7000 });
    await page.waitForTimeout(2700);
    const report = await page.evaluate(async () => {
      const gl = document.querySelector("#world").getContext("webgl2");
      const info = gl?.getExtension("WEBGL_debug_renderer_info");
      const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl ? "WebGL2" : "Canvas";
      const frames = [];
      const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(performance.now())));
      let previous = await frame();
      stats.calls = stats.triangles = 0;
      for (let index = 0; index < 90; index++) {
        const now = await frame();
        frames.push(now - previous);
        previous = now;
      }
      return { renderer, ...stats, frames, heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576) };
    });
    const { renderer, frames, calls, triangles, heapMiB } = report;
    if (triangles < frames.length * 100) throw new Error("insufficient rendered frames");
    console.log(JSON.stringify({ renderer, ...start, heapMiB, frames: frames.length,
      p50ms: percentile(frames, .5), p95ms: percentile(frames, .95),
      calls: Math.round(calls / frames.length), triangles: Math.round(triangles / frames.length) }));
    await page.close();
  }
}, process.argv[2], ["--use-angle=swiftshader"]);
