import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import fc from "fast-check";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { withBrowser } from "./browser.mjs";

const archive = readFileSync("dist/index.html","utf8");
const ids = ["hideDeep1","hideDeep2","hideShallow","spinRing","spinDizzy"];
const album = "dinoParadiseProgress";
const sound = "dinoAudio";
const legacy = { voiceOn:true, musicOn:false, volume:.46, sfxOn:true, future:{ version:3 } };

test("checkout line endings preserve offline bytes and web digest", () => {
  const directory = mkdtempSync(resolve(tmpdir(), "dino-checkout-"));
  try {
    for (const name of ["src", "vendor", "assets"]) cpSync(name, resolve(directory,name), { recursive:true });
    const entry = readFileSync("dist/web/index.html","utf8");
    fc.assert(fc.property(fc.array(fc.constantFrom("\n","\r\n"), { minLength:1, maxLength:12 }), endings => {
      for (const name of ["index.html","style.css","favicon.svg","LICENSE"]) {
        let index = 0;
        writeFileSync(resolve(directory,name), readFileSync(name,"utf8").replace(/\r\n?|\n/g, () => endings[index++ % endings.length]));
      }
      execFileSync(process.execPath, [resolve("scripts/build.mjs")], { cwd:directory });
      assert.ok(readFileSync(resolve(directory,"dist/index.html"),"utf8") === archive);
      assert.equal(readFileSync(resolve(directory,"dist/web/index.html"),"utf8"), entry);
    }), { seed:12122026, numRuns:8, examples:[[["\r\n"]]] });
  } finally {
    rmSync(directory, { recursive:true, force:true });
  }
});

test("each of the ten pictures and twenty prompts is embedded exactly once", () => {
  const images = archive.match(/data:image\/webp;base64,[\w/+=]+/g);
  const prompts = archive.match(/data:audio\/mpeg;base64,[\w/+=]+/g);
  assert.equal(new Set(images).size,10);
  assert.equal(images.length,10);
  assert.equal(new Set(prompts).size,20);
  assert.equal(prompts.length,20);
});

for (const offline of [false,true]) {
  test(offline ? "single-file touch game without a GPU or network" : "versioned subdirectory upgrade with legacy data and real WebGL", () =>
    withBrowser(async (browser, root) => {
      const url = offline ? pathToFileURL(resolve("dist/index.html")).href : root + "web/";
      const context = await browser.newContext({
        viewport: offline ? { width:390, height:844 } : { width:1024, height:640 },
        hasTouch:offline, isMobile:offline, reducedMotion:"reduce"
      });
      const page = await context.newPage();
      page.setDefaultTimeout(9000);
      const errors = [];
      const paths = new Set();
      page.on("pageerror", error => errors.push(error.message));
      page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
      if (offline) await context.setOffline(true);
      await page.goto(offline ? url : root);
      await page.evaluate(({album,sound,legacy}) => {
        localStorage.setItem(album, JSON.stringify({ spinDizzy:true, future:{ treasure:42 } }));
        localStorage.setItem(sound, JSON.stringify(legacy));
      }, { album,sound,legacy });
      page.on("request", request => {
        if (/^https?:/.test(request.url()) && request.url() !== url) paths.add(request.url());
      });
      if (offline) await page.reload();
      else await page.goto(url);
      const tap = selector => offline ? page.tap(selector) : page.click(selector);
      const visible = selector => page.waitForSelector(selector + ":visible");
      const wait = duration => page.waitForTimeout(duration);
      const home = async () => {
        await tap("#back");
        assert.equal(await page.innerText("#back"), "?");
        await wait(530);
        await tap("#back");
        await visible("#map");
        await wait(230);
      };
      assert.equal(await page.innerText("#count"), "1 / 5");
      await tap("#settings");
      assert.equal(await page.getAttribute('[data-key="musicOn"]',"aria-checked"),"false");
      assert.equal(await page.inputValue("#volumeSlider"),"46");
      await tap('[data-key="sfxOn"]');
      await tap("#closePanel");
      await tap("#start");
      await visible("#map");
      await wait(220);
      for (const index of [0,1,2,4,3]) {
        await tap(`[data-game="${index}"]`);
        await visible("#game");
        await wait(480);
        const active3D = await page.evaluate(() => !!document.getElementById("world").getContext("webgl2"));
        assert.equal(active3D, !offline);
        if (index < 3) {
          const targets = await page.locator(".target").all();
          assert.equal(targets.length, index + 4);
          for (const button of targets) {
            if (await button.isHidden()) break;
            if (offline) await button.tap();
            else await button.click();
            await wait(580);
            if (await page.locator(".target:visible").count() === 1) break;
          }
          await visible("#reward");
          await visible('#action[data-icon="loop"]');
          await tap("#action");
          assert.equal(await page.locator(".target:enabled").count(), index + 4);
        } else {
          await tap("#action");
          await visible('#action[data-icon="loop"]');
          assert.equal(await page.isVisible("#reward"), index === 3);
        }
        if (index !== 3) await home();
      }
      await tap("#reward");
      await visible(".note:first-child");
      await wait(230);
      for (const index of [3,1,4,2,5]) await tap(`.note:nth-child(${index})`);
      assert.equal(await page.locator(".note:disabled").count(),5);
      await visible(".note:enabled");
      await home();
      assert.equal(await page.locator(".medal:visible").count(),5);
      await page.reload();
      await tap("#book");
      await visible("#parade");
      assert.equal(await page.locator(".stamp.missing").count(),0);
      const saved = await page.evaluate(({album,sound}) => [album,sound].map(key => JSON.parse(localStorage.getItem(key))), {album,sound});
      assert.deepEqual(saved[0], { ...Object.fromEntries(ids.map(id => [id,true])), future:{ treasure:42 } });
      assert.deepEqual(saved[1], { ...legacy, sfxOn:false });
      assert.deepEqual(errors,[]);
      if (offline) assert.equal(paths.size,0);
      else {
        assert.ok(paths.size > 10);
        const directory = await page.getAttribute("html","data-root");
        assert.match(directory,/^r\/[a-f0-9]{16}\/$/);
        for (const path of paths) assert.ok(path.startsWith(url + directory),path);
      }
    }, "dist", offline ? ["--disable-webgl"] : ["--use-angle=swiftshader"]));
}
