import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import fc from "fast-check";

const stamps = ["hideDeep1","hideDeep2","hideShallow","spinRing","spinDizzy"];
const album = "dinoParadiseProgress";
const settings = "dinoAudio";
const options = { seed: 12122026, numRuns: 150 };
const data = new Map();
globalThis.document = { getElementById: () => null };
globalThis.matchMedia = () => ({ matches: false });
const { progress } = await import("../src/progress.js");
const { audio } = await import("../src/audio.js");
const Progress = progress.constructor;
const Soundtrack = audio.constructor;

beforeEach(() => {
  globalThis.localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value))
  };
});

test("all 32 legacy albums and every next sticker preserve existing awards and unknown fields", () => {
  for (let mask = 0; mask < 32; mask++) {
    for (const next of stamps) {
      data.clear();
      const original = { future: { names: ["然然"] } };
      stamps.forEach((key, index) => { if (mask & (1 << index)) original[key] = true; });
      data.set(album, JSON.stringify(original));
      const current = new Progress();
      assert.equal(current.unlock(next), !original[next]);
      assert.equal(current.unlock(next), false);
      assert.deepEqual(JSON.parse(data.get(album)), { ...original, [next]: true });
      const restored = new Progress();
      for (const key of stamps) assert.equal(restored.hasUnlocked(key), key === next || !!original[key]);
    }
  }
});

test("a stale tab never removes a different sticker or re-awards it", () => {
  fc.assert(fc.property(fc.array(fc.tuple(fc.integer({ min: 0, max: 2 }), fc.constantFrom(...stamps)),
    { minLength: 2, maxLength: 30 }), steps => {
    data.clear();
    const tabs = [new Progress(), new Progress(), new Progress()];
    const seen = new Set();
    for (const [tab, id] of steps) {
      assert.equal(tabs[tab].unlock(id), !seen.has(id));
      seen.add(id);
      for (const stamp of seen) assert.equal(JSON.parse(data.get(album))[stamp], true);
    }
  }), options);
});

test("a concurrent overwrite of the aggregate cannot lose a new sticker on reload", () => {
  for (const key of stamps) {
    data.clear();
    new Progress().unlock(key);
    data.set(album, '{"legacy":true}');
    assert.equal(new Progress().hasUnlocked(key), true);
  }
});

test("all 1024 pairs of albums converge to their union in either synchronization order", () => {
  const subset = mask => Object.fromEntries(stamps.filter((_,index) => mask & (1 << index)).map(key => [key,true]));
  for (let first = 0; first < 32; first++) for (let second = 0; second < 32; second++) {
    data.clear();
    data.set(album,JSON.stringify(subset(first)));
    const before = new Progress();
    data.set(album,JSON.stringify(subset(second)));
    before.sync();
    before.sync();
    assert.deepEqual(JSON.parse(data.get(album)), subset(first | second));
  }
});

test("arbitrary non-game IDs cannot mint awards", () => {
  fc.assert(fc.property(fc.string().filter(key => !stamps.includes(key)), key => {
    data.clear();
    assert.equal(new Progress().unlock(key), false);
    assert.equal(data.size, 0);
  }), options);
});

test("a sound toggle preserves unknown JSON and a later volume from another tab", () => {
  fc.assert(fc.property(fc.jsonValue(), fc.integer({ min: 0, max: 100 }), (future, level) => {
    data.clear();
    const legacy = { musicOn: false, sfxOn: true, volume: .6, future };
    data.set(settings, JSON.stringify(legacy));
    const stale = new Soundtrack();
    assert.equal(stale.prefs.musicOn, false);
    assert.equal(stale.prefs.voiceOn, true);
    new Soundtrack().set("volume", level / 100);
    stale.set("voiceOn", false);
    assert.deepEqual(JSON.parse(data.get(settings)), { ...legacy, volume: level / 100, voiceOn: false });
  }), options);
});

test("invalid records are never overwritten and out-of-range volume is safe", () => {
  for (const raw of ["{", "null", "[]", "17", "false", "", '"old"']) {
    data.clear();
    data.set(album, raw);
    data.set(settings, raw);
    assert.ok(new Progress().unlock("spinDizzy"));
    new Soundtrack().set("muted", true);
    assert.equal(data.get(album), raw);
    assert.equal(data.get(settings), raw);
  }
  fc.assert(fc.property(fc.oneof(fc.jsonValue(), fc.double({ noNaN: true })), volume => {
    data.set(settings, JSON.stringify({ volume }));
    const value = new Soundtrack().prefs.volume;
    assert.ok(value >= 0 && value <= 1);
  }), options);
});

test("unavailable storage keeps rewards and mute within the session", () => {
  const deny = () => { throw new Error("storage blocked"); };
  for (const getItem of [deny, () => null]) {
    globalThis.localStorage = { getItem, setItem: deny };
    const current = new Progress();
    const sound = new Soundtrack();
    sound.set("muted", true);
    assert.ok(sound.prefs.muted);
    for (const id of stamps) {
      assert.ok(current.unlock(id));
      assert.ok(!current.unlock(id));
    }
  }
});
