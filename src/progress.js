export const games = [
  { id: "hideDeep1", name: "水母捉迷藏", sea: "moon", props: [2, 0, 5, 3] },
  { id: "hideDeep2", name: "电鳗捉迷藏", sea: "wreck", props: [4, 1, 2, 0, 3] },
  { id: "hideShallow", name: "小鱼捉迷藏", sea: "lagoon", props: [0, 4, 5, 2, 3, 1] },
  { id: "spinRing", name: "手拉手转圈", sea: "palace", track: "ring" },
  { id: "spinDizzy", name: "转到晕乎乎", sea: "moon", track: "dizzy" }
];
export const parade = { id: "parade", name: "星星巡游", sea: "palace" };
export const albumKey = "dinoParadiseProgress";
export const audioKey = "dinoAudio";

export function readRecord(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {}
  return null;
}

export function saveChanges(key, changes) {
  const record = readRecord(key);
  if (!record) return;
  try { localStorage.setItem(key, JSON.stringify({ ...record, ...changes })); } catch {}
}

class Progress {
  constructor() {
    this.earned = new Set();
    this.sync();
  }

  sync() {
    const record = readRecord(albumKey);
    const missing = {};
    for (const { id } of games) {
      if (record?.[id] === true) this.earned.add(id);
      else {
        try {
          if (localStorage.getItem(`${albumKey}.${id}`) === "true") this.earned.add(id);
        } catch {}
        if (this.earned.has(id)) missing[id] = true;
      }
    }
    if (record && Object.keys(missing).length) saveChanges(albumKey, missing);
  }

  hasUnlocked(id) {
    return this.earned.has(id);
  }

  unlock(id) {
    if (!games.some(game => game.id === id)) return false;
    this.sync();
    if (this.earned.has(id)) return false;
    this.earned.add(id);
    try { localStorage.setItem(`${albumKey}.${id}`, "true"); } catch {}
    saveChanges(albumKey, { [id]: true });
    return true;
  }
}

export const progress = new Progress();
