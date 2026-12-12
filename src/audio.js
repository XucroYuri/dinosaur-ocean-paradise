import { asset } from "./assets.js";
import { audioKey, readRecord, saveChanges } from "./progress.js";

const scores = {
  palace: [84, 0, [7, 12, 16, 19, null, 16, 14, 9, 7, null, 9, 12, 14, 7, null, null]],
  moon: [67, 2, [16, null, 11, 14, 9, null, 7, null, 9, 11, null, 7, 4, null, 2, null]],
  wreck: [86, -3, [9, 12, null, 16, 14, 12, 9, null, 7, 9, 12, null, 14, 9, null, 7]],
  lagoon: [94, 5, [4, 7, 12, null, 9, 7, null, 4, 2, 7, 9, 12, null, 7, null, null]],
  ring: [108, 2, [7, 9, 12, 16, 14, 12, 9, 4, 7, 12, 16, 19, 16, 14, 12, 7]],
  dizzy: [102, 0, [12, 16, 19, 21, 19, 14, 11, 7, 9, 12, 16, 14, 12, 9, 7, null]]
};

const chords = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];
const pitch = note => 261.6256 * 2 ** (note / 12);

class Soundtrack {
  constructor() {
    this.sync();
    this.clips = new Map();
    this.track("palace");
  }

  sync() {
    const saved = readRecord(audioKey);
    const prefs = this.prefs = { musicOn: true, sfxOn: true, voiceOn: true, volume: .65, muted: false, calm: matchMedia("(prefers-reduced-motion: reduce)").matches };
    for (const key in prefs) {
      if (typeof saved?.[key] === typeof prefs[key]) prefs[key] = saved[key];
    }
    prefs.volume = Math.min(1, Math.max(0, prefs.volume));
    this.mix();
  }

  start() {
    if (!this.ctx) {
      if (!window.AudioContext || this.unavailable) return;
      try {
        this.ctx = new AudioContext();
      } catch {
        this.unavailable = true;
        return;
      }
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      for (const key of ["music", "sfx", "speech"]) {
        this[key] = this.ctx.createGain();
        this[key].connect(this.master);
      }
      this.mix();
    }
    if (this.ctx.state === "suspended" && !document.hidden) this.ctx.resume().catch(() => {});
  }

  set(key, value, extra = {}) {
    const changes = { [key]: value, ...extra };
    Object.assign(this.prefs, changes);
    saveChanges(audioKey, changes);
    this.mix();
  }

  mix() {
    if ((this.prefs.muted || !this.prefs.voiceOn || !this.prefs.volume) && this.request) return this.quiet();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.prefs.muted ? 0 : this.prefs.volume, now, .02);
    this.music.gain.setTargetAtTime(this.prefs.musicOn ? (this.speaker ? .28 : .78) : 0, now, .15);
    this.sfx.gain.setTargetAtTime(this.prefs.sfxOn ? 1 : 0, now, .02);
  }

  quiet() {
    this.request = null;
    this.speaker?.stop();
    this.speaker = null;
    this.mix();
  }

  async say(key) {
    this.quiet();
    if (!this.ctx || !this.prefs.voiceOn || this.prefs.muted || !this.prefs.volume || !key) return;
    const request = this.request = Symbol();
    if (!this.clips.has(key)) {
      this.clips.set(key, fetch(asset(`voice/${key}.mp3`))
        .then(response => response.arrayBuffer())
        .then(data => this.ctx.decodeAudioData(data)));
    }
    try {
      const buffer = await this.clips.get(key);
      if (request !== this.request) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.speech);
      this.speaker = source;
      source.onended = () => {
        if (this.speaker !== source) return;
        this.speaker = null;
        this.mix();
      };
      this.mix();
      source.start();
    } catch { this.clips.delete(key); }
  }

  tone(bus, begin, end, length, volume, delay = 0, type = "sine", attack = .012) {
    const { ctx } = this;
    if (!ctx || this.prefs.muted || !this.prefs.volume || (bus === this.sfx && !this.prefs.sfxOn)) return;
    const start = ctx.currentTime + delay;
    const wave = ctx.createOscillator();
    const envelope = ctx.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(begin, start);
    wave.frequency.exponentialRampToValueAtTime(end, start + length * .75);
    envelope.gain.setValueAtTime(.0001, start);
    envelope.gain.linearRampToValueAtTime(volume, start + attack);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + length);
    wave.connect(envelope).connect(bus);
    wave.start(start);
    wave.stop(start + length + .03);
  }

  track(name) {
    this.score = scores[name];
    this.beat = 0;
    this.tempo = 1;
    this.next = 0;
  }

  update() {
    if (!this.ctx || !this.prefs.musicOn || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    if (now + .12 < this.next) return;
    const [bpm, key, motif] = this.score;
    const gap = 30 / bpm / this.tempo;
    const delay = Math.max(0, this.next - now);
    const index = this.beat % 16;
    const note = motif[index];
    if (index % 4 === 0) {
      const chord = chords[index / 4];
      for (const step of chord) {
        const base = pitch(step + key - 12);
        this.tone(this.music, base, base * 1.003, gap * 8, .055, delay, "sine", gap * .65);
      }
      const bass = pitch(chord[0] + key - 24);
      this.tone(this.music, bass, bass, gap * 4, .095, delay, "triangle", .05);
    }
    if (note !== null) {
      const lead = pitch(note + key + (this.beat % 32 >= 16 && index % 3 === 0 ? 3 : 0));
      this.tone(this.music, lead, lead, 1.65, .082, delay, "sine", .035);
      this.tone(this.music, lead * 2.002, lead * 2, .43, .028, delay);
      this.tone(this.music, lead, lead, 1.2, .017, delay + gap * 1.5);
    }
    this.next = now + delay + gap;
    this.beat++;
  }

  bubbles(count = 2) {
    for (let number = 0; number < count; number++) {
      const base = 340 + Math.random() * 310;
      this.tone(this.sfx, base, base * 2.25, .14, .17, number * .067);
    }
  }

  chime(major = false) {
    const notes = major ? [0, 4, 7, 12, 16, 19, 24] : [7, 12, 16];
    notes.forEach((note, index) => {
      this.tone(this.sfx, pitch(note), pitch(note), .86, .15, index * .085);
      this.tone(this.sfx, pitch(note + 12), pitch(note + 12), .33, .035, index * .085);
    });
  }

  call(index) {
    const [low, high] = [[218, 455], [144, 270], [410, 780]][index];
    for (const factor of [1, 1.015, 2]) {
      this.tone(this.sfx, low * factor, high * factor, .38, .095 / factor, 0, "triangle", .08);
      this.tone(this.sfx, high * factor, low * factor * .76, .53, .104 / factor, .205, "sine", .08);
    }
  }

  wobble() {
    this.tone(this.sfx, 560, 116, .62, .17, 0, "triangle");
    this.tone(this.sfx, 135, 450, .42, .18, .46);
  }
}

export const audio = new Soundtrack();
