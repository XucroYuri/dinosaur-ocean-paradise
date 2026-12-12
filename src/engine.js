import { asset } from "./assets.js";
import { tau } from "./math.js";

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.resize(canvas.width, canvas.height);
    this.ready = this.connect();
  }

  async connect() {
    const { canvas } = this;
    try {
      const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, stencil: false });
      if (gl) {
        canvas.addEventListener("webglcontextlost", () => { this.ready = this.fallback(); }, { once: true });
        const debug = gl.getExtension("WEBGL_debug_renderer_info");
        this.limited = !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
        const { Renderer } = await import("./renderer.js");
        if (canvas !== this.canvas) return;
        this.renderer = new Renderer(gl, this.limited);
        this.resize(this.width, this.height);
        return;
      }
    } catch {}
    return this.fallback();
  }

  async fallback() {
    if (this.flat) return;
    this.reef?.remove();
    this.reef = null;
    const replacement = this.canvas.cloneNode(false);
    this.canvas.replaceWith(replacement);
    this.canvas = replacement;
    this.renderer = null;
    this.flat = replacement.getContext("2d");
    this.sheet = new Image();
    this.sheet.src = asset("figures.webp");
    this.resize(this.width, this.height);
    await this.sheet.decode().catch(() => {});
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.snapshot = null;
    const density = Math.min(devicePixelRatio, this.limited ? 1 : 2, Math.sqrt(3000000 / (width * height)));
    this.canvas.width = width * density;
    this.canvas.height = height * density;
    this.flat?.setTransform(density, 0, 0, density, 0, 0);
  }

  begin(time, world) {
    this.renderer?.begin(time, world, this.width, this.height);
    this.batch = this.renderer?.limited && world < 3 ? { world, fixed: [], live: [] } : null;
    if (!this.batch && this.reef) this.reef.hidden = true;
    if (this.flat) {
      this.flat.clearRect(0, 0, this.width, this.height);
      this.sprites = [];
    }
  }

  draw(kind, type, left, top, size, options = {}) {
    if (size < 1) return;
    if (this.batch) {
      const list = options.still ? this.batch.fixed : this.batch.live;
      list.push([kind, type, left, top, size, options]);
      if (options.peek) this.batch.front = true;
      return;
    }
    if (this.renderer) return this.renderer.draw(kind, type, left, top, size, options);
    if (!this.sheet?.naturalWidth) return;
    const { yaw = 0, roll = 0, power = 0, flip = false, layer = top } = options;
    const index = kind === "dino" ? type * 8 + (Math.round(8 * yaw / tau) % 8 + 8) % 8 :
      kind === "spot" ? 24 + type : kind === "buddy" ? 30 + type : 33;
    const origin = kind === "spot" ? .62 : kind === "dino" ? .84 : 0;
    const scale = size * 2.4 * (kind === "spot" ? 1 - power * .5 : 1);
    this.sprites.push({ index, left, top, scale, origin, roll, flip, layer });
  }

  end() {
    if (this.batch) {
      const { world, fixed, live, front } = this.batch;
      if (fixed.length) {
        const key = JSON.stringify([world, fixed]);
        if (key !== this.snapshot) {
          const reef = this.reef ??= this.canvas.cloneNode(false);
          reef.id = "reef";
          reef.width = this.canvas.width;
          reef.height = this.canvas.height;
          for (const part of fixed) this.renderer.draw(...part);
          reef.getContext("2d").drawImage(this.canvas, 0, 0);
          this.renderer.clear();
          this.snapshot = key;
        }
        if (front && this.canvas.nextSibling !== this.reef) this.canvas.after(this.reef);
        if (!front && this.canvas.previousSibling !== this.reef) this.canvas.before(this.reef);
      }
      if (this.reef) this.reef.hidden = !fixed.length;
      for (const part of live) this.renderer.draw(...part);
    }
    if (!this.flat) return;
    const dimension = this.sheet.width / 6;
    this.sprites.sort((first, second) => first.layer - second.layer);
    for (const { index, left, top, scale, origin, roll, flip } of this.sprites) {
      this.flat.save();
      this.flat.translate(left, top);
      this.flat.rotate(-roll);
      if (flip) this.flat.scale(-1, 1);
      this.flat.drawImage(this.sheet, index % 6 * dimension, Math.floor(index / 6) * dimension, dimension, dimension,
        -scale / 2, -scale / 2 - origin * scale / 2.4, scale, scale);
      this.flat.restore();
    }
  }
}
