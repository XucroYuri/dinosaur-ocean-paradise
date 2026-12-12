import { group, ball, bake, loop, surface, taper, cushion, tau } from "./sculpt.js";

const cream = 0xffe2a1;
const colors = [0x32ceac, 0xff912c, 0xac7bed];
const accents = [0x077fa9, 0xe64b27, 0x7849cf];
const sides = [-1, 1];

function makeEyes(head, type) {
  return sides.map(side => {
    const eye = group(head, side * .252, .079, .306);
    eye.rotation.y = side * .51;
    ball(eye, 0x482039, 0, .016, 0, .17, .19, .088);
    ball(eye, 0xfff9e6, 0, 0, .016, .163, .189, .094);
    ball(eye, 0x401b25, -side * .037, 0, .074, .128, .148, .057);
    ball(eye, type === 2 ? 0x77399b : 0xbc671a, -side * .037, -.012, .08, .117, .132, .062);
    ball(eye, 0x190e25, -side * .037, .01, .103, .097, .109, .053, .68);
    ball(eye, 0xffffff, -.052-side*.027, .07, .146, .035, .037, .012, 2, 16);
    ball(eye, 0xffffff, .033-side*.024, -.035, .15, .014, .014, .009, 2, 12);
    const brow = ball(head, accents[type], side * .243, .312, .262, .099, .027, .046);
    brow.rotation.z = -side * .24;
    bake(eye);
    return eye;
  });
}

function smile(head, type) {
  const beak = type === 2;
  const snout = beak ? 0xffc42c : colors[type];
  const width = beak ? .31 : .41;
  const length = beak ? .405 : .318;
  surface(head,snout,60,32,(angle,ratio) => {
    const ring = Math.sin(ratio * Math.PI);
    const across = ring * Math.cos(angle);
    const up = -Math.cos(ratio * Math.PI);
    return [across * width * (1 + up*.173), -.202 + .229 * up + across * across * .085,
      .284 + length * ring * Math.sin(angle) + .07 * up];
  },beak ? -2 : -1);
  sides.forEach(side => {
    const hole = ball(head, beak ? 0xb75417 : 0x653735, side * .096, -.08, beak ? .645 : .587, .02, .027, .016, .1, 16);
    hole.rotation.set(-.5,side*.32,side*.28);
    const cheek = ball(head, 0xff9384, side * .381, -.102, .258, .067, .033, .022, .14, 16);
    cheek.rotation.y = side * .781;
  });
}

function goggles(head) {
  const strap = loop(head, 0x533347, 0, .258, 0, .463, .042);
  strap.rotation.x = Math.PI / 2;
  strap.scale.y = .82;
  ball(head, 0xffac1f, 0, .404, .29, .095, .046, .035, .86);
  sides.forEach(side => {
    const lens = group(head, side * .206, .392, .237);
    lens.rotation.set(-.652, side * .42, -side * .13);
    ball(lens, 0x09436b, 0, 0, -.019, .231, .17, .073);
    ball(lens, 0x30b5de, 0, 0, .024, .2, .146, .06, .85);
    loop(lens, 0xffb622, 0, 0, .047, .188, .039, .9).scale.y = .75;
    ball(lens, 0xd0fdff, -.067, .046, .076, .057, .016, .009, 2).rotation.z = .46;
    bake(lens);
    ball(head, 0xffad19, side * .48, .241, .032, .036, .066, .074, .74);
    for (let index = 0; index < 3; index++) {
      ball(head, 0x129a93, side * (.46 - index * .033), .093 - index * .062, -.16 - index * .052, .048 - .005 * index);
    }
  });
}

function frill(head) {
  const fan = group(head, 0, .115, -.305);
  surface(fan, 0xf2612d, 96, 18, (angle, ratio) => {
    const radius = (.685 + .034 * Math.sin(angle * 13)) * Math.sin(ratio * Math.PI);
    return [Math.cos(angle) * radius, Math.sin(angle) * radius * .91, Math.cos(ratio * Math.PI) * .146];
  });
  for (let index = 0; index < 13; index++) {
    const angle = tau * (index + .25) / 13;
    ball(fan, 0xffad39, Math.cos(angle) * .572, Math.sin(angle) * .528, .074, .084, .082, .04);
    ball(fan, 0xffce62, Math.cos(angle) * .696, Math.sin(angle) * .638, 0, .045);
  }
  bake(fan);
  sides.forEach(side => {
    taper(head, 0xffefbc, [[side*.245,.295,.21,.105],[side*.275,.426,.31,.075],[side*.31,.57,.354,.01]]);
    ball(head, 0xffbc35, side * .055, .315, .35, .042, .066, .025);
  });
  taper(head, 0xffefbc, [[0,-.08,.516,.086],[0,.035,.565,.06],[0,.146,.555,.006]]);
}

function limb(body, type, side) {
  const arm = group(body, side * .295, .639, 0);
  const color = colors[type];
  if (type === 2) {
    surface(arm, 0xff9fb1, 20, 32, (angle, ratio) => {
      const width = Math.sin(Math.PI * ratio) ** .52 * (.19 + .065 * Math.cos(10 * ratio));
      return [side * .81 * ratio, ratio * .35 + width * Math.cos(angle) - .112,
        .046 * Math.sin(angle) + .075 * Math.sin(6 * ratio)];
    });
    taper(arm, color, [[0,0,0,.087],[side*.24,.132,.084,.071],[side*.53,.21,.01,.048],[side*.82,.245,-.014,.003]]);
  } else {
    const fin = type === 0;
    ball(arm, color, side * .205, 0, .035, .312, fin ? .095 : .129, fin ? .165 : .135);
    if (!fin) {
      for (let index = -1; index <= 1; index++) {
        ball(arm, cream, side * .484, -.017, .038 + index * .067, .054, .039, .038, .15, 14);
      }
    } else {
      ball(arm, cream, side * .247, -.041, .033, .249, .064, .136);
    }
  }
  bake(arm);
  return arm;
}

export function makeDino(type, { detail } = {}) {
  const root = group(null, 0, 0, 0, detail);
  const body = group(root);
  const head = group(body, 0, type === 0 ? 1.12 : 1.04, .074);
  const color = colors[type];
  const accent = accents[type];
  ball(body, color, 0, .51, -.04, .376, .437, .368);
  ball(body, cream, 0, .493, .111, .319, .389, .25);
  if (type === 0) {
    ball(body, color, 0, .801, .011, .258, .37, .242);
    ball(body, cream, 0, .776, .127, .211, .327, .17);
  }
  const tail = group(body, 0, .393, -.235);
  taper(tail, color, [[0,.053,0,.261],[.04,-.024,-.33,.199],[.14,.012,-.598,.116],[.24,.189,-.79,.058],[.249,.291,-.85,.004]]);
  if (type !== 2) {
    for (let index = 0; index < 5; index++) {
      const fin = ball(tail, accent, .054 * index, [.194,.15,.118,.151,.21][index], -.24 - index * .133, .064, .132, .087);
      fin.rotation.x = -.5;
      fin.scale.multiplyScalar(1 - index * .111);
    }
  }
  bake(tail);
  const arms = [], legs = [];
  for (const side of sides) {
    arms.push(limb(body, type, side));
    const foot = group(body, side * .216, .288, -.024);
    legs.push(foot);
    ball(foot, color, 0, -.081, 0, .153, .207, .162);
    ball(foot, color, 0, -.161, .085, .179, .126, .23);
    for (let index = -1; index <= 1; index++) {
      ball(foot, cream, index * .086, -.188, .279 - Math.abs(index) * .03, .048, .046, .054, .2, 14);
      ball(body, accent, side * .352, .487 + index * .074, -.156 + index * .067, .04);
    }
    bake(foot);
  }
  cushion(head, color, 0, .032, 0, .509, .454, .425, .884);
  head.scale.setScalar(1.085);
  const eyes = makeEyes(head, type);
  smile(head, type);
  if (type === 0) goggles(head);
  if (type === 1) frill(head);
  if (type === 2) taper(head, color, [[0,.269,-.117,.199],[0,.392,-.31,.152],[0,.547,-.545,.094],[0,.62,-.798,.008]]);
  bake(head);
  bake(body);
  const animate = (time, power = 0, tilt = 0, link = 0) => {
    const phase = time * (type === 2 ? 4.6 : 3) + type * 2;
    const blink = (time + type * 1.33) % 3.51;
    eyes.forEach(eye => { eye.scale.y = .065 + .935 * Math.min(1, Math.abs(blink - .113) / .098); });
    head.rotation.set(.02 * Math.sin(phase) - power * .12 - .07, Math.sin(phase * .37) * .12, .081 * Math.cos(phase * .69) + tilt);
    tail.rotation.y = Math.cos(phase) * .5;
    body.scale.y = 1 + .017 * Math.sin(phase);
    sides.forEach((side, index) => {
      legs[index].rotation.x = .141 + side * .265 * Math.sin(phase);
      const arm = arms[index];
      const reach = link * Math.sqrt(3) / 4 - .295;
      arm.rotation.z = link ? 0 : side * ((type === 2 ? -.025 : -.41) + .36 * Math.cos(phase) + power * (type === 2 ? .29 : .83));
      arm.rotation.y = link ? -side * Math.atan2(.75*link,reach) : -side * .27;
      arm.scale.x = link ? Math.hypot(reach,.75*link) / (type === 2 ? .805 : .524) : 1;
      arm.scale.y = link && type === 2 ? .3 : 1;
    });
  };
  return { root, animate };
}
