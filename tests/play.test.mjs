import test from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";
import { withBrowser } from "./browser.mjs";

const seed = 20261212;
const screens = [[320,568], [360,640], [390,844], [768,1024], [568,320], [740,360], [844,390],
  [1024,768], [1440,900], [375,600], [428,926], [640,960], [393,852], [540,720], [720,540]];
const steps = fc.sample(fc.array(fc.integer({ min: 13, max: 220 }), { minLength: 4, maxLength: 17 }), { seed, numRuns: 32 });

async function exercise(run) {
  return withBrowser(async (browser, url) => {
    const page = await browser.newPage({ viewport: { width:390, height:844 }, hasTouch:true, isMobile:true });
    await page.goto(url);
    await page.evaluate(async () => {
      const { Adventure } = await import("./src/play.js");
      const { Effects } = await import("./src/effects.js");
      const { audio } = await import("./src/audio.js");
      document.getElementById("title").hidden = true;
      document.getElementById("game").hidden = false;
      document.getElementById("book").hidden = true;
      document.getElementById("back").hidden = false;
      document.getElementById("park").classList.add("calm");
      document.getElementById("park").dataset.screen = "game";
      const fx = new Effects(document.createElement("canvas"), document.createElement("canvas"));
      fx.resize(390,844);
      const awards = [];
      const stage = { width:390, height:844, begin() {}, draw() {}, end() {} };
      window.round = (world, calm = false) => {
        audio.prefs.calm = calm;
        awards.length = 0;
        return new Adventure(world, stage, fx, id => awards.push(id));
      };
      window.awards = awards;
      window.tick = (game, count, deltas) => {
        for (let index = 0; index < count; index++) game.update(deltas[index % deltas.length] / 1000);
      };
    });
    await run(page);
  });
}

test("all hiding places are reachable on rotation, including the exposed head and the guide hand", () => exercise(async page => {
  for (const [width, height] of screens) {
    await page.setViewportSize({ width, height });
    const misses = await page.evaluate(() => {
      const missed = [];
      for (const world of [0,1,2,3,4,5]) {
        const game = round(world);
        game.resize(innerWidth, innerHeight);
        for (const [index, button] of game.buttons.entries()) {
          const box = button.getBoundingClientRect();
          const left = box.left + box.width / 2;
          const top = box.top + box.height / 2;
          const hit = down => document.elementFromPoint(left, down)?.closest("button") === button;
          if (!hit(top) || Math.min(box.width,box.height) < 60 || box.left < -1 || box.right > innerWidth + 1) {
            missed.push([world, index, "center"]);
          }
          if (world > 2) continue;
          game.answer = index;
          game.since = 14;
          game.update(.016);
          const head = top - game.slots[index].size * 1.11;
          if (!hit(head) || document.querySelector("#guide").hidden) missed.push([world, index, "head"]);
          button.classList.remove("peek","lit");
          document.querySelector("#guide").hidden = true;
        }
      }
      return missed;
    });
    assert.deepEqual(misses, [], `${width} × ${height} ${JSON.stringify(misses)}`);
  }
}));

test("every answer, wrong choice order and retry leaves exactly one winner and changes both choices", () => exercise(async page => {
  const failures = await page.evaluate(steps => {
    const failures = [];
    const action = document.getElementById("action");
    const guide = document.getElementById("guide");
    for (const world of [0,1,2]) for (const [sample, deltas] of steps.entries()) {
      const game = round(world, sample % 2 === 0);
      const buttons = game.buttons;
      const hero = game.hero;
      const answer = game.answer = sample % buttons.length;
      if (new Set(buttons.map(button => button.dataset.type)).size !== world + 4) failures.push("duplicate");
      const wrong = buttons.map((button, index) => index).filter(index => index !== answer);
      for (const value of deltas) {
        if (!wrong.length) break;
        const [index] = wrong.splice(value % wrong.length, 1);
        game.input(index);
        game.input(index);
        tick(game, 4, [114]);
        if (!buttons[index].disabled || awards.length) failures.push("miss");
      }
      if (wrong.length === 0 && (guide.hidden || !buttons[answer].classList.contains("lit"))) failures.push("assist");
      game.input(answer);
      game.input(answer);
      if (!guide.hidden || game.phase !== "found" || awards.length !== 1) failures.push("award");
      game.input(undefined, true);
      if (game.phase !== "found") failures.push("double tap");
      tick(game, 30, [125]);
      if (action.hidden || document.getElementById("reward").hidden) failures.push("prize");
      game.input(undefined,true);
      if (game.hero === hero || game.answer === answer || game.phase !== "search") failures.push("retry");
    }
    return failures.slice(0,3);
  }, steps);
  assert.deepEqual(failures, []);
}));

test("a found dinosaur responds from head to feet on tall screens and after rotating", () => exercise(async page => {
  for (const [width,height] of [...screens,[320,900],[412,915]]) {
    await page.setViewportSize({width,height});
    const reachable = await page.evaluate(() => {
      const game = round(2);
      game.input(game.answer);
      game.resize(innerWidth, innerHeight);
      let body;
      game.stage.draw = (kind,type,left,foot,size) => {
        if (kind === "dino") body = {left,foot,size};
      };
      tick(game,10,[120]);
      return [.1,.62,1.25,1.58].every(fraction =>
        document.elementFromPoint(body.left,body.foot - fraction * body.size)?.closest("button") === game.buttons[game.answer]);
    });
    assert.ok(reachable, `${width} × ${height}`);
  }
}));

test("dance and dizzy always stop, show a first reward before retry and ignore rapid double taps", () => exercise(async page => {
  const failures = await page.evaluate(steps => {
    const failures = new Set();
    const reward = document.getElementById("reward");
    const action = document.getElementById("action");
    for (const world of [3,4]) for (const [sample, deltas] of steps.entries()) {
      const game = round(world, sample % 2 === 0);
      game.input(sample % 3);
      game.input();
      if (game.speed > 1 || game.phase === "fall") failures.add("double tap");
      let shown = null;
      for (let index = 0; game.phase !== "ready" && game.elapsed < 11; index++) {
        game.update(deltas[index % deltas.length] / 1000);
        if (sample % 3 && game.phase !== "ready") game.input();
        if (!reward.hidden) shown ??= game.elapsed;
        if (game.speed > 3) failures.add("speed");
      }
      if (game.phase !== "ready" || action.hidden || awards.length !== 1) failures.add("stop");
      if (shown === null || game.elapsed - shown < .65) failures.add(`early retry in ${world}`);
    }
    return [...failures];
  }, steps);
  assert.deepEqual(failures, []);
}));

test("parade relights all five notes even if the child keeps leading the dinosaurs", () => exercise(async page => {
  const failures = await page.evaluate(steps => {
    for (const deltas of steps) {
      const game = round(5);
      const remaining = [0,1,2,3,4];
      while (remaining.length) {
        const [index] = remaining.splice(deltas[remaining.length % deltas.length] % remaining.length,1);
        game.input(index);
        game.input(index);
      }
      if (game.buttons.some(button => !button.disabled)) return "missed note";
      for (let index = 0; game.elapsed < 2.4; index++) {
        game.lead(index % 2 ? -80 : 900, index * 72);
        game.update(deltas[index % deltas.length] / 1000);
        if (game.leaders.some(actor => actor.across < 0 || actor.across > 1 || actor.down < 0 || actor.down > 1)) return "out of bounds";
      }
      if (awards.length || game.buttons.some(button => button.disabled)) return "stuck notes";
    }
  }, steps);
  assert.equal(failures, undefined);
}));
