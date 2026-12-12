import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { withBrowser } from "./browser.mjs";

test("runtime including local library stays below half of 2.0 script bytes", () => {
  const sizes = ["src", "vendor"].flatMap(folder => readdirSync(folder, { recursive: true })
    .filter(path => path.endsWith(".js")).map(path => statSync(`${folder}/${path}`).size));
  assert.ok(sizes.reduce((sum, bytes) => sum + bytes, 0) < 717825);
});

test("the cover needs no GPU, unvisited world images or downloaded geometry", () => withBrowser(async (browser, url) => {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (type === "webgl2") window.requested = true;
      return original.call(this, type, ...args);
    };
  });
  await page.goto(url, { waitUntil: "networkidle" });
  assert.equal(await page.evaluate(() => !!window.requested), false);
  const paths = await page.evaluate(() => performance.getEntriesByType("resource").map(entry => entry.name));
  assert.deepEqual(paths.filter(path => /vendor|figures|lagoon|wreck|moon/.test(path)), []);
}));

test("slow or missing 3D code never starts an invisible round or loses the selected activity", () => withBrowser(async (browser,url) => {
  const page = await browser.newPage({ reducedMotion:"reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/renderer.js", async route => {
    await gate;
    await route.abort();
  });
  await page.goto(url);
  await page.click("#book");
  await page.click(".stamp:nth-child(2)");
  await page.waitForTimeout(380);
  const pending = await page.locator(".target:visible").count();
  release();
  await page.waitForSelector(".target:visible",{ timeout:4000 });
  await page.waitForFunction(() => document.querySelector("#world").getContext("2d")?.getImageData(0,0,innerWidth,innerHeight).data.some(value => value),
    undefined,{ timeout:4000 });
  assert.equal(await page.locator(".target").count(),5);
  assert.equal(pending,0);
  assert.deepEqual(errors,[]);
}));

test("stationary reef geometry is reused on software WebGL while swimming and opening remain live", () => withBrowser(async (browser,url) => {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  await page.goto(url);
  const result = await page.evaluate(async () => {
    const { Stage } = await import("./src/engine.js");
    const { Adventure } = await import("./src/play.js");
    const { Effects } = await import("./src/effects.js");
    const stage = new Stage(document.querySelector("#world"));
    stage.resize(390,844);
    await stage.ready;
    const gl = stage.canvas.getContext("webgl2");
    const draw = gl.drawElements.bind(gl);
    let triangles = 0;
    gl.drawElements = (mode, count, ...args) => {
      triangles += count / 3;
      draw(mode,count,...args);
    };
    const fx = new Effects(document.querySelector("#floor"),document.querySelector("#bubbles"));
    fx.resize(390,844);
    const game = new Adventure(2,stage,fx,() => 0);
    game.since = game.elapsed = 2.1;
    const render = () => {
      triangles = 0;
      game.update(.02);
      return triangles;
    };
    const first = render();
    const still = render();
    const reef = document.querySelector("#reef");
    const visible = reef?.getContext("2d").getImageData(0,0,390,844).data.some(value => value);
    game.input((game.answer + 1) % 6);
    const opened = render();
    const animated = render();
    game.since = 14;
    render();
    const inFront = stage.canvas.nextSibling === reef;
    stage.resize(640,360);
    game.resize(640,360);
    render();
    const resized = reef?.width === 640 && reef?.height === 360;
    return { first, still, opened, animated, visible, inFront, resized };
  });
  assert.ok(result.still > 0 && result.still < result.first * .5,JSON.stringify(result));
  assert.ok(result.opened > result.still && result.animated > result.still);
  assert.ok(result.visible && result.inFront && result.resized, JSON.stringify(result));
}, ".", ["--use-angle=swiftshader"]));

test("real WebGL draws nonempty actors within a software triangle budget and survives context loss", () => withBrowser(async (browser, url) => {
  const page = await browser.newPage({ viewport: { width:390, height:844 } });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(url);
  const result = await page.evaluate(async () => {
    const { Stage } = await import("./src/engine.js");
    const canvas = document.createElement("canvas");
    document.body.append(canvas);
    const stage = new Stage(canvas);
    stage.resize(390,844);
    await stage.ready;
    const gl = canvas.getContext("webgl2");
    const draw = gl.drawElements.bind(gl);
    let triangles = 0;
    gl.drawElements = (mode, count, ...args) => {
      triangles += count / 3;
      draw(mode, count, ...args);
    };
    stage.begin(2, 2);
    for (let index = 0; index < 7; index++) stage.draw("buddy",2,45 + index * 46,110,22);
    for (let index = 0; index < 6; index++) stage.draw("spot",index,95 + index % 2 * 200,300 + 185 * Math.floor(index / 2),80);
    stage.end();
    const budget = triangles;
    const coverage = [];
    for (const kind of ["dino", "buddy", "spot", "halo"]) {
      for (let index = 0; index < ({ dino:3, buddy:3, spot:6, halo:1 })[kind]; index++) {
        stage.begin(index,1);
        stage.draw(kind,index,195,460,120,{ pitch:.33 });
        stage.end();
        const pixels = new Uint8Array(390 * 844 * 4);
        gl.readPixels(0,0,390,844,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        coverage.push(new Uint32Array(pixels.buffer).filter(color => color).length);
      }
    }
    const error = gl.getError();
    const lost = new Promise(resolve => canvas.addEventListener("webglcontextlost", () => resolve(), { once:true }));
    gl.getExtension("WEBGL_lose_context").loseContext();
    await lost;
    await stage.ready;
    stage.begin(5, 3);
    stage.draw("dino",1,195,460,120);
    stage.end();
    return { budget, coverage, error, fallback: !!stage.flat?.getImageData(0,0,390,844).data.some(value => value) };
  });
  assert.deepEqual(errors, []);
  assert.equal(result.error, 0);
  assert.ok(result.coverage.every(count => count > 300), result.coverage.join(","));
  assert.ok(result.budget > 0 && result.budget < 60000, `triangles ${result.budget}`);
  assert.ok(result.fallback);
}, ".", ["--use-angle=swiftshader"]));
