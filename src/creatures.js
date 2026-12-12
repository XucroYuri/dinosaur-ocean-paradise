import { group, ball, bake, cord, surface, taper, tau, star } from "./sculpt.js";

function face(parent, across, up, depth, facing = 0) {
  const head = group(parent, across, up, depth);
  head.rotation.y = facing;
  for (const side of [-1, 1]) {
    ball(head, 0x2a153e, side * .147, 0, 0, .066, .083, .053);
    ball(head, 0xffffff, side * .147 - .016, .03, .047, .021, .021, .009, 2, 12);
    ball(head, 0xff797d, side * .215, -.085, -.02, .054, .025, .021);
  }
  cord(head, 0x7d2846, [[-.049,-.076,.048],[0,-.105,.054],[.049,-.076,.048]], .014);
  bake(head);
}

function jelly(root) {
  const bell = group(root, 0, .14, 0);
  surface(bell, 0xff70d3, 72, 24, (angle, ratio) => {
    const radius = .484 * Math.sin(Math.PI * ratio * .587);
    const edge = .046 * Math.cos(9 * angle) * ratio ** 4;
    return [radius * Math.cos(angle), .459 * Math.cos(Math.PI * ratio * .62) + edge, radius * Math.sin(angle)];
  }, .62);
  ball(bell, 0xd432c6, 0, -.119, 0, .453, .097, .451);
  for (let index = 0; index < 9; index++) {
    const angle = index * tau / 9;
    ball(bell, 0xff99df, Math.cos(angle) * .389, -.123, Math.sin(angle) * .389, .105, .084, .115);
    ball(bell, 0xffbdeb, Math.cos(angle) * .316, .336, Math.sin(angle) * .316, .044);
  }
  face(bell, 0, .109, .449);
  const arms = group(root);
  for (let index = 0; index < 7; index++) {
    const angle = index * tau / 7;
    const length = .51 + .068 * (index % 3);
    const path = Array.from({ length: 6 }, (_, point) => [
      Math.cos(angle) * .306 + .062 * Math.sin(point * 1.3 + index), -.018 - point * length / 5,
      Math.sin(angle) * .224 + .061 * Math.cos(point * 1.84), .052 - point * .007
    ]);
    taper(arms, index % 2 ? 0xff94da : 0xf169ff, path, .46, 10);
    ball(arms, 0xffdbeb, ...path[5].slice(0,3), .032);
  }
  bake(arms);
  bake(bell);
  return time => {
    bell.scale.y = 1 + .125 * Math.cos(time * 3.4);
    arms.rotation.z = .22 * Math.sin(time * 3);
    arms.scale.y = 1 - .16 * Math.cos(time * 3.4);
  };
}

function fish(root, eel) {
  const base = eel ? 0xffc527 : 0xff7924;
  const stripe = eel ? 0x1987bf : 0xfff8dc;
  const head = group(root, eel ? .5 : .209, 0, 0);
  ball(head, base, 0, 0, 0, .375, .329, .302);
  ball(head, 0xffe5aa, .045, -.163, 0, .293, .165, .252);
  face(head, .189, .036, .176, .78);
  const fins = [];
  for (const side of [-1,1]) {
    const fin = ball(group(head), eel ? stripe : 0xff541f, -.144, -.061, side * .28, .157, .078, .054);
    fins.push(fin);
    fin.rotation.z = .36;
  }
  const tail = group(root, -.301, 0, 0);
  if (!eel) {
    ball(head, 0xff541f, -.221, .237, 0, .271, .153, .075);
    ball(head, base, -.247, 0, 0, .329, .286, .245);
    ball(head, stripe, -.176, 0, 0, .102, .323, .294);
    ball(head, stripe, -.443, 0, 0, .074, .228, .189);
    for (const side of [-1,1]) {
      ball(tail, 0xff6720, -.165, side * .074, 0, .194, .118, .064).rotation.z = -side * .43;
    }
    bake(tail);
  } else {
    for (let index = 0; index < 15; index++) {
      const part = group(tail, .584 - index * .104, 0, 0);
      const radius = .238 - index * .012;
      ball(part, index % 3 === 1 ? stripe : base, 0, 0, 0, .174, radius, radius);
      ball(part, stripe, 0, radius, 0, .087, .085, .032);
      bake(part);
    }
    const zap = group(head, .007, .399, 0);
    cord(zap, 0xfffca0, [[0,0,0],[.09,.13,0],[-.015,.13,0],[.084,.263,0]], .025, 2);
  }
  bake(head);
  return time => {
    fins.forEach(fin => { fin.rotation.y = .5 * Math.sin(time * 7); });
    if (eel) {
      tail.children.forEach((part, index) => {
        part.position.y = (.031 + index * .01) * Math.sin(index * .61 - time * 4.3);
      });
    } else tail.rotation.y = Math.sin(time * 9) * .68;
  };
}

export function makeBuddy(type, { detail } = {}) {
  const root = group(null, 0, 0, 0, detail);
  const animate = type === 0 ? jelly(root) : fish(root, type === 1);
  return { root, animate };
}

export function makeHalo() {
  const root = group();
  for (let index = 0; index < 5; index++) {
    const angle = index * tau / 5;
    star(root, Math.cos(angle) * .59, 0, Math.sin(angle) * .59, .128).rotation.z = angle;
  }
  const points = Array.from({ length: 18 }, (_, index) => [Math.cos(index * tau / 17) * .59, 0, Math.sin(index * tau / 17) * .59]);
  cord(root, 0xfff0a7, points, .012, 2);
  return { root, animate: time => {
    root.children.slice(0,5).forEach((mesh,index) => {
      mesh.rotation.y = -time;
      mesh.rotation.z = index + time * 1.76;
    });
  } };
}
