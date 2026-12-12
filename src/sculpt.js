import * as THREE from "../vendor/geometry.js";
import { tau, mix } from "./math.js";
export { tau };

export const vertexShader = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 paint;
    uniform mat4 model;
    uniform mat3 normalMatrix;
    uniform vec3 projection;
    out vec3 facing;
    out vec3 local;
    out vec4 pigment;
    void main(){
      local = position;
      pigment = paint;
      facing = normalMatrix * normal;
      vec3 world = (model * vec4(position, 1.0)).xyz;
      gl_Position = vec4(world * projection - vec3(1., 1., 0.), 1.);
    }`;

export const fragmentShader = `#version 300 es
    precision highp float;
    uniform float clock;
    uniform vec3 tint;
    in vec3 facing;
    in vec3 local;
    in vec4 pigment;
    out vec4 result;
    void main(){
      vec3 surface = normalize(facing) * (gl_FrontFacing ? 1.0 : -1.0);
      vec3 key = normalize(vec3(-.42,.82,.46));
      vec3 halfway = normalize(key + vec3(0.,0.,1.));
      float lit = .5 + .5 * dot(surface,key);
      float gloss = pigment.w;
      float rim = pow(1.0 - max(0.0, surface.z), 2.3);
      float spec = max(dot(halfway,surface),0.);
      float edge = max(0., dot(surface, normalize(vec3(.6,.88,-.53))));
      vec3 base = pigment.rgb;
      if (gloss < 0.0) {
        float beak = step(gloss, -1.5);
        float side = abs(local.x) / mix(.265,.209,beak);
        float cheek = side * side;
        float lip = -.173 + .049 * cheek;
        float chin = -.347 + .223 * cheek;
        float inside = smoothstep(-.005,.005,min(lip-local.y, local.y-chin));
        float tongue = 1.0-smoothstep(.92,1.08,length((local.xy+vec2(.009,.358))*vec2(6.4,13.)));
        vec3 smile = mix(vec3(.23,.045,.13),vec3(.61,.105,.18),smoothstep(.166,.35,-local.y));
        smile = mix(smile, vec3(1.,.36,.43),tongue);
        vec3 jaw = mix(vec3(1.,.91,.68),vec3(1.,.61,.09),beak);
        base = mix(jaw,base,smoothstep(-.015,.012,local.y-lip+.024+.052*smoothstep(.9,1.55,side)));
        base = mix(base,smile,inside);
        surface = normalize(surface+vec3(0.,.13*smoothstep(-.184,-.12,local.y),0.));
        gloss = .19;
      }
      vec3 color = base * mix(vec3(.48,.42,.61), vec3(1.20,1.16,1.09),smoothstep(.08,1.0,lit));
      color += vec3(.04,.125,.19) * max(-surface.y,0.) * (.35+base);
      color += vec3(.4,.82,1.) * rim * (.26 + .54*edge);
      color += vec3(1.,.95,.74) * pow(edge,4.) * .69;
      color += (pow(spec,22.)*.15 + pow(spec,95.)*gloss) * (.38+base*.65);
      float flow = sin(9.*local.x+3.*sin(9.*local.z+clock*.65))+sin(14.*local.y+clock+sin(6.*local.x));
      color += vec3(.9,1.,1.) * smoothstep(.8,.995,cos(flow*1.8)) * max(surface.y,0.) * (.025+.065*base);
      result = vec4(mix(color, base, step(1.5,gloss)) * tint, 1.);
    }`;

export function group(parent, across = 0, up = 0, depth = 0, detail = 1) {
  const node = new THREE.Group();
  node.detail = parent?.detail ?? detail;
  node.position.set(across, up, depth);
  parent?.add(node);
  return node;
}

export function paint(parent, geometry, color, gloss = .24) {
  const shade = new THREE.Color(color).convertLinearToSRGB();
  const colors = new Float32Array(geometry.attributes.position.count * 4);
  for (let index = 0; index < colors.length; index += 4) {
    colors[index] = shade.r;
    colors[index + 1] = shade.g;
    colors[index + 2] = shade.b;
    colors[index + 3] = gloss;
  }
  geometry.setAttribute("paint", new THREE.BufferAttribute(colors, 4));
  geometry.deleteAttribute("uv");
  const mesh = group(parent);
  mesh.geometry = geometry;
  return mesh;
}

export function bake(parent) {
  const parts = parent.children.filter(child => child.geometry);
  if (parts.length < 2) return;
  const geometries = parts.map(part => {
    part.updateMatrix();
    part.removeFromParent();
    return part.geometry.applyMatrix4(part.matrix);
  });
  group(parent).geometry = THREE.mergeGeometries(geometries);
}

export function ball(parent, color, across, up, depth, width, height = width, length = width, gloss = .2, detail = 24) {
  detail = Math.max(7, Math.round(detail * parent.detail));
  const mesh = paint(parent, new THREE.SphereGeometry(1, detail, detail * .67 | 0), color, gloss);
  mesh.scale.set(width, height, length);
  mesh.position.set(across, up, depth);
  return mesh;
}

export function loop(parent, color, across, up, depth, radius, tube, gloss = .4) {
  const mesh = paint(parent, new THREE.TorusGeometry(radius, tube, Math.max(5, Math.round(10*parent.detail)), Math.round(44*parent.detail)), color, gloss);
  mesh.position.set(across, up, depth);
  return mesh;
}

export function cord(parent, color, points, radius, gloss = .25) {
  const path = new THREE.CatmullRomCurve3(points.map(coords => new THREE.Vector3(...coords)));
  return paint(parent, new THREE.TubeGeometry(path, Math.round(16*parent.detail), radius, parent.detail < .6 ? 5 : 8), color, gloss);
}

export function surface(parent, color, sides, rows, shape, gloss = .2) {
  sides = Math.max(7, Math.round(sides * parent.detail));
  rows = Math.max(5, Math.round(rows * parent.detail));
  const positions = [];
  const triangles = [];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column < sides; column++) {
      positions.push(...shape(tau * column / sides, row / rows));
      if (row === rows) continue;
      const start = row * sides + column;
      const next = row * sides + (column + 1) % sides;
      triangles.push(start, start + sides, next, next, start + sides, next + sides);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return paint(parent, geometry, color, gloss);
}

export function taper(parent, color, path, gloss = .2, sides = 18) {
  const curve = new THREE.CatmullRomCurve3(path.map(point => new THREE.Vector3(...point)), false, "catmullrom");
  const steps = path.length * 4;
  const frames = curve.computeFrenetFrames(steps);
  const centers = curve.getSpacedPoints(steps);
  return surface(parent, color, sides, steps, (angle, ratio) => {
    const step = Math.round(ratio * steps);
    const part = ratio * (path.length - 1);
    const index = Math.min(path.length - 2, Math.floor(part));
    const radius = mix(path[index][3], path[index + 1][3], part - index);
    return centers[step].clone()
      .addScaledVector(frames.normals[step], radius * Math.cos(angle))
      .addScaledVector(frames.binormals[step], radius * Math.sin(angle)).toArray();
  }, gloss);
}

export function cushion(parent, color, across, up, depth, width, height, length, curve = .4, gloss = .24) {
  const power = value => Math.sign(value) * Math.abs(value) ** curve;
  const shape = surface(parent, color, 44, 24, (angle, ratio) => {
    const latitude = (ratio - .5) * Math.PI;
    return [width * power(Math.cos(angle) * Math.cos(latitude)), height * power(Math.sin(latitude)),
      length * power(Math.sin(angle) * Math.cos(latitude))];
  }, gloss);
  shape.position.set(across, up, depth);
  return shape;
}

export function star(parent, across, up, depth, size, color = 0xffbf14) {
  const mesh = surface(parent, color, 60, 14, (angle, ratio) => {
    const radius = size * (.79 + .2 * Math.sin(angle * 5)) * Math.sin(ratio * Math.PI);
    return [radius * Math.cos(angle), radius * Math.sin(angle), size * .32 * Math.cos(ratio * Math.PI)];
  }, .55);
  mesh.position.set(across, up, depth);
  return mesh;
}
