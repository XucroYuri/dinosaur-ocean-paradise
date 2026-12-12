import { Matrix3 } from "../vendor/geometry.js";
import { makeDino } from "./dinosaurs.js";
import { makeSpot } from "./reef.js";
import { makeBuddy, makeHalo } from "./creatures.js";
import { vertexShader, fragmentShader } from "./sculpt.js";

const builders = { dino: makeDino, spot: makeSpot, buddy: makeBuddy, halo: makeHalo };

function program(gl) {
  const pipeline = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(pipeline, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(pipeline);
  if (!gl.getProgramParameter(pipeline, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pipeline));
  gl.useProgram(pipeline);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const keys = ["model", "normalMatrix", "projection", "clock", "tint"];
  return Object.fromEntries(keys.map(key => [key, gl.getUniformLocation(pipeline, key)]));
}

function upload(gl, geometry) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const { position, normal, paint } = geometry.attributes;
  [position, normal, paint].forEach(({ array, itemSize }, slot) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, itemSize, gl.FLOAT, false, 0, 0);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.index.array, gl.STATIC_DRAW);
  const type = geometry.index.array instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  return { vao, type, count: geometry.index.count };
}

export class Renderer {
  constructor(gl, limited) {
    this.gl = gl;
    this.uniform = program(gl);
    this.limited = limited;
    this.actors = new Map();
    this.normal = new Matrix3();
  }

  clear() {
    const { gl } = this;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  begin(time, world, width, height) {
    const { gl, uniform } = this;
    this.time = time;
    this.height = height;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    this.clear();
    gl.uniform3f(uniform.projection, 2 / width, 2 / height, -1 / Math.max(30000, height * 11));
    gl.uniform1f(uniform.clock, time);
    if (world === 0 || world === 4) gl.uniform3f(uniform.tint, .98, .92, 1.1);
    else if (world === 1) gl.uniform3f(uniform.tint, .94, 1.02, .97);
    else gl.uniform3f(uniform.tint, 1, 1, 1);
    for (const actor of this.actors.values()) actor.instance = 0;
  }

  draw(kind, type, left, top, size, { yaw = 0, pitch = .1, roll = 0, layer = top, power, tilt, link, flip }) {
    const { gl, uniform } = this;
    const key = kind + type;
    let actor = this.actors.get(key);
    if (!actor) {
      const detail = this.limited ? (kind === "dino" ? .68 : .4) : 1;
      actor = builders[kind](type, { detail });
      actor.instance = 0;
      this.actors.set(key, actor);
      actor.root.traverse(part => {
        if (!part.geometry) return;
        part.batch = upload(gl, part.geometry);
        part.geometry = null;
      });
    }
    const { root } = actor;
    root.position.set(left, this.height - top, layer * 3);
    root.scale.set(flip ? -size : size, size, size);
    root.rotation.set(pitch, yaw, roll, "ZXY");
    actor.animate(this.time + actor.instance++ * 1.61, power, tilt, link);
    root.updateMatrixWorld(true);
    gl.frontFace(flip ? gl.CW : gl.CCW);
    root.traverse(part => {
      if (!part.batch) return;
      const { vao, count, type } = part.batch;
      gl.bindVertexArray(vao);
      gl.uniformMatrix4fv(uniform.model, false, part.matrixWorld.elements);
      gl.uniformMatrix3fv(uniform.normalMatrix, false, this.normal.getNormalMatrix(part.matrixWorld).elements);
      gl.drawElements(gl.TRIANGLES, count, type, 0);
    });
  }
}
