import { ball, group, bake, cord, cushion, loop, star, surface, taper, tau } from "./sculpt.js";

const golden = 0xffb627;
const ivory = 0xfff0be;
const coral = 0xff5b5a;
const sides = [-1, 1];

function grass(parent, across, depth, height, color = 0x21b590) {
  for (let index = -1; index <= 1; index++) {
    const leaf = surface(parent, color, 10, 14, (angle, ratio) => {
      const tapering = Math.sin(ratio * Math.PI);
      return [index * ratio * .155 + .048 * Math.sin(ratio * 7) + tapering * Math.cos(angle) * .084,
        ratio * height * (1 - Math.abs(index) * .24), tapering * .033 * Math.sin(angle) + .087 * index];
    });
    leaf.position.set(across, .036, depth);
  }
}

function reefBase(parent, type) {
  ball(parent, 0x477495, 0, .094, 0, .763, .151, .477);
  for (let index = 0; index < 13; index++) {
    const angle = index * tau / 13;
    const radius = .111 + .063 * Math.sin(index * 17) ** 2;
    const color = [0x7293ab, 0x436489, 0x67abb7, 0x749bd3][index % 4];
    ball(parent, color, .664 * Math.cos(angle), .102, .39 * Math.sin(angle), radius, radius * .82, radius, .2, 12);
  }
  grass(parent, .594, -.16, .76);
  grass(parent, -.59, .033, .54, 0x83d954);
  star(parent, type % 2 ? -.55 : .52, .214, .42, .18, type === 1 ? coral : golden).rotation.z = .35;
  for (let index = 0; index < 3; index++) {
    ball(parent, ivory, (index - 1) * .088 + .147, .22, .427, .047, .046, .046, .72, 12);
  }
}

function shell(parent) {
  ball(parent, 0xf6659b, 0, .316, -.023, .681, .248, .502);
  ball(parent, 0xae3375, 0, .455, 0, .621, .084, .489);
  const lid = group(parent, 0, .43, -.415);
  for (let index = -5; index <= 5; index++) {
    const angle = index * .269;
    const edge = Math.cos(angle);
    const rib = ball(lid, index % 2 ? 0xff6993 : 0xff89ab, .417 * Math.sin(angle), .403 * edge, .39, .154, .443, .33, .52);
    rib.rotation.z = -angle;
    const stripe = ball(lid, 0xffbdac, .552 * Math.sin(angle), .544 * edge, .694, .022, .153, .023);
    stripe.rotation.z = -angle;
    ball(parent, 0xffbc9f, .63 * Math.sin(angle), .451, -.03 + .468 * edge, .107, .065, .075);
  }
  ball(parent, 0xfff5d9, 0, .473, .468, .144, .144, .144, 1);
  bake(lid);
  return open => { lid.rotation.x = -open * 1.68; };
}

function treasure(parent) {
  const wood = 0xbb5123;
  cushion(parent, 0x773225, 0, .466, 0, .624, .31, .408, .18);
  for (let index = 0; index < 3; index++) {
    cushion(parent, wood, 0, .302 + index * .158, 0, .639, .074, .426, .15);
  }
  cushion(parent, golden, 0, .715, 0, .682, .047, .462, .19, .7);
  const lid = group(parent, 0, .752, -.426);
  cushion(lid, wood, 0, .105, .426, .643, .276, .431, .55);
  cushion(lid, 0x8c3722, 0, .024, .426, .669, .041, .44, .12);
  for (const side of sides) {
    cushion(parent, golden, side * .473, .46, 0, .076, .289, .459, .23, .72);
    cushion(lid, golden, side * .473, .096, .426, .076, .308, .461, .52, .74);
    for (const up of [.328, .589]) {
      ball(parent, ivory, side * .476, up, .455, .035);
    }
  }
  cushion(parent, 0xffc72c, 0, .648, .447, .172, .191, .061, .33, .62);
  ball(parent, 0x542234, 0, .691, .509, .065, .065, .01);
  cushion(parent, 0x542234, 0, .611, .506, .033, .057, .01);
  bake(lid);
  return open => { lid.rotation.x = -open * 1.87; };
}

function sponges(parent) {
  const colony = group(parent, 0, .15, 0);
  const tubes = [[0,-.14,1.07,.244,.05],[-.35,0,.816,.193,.267],[.34,-.012,.75,.194,-.28],[-.143,.21,.59,.185,.18],[.224,.236,.445,.152,-.105]];
  for (const [across, depth, height, radius, tilt] of tubes) {
    const sponge = group(colony, across, 0, depth);
    sponge.rotation.set(.22, 0, tilt);
    surface(sponge, 0xa24adc, 32, 18, (angle, ratio) => {
      const width = radius * (1 + .14 * Math.cos(ratio * 5));
      return [Math.cos(angle) * width, ratio * height, Math.sin(angle) * width];
    });
    ball(sponge, 0x481175, 0, height, 0, radius, .02, radius);
    loop(sponge, 0xf18aff, 0, height, 0, radius, .05).rotation.x = Math.PI / 2;
    for (let index = 0; index < 7; index++) {
      const angle = index * 3.77;
      ball(sponge, 0xef90f8, Math.cos(angle)*radius*.92, height * (.36 + index * .09), Math.sin(angle)*radius*.91, .043, .039, .038, .2, 10);
    }
    bake(sponge);
  }
  return open => { colony.scale.y = 1 - open * .84; };
}

function egg(parent) {
  const nest = group(parent, 0, .196, 0);
  const blue = 0x31d7cf;
  surface(nest, 0xfff3c5, 48, 32, (angle, ratio) => {
    const width = Math.sin(Math.PI * ratio) * (.579 - .189 * ratio);
    return [width * Math.cos(angle), .57 * (1 - Math.cos(Math.PI * ratio)), width * Math.sin(angle)];
  });
  for (let index = 0; index < 21; index++) {
    const angle = 2.4 * index;
    const ratio = .22 + index * .032;
    const width = Math.sin(Math.PI * ratio) * (.579 - .189 * ratio) - .039;
    ball(nest, blue, width * Math.cos(angle), .57 * (1 - Math.cos(Math.PI * ratio)), width * Math.sin(angle), .079 + .043 * Math.cos(index) ** 2);
  }
  for (let index = 0; index < 9; index++) {
    const angle = tau * index / 9;
    const leaf = ball(parent, index % 2 ? 0x0b9c94 : 0x36cc8d, .403 * Math.cos(angle), .28, .339 * Math.sin(angle), .233, .102, .134);
    leaf.rotation.set(0, -angle, .49);
  }
  bake(nest);
  return open => { nest.rotation.z = open * 1.62; nest.position.x = open * .54; };
}

function cave(parent) {
  const arch = group(parent, 0, .089, 0);
  ball(arch, 0x194776, 0, .336, -.077, .644, .586, .356);
  for (let index = 0; index < 7; index++) {
    const angle = Math.PI * index / 6;
    const rock = cushion(arch, index % 2 ? 0x458bb1 : 0x5e80ac, .529 * Math.cos(angle), .16 + .574 * Math.sin(angle), .076, .233, .238, .303, .64);
    rock.rotation.z = angle;
  }
  for (const side of sides) {
    const offset = side * .389;
    const branch = [[offset*.6,.747,-.182],[offset,.91,0],[offset*1.15,1.16,0]];
    cord(arch, coral, branch, .068);
    ball(arch, coral, ...branch[2], .068);
    for (const sign of sides) {
      const tip = [offset + .168 * sign, 1.09 + sign * .08, .07];
      cord(arch, coral, [branch[1], [tip[0],.962,.034], tip], .046);
      ball(arch, coral, ...tip, .046);
    }
  }
  bake(arch);
  return open => { arch.scale.y = 1 - open * .81; };
}

function anemone(parent) {
  const crown = group(parent, 0, .174, 0);
  for (let index = 0; index < 24; index++) {
    const angle = index * 2.4;
    const size = Math.sqrt(index / 24);
    const across = size * Math.cos(angle), depth = size * Math.sin(angle);
    const height = 1.05 - size * .45 + .105 * Math.cos(index * 4);
    const tip = [across * .66, height, depth * .47];
    const color = index % 2 ? 0xff643a : 0xff8d18;
    taper(crown, color, [[across*.3,0,depth*.26,.116],[across*.44-.056,height*.6,depth*.36,.091],[...tip,.084]], .34, 10);
    ball(crown, 0xffbd36, ...tip, .101, .12, .101, .45, 14);
  }
  bake(crown);
  return open => { crown.scale.y = 1 - .84 * open; };
}

export function makeSpot(type, { detail } = {}) {
  const root = group(null, 0, 0, 0, detail);
  reefBase(root, type);
  const change = [shell, treasure, sponges, egg, cave, anemone][type](root);
  bake(root);
  return { root, animate: (time, open = 0) => change(open) };
}
