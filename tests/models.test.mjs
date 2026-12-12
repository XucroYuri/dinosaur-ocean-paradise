import test from "node:test";
import assert from "node:assert/strict";
import { Box3, Vector3 } from "three";
import fc from "fast-check";
import { makeDino } from "../src/dinosaurs.js";
import { makeBuddy } from "../src/creatures.js";
import { makeSpot } from "../src/reef.js";

const dinos = [1,.68].flatMap(detail => [0,1,2].map(type => makeDino(type,{ detail })));
const geometry = node => node.children.find(part => part.geometry).geometry;
const options = { seed: 20261212, numRuns: 72 };
const times = fc.integer({ min: 0, max: 360000 }).map(tick => tick / 60);

test("animated models keep visible, finite bounds after arbitrary scale changes", () => {
  const sets = [dinos, [0, 1, 2].map(type => makeBuddy(type)), [0, 1, 2, 3, 4, 5].map(type => makeSpot(type))];
  for (const actors of sets) for (const { root, animate } of actors) {
    fc.assert(fc.property(times, fc.integer({ min: 12, max: 650 }), (time, size) => {
      root.scale.setScalar(size);
      root.rotation.y = time;
      animate(time);
      root.updateMatrixWorld(true);
      const box = new Box3();
      root.traverse(part => {
        if (!part.geometry) return;
        part.geometry.computeBoundingBox();
        box.union(part.geometry.boundingBox.clone().applyMatrix4(part.matrixWorld));
      });
      const extent = box.getSize(new Vector3()).divideScalar(size);
      assert.ok(extent.x >= .45 && extent.x < 4 && extent.y > .5 && extent.y < 2.6, extent.toArray().join(","));
    }), { ...options, numRuns: 10 });
  }
});

test("every dorsal fin touches the tail skin throughout the tail sweep", () => {
  for (const { root, animate } of dinos.filter((_,index) => index % 3 !== 2)) {
    const tail = root.children[0].children.find(node => node.position.z < -.2);
    const { position, paint } = geometry(tail).attributes;
    const skin = [], fins = [];
    for (let index = 0; index < position.count; index++) {
      const vertex = new Vector3().fromBufferAttribute(position, index);
      if (paint.getX(index) === paint.getX(0)) skin.push(vertex);
      else fins.push(vertex);
    }
    assert.ok(fins.length > 0 && fins.length % 5 === 0);
    const length = fins.length / 5;
    const groups = Array.from({ length: 5 }, (_, index) => fins.slice(index * length, (index + 1) * length));
    for (const fin of groups) {
      assert.ok(fin.some(vertex => skin.some(point => point.distanceTo(vertex) < .025)), "detached fin");
    }
    fc.assert(fc.property(times, time => {
      animate(time);
      tail.updateMatrix();
      assert.ok(Math.abs(tail.matrix.determinant() - 1) < 1e-6);
    }), options);
  }
});

test("both articulated hands reach the neighboring midpoint without excessive stretch", () => {
  const radius = 1.17;
  for (const { root, animate } of dinos) {
    const arms = root.children[0].children.filter(node => Math.abs(node.position.x) === .295);
    assert.equal(arms.length, 2);
    fc.assert(fc.property(times, time => {
      animate(time, .24, 0, radius);
      for (const arm of arms) {
        const side = Math.sign(arm.position.x);
        const midpoint = new Vector3(side * Math.sqrt(3) * radius / 4, .639, .75 * radius);
        arm.updateMatrix();
        assert.ok(arm.scale.x <= 1.8);
        const positions = geometry(arm).attributes.position;
        let closest = Infinity;
        for (let index = 0; index < positions.count; index++) {
          const point = new Vector3().fromBufferAttribute(positions, index).applyMatrix4(arm.matrix);
          closest = Math.min(closest, point.distanceTo(midpoint));
        }
        assert.ok(closest < .09, String(closest));
      }
    }), options);
  }
});
