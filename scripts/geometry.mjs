import { build } from "esbuild";

await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { Group, Matrix3, Vector3, Color, BufferAttribute, SphereGeometry, TorusGeometry,
        CatmullRomCurve3, TubeGeometry, BufferGeometry, Float32BufferAttribute } from "three";
      export { mergeGeometries } from "./node_modules/three/examples/jsm/utils/BufferGeometryUtils.js";
    `
  },
  bundle: true,
  format: "esm",
  alias: { three: "three/src/Three.js" },
  outfile: "vendor/geometry.js"
});
