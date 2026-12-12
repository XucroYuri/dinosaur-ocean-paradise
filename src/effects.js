import { clamp, tau } from "./math.js";

const confetti = ["#ffe76a","#ff5180","#50f6ff","#97ff82","#c5a3ff","#fffbe6"];
const random = (min, max) => min + Math.random() * (max - min);

function makePearl() {
  const image = document.createElement("canvas");
  image.width = image.height = 128;
  const pen = image.getContext("2d");
  const sphere = pen.createRadialGradient(60,54,15,64,64,60);
  sphere.addColorStop(0,"#b6faff0a");
  sphere.addColorStop(.66,"#4de1ff26");
  sphere.addColorStop(.86,"#5ae7ff65");
  sphere.addColorStop(.98,"#fff7ffcd");
  sphere.addColorStop(1,"#a1ecff00");
  pen.fillStyle = sphere;
  pen.fillRect(0,0,128,128);
  pen.lineCap = "round";
  for (const [start,end,radius,color,width] of [[3.78,4.43,49,"#ffffff",11],[.77,1.84,53,"#ffc9f6",6],[.33,.86,51,"#fff",4],[5.82,6,51,"#ffffff",8]]) {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.beginPath();
    pen.arc(64,64,radius,start,end);
    pen.stroke();
  }
  return image;
}

function sparkle(pen, left, top, radius, color) {
  pen.beginPath();
  pen.moveTo(left, top - radius);
  pen.quadraticCurveTo(left,top,left + radius * .75,top);
  pen.quadraticCurveTo(left,top,left,top + radius);
  pen.quadraticCurveTo(left,top,left - radius * .75,top);
  pen.quadraticCurveTo(left,top,left,top - radius);
  pen.fillStyle = color;
  pen.fill();
}

export class Effects {
  constructor(floor, foreground) {
    this.floor = floor.getContext("2d");
    this.pen = foreground.getContext("2d");
    this.pearl = makePearl();
    this.lights = new Map();
    this.particles = [];
    this.dust = Array.from({length: 102}, () => ({
      across: Math.random(), up: Math.random(), rate: random(.018,.061), size: random(.21,1), wind: random(-1,1)
    }));
  }

  resize(width, height) {
    this.idle = false;
    const density = Math.min(devicePixelRatio, 1.6, Math.sqrt(3000000 / (width * height)));
    for (const pen of [this.floor,this.pen]) {
      pen.canvas.width = width * density;
      pen.canvas.height = height * density;
      pen.setTransform(density,0,0,density,0,0);
    }
    this.width = width;
    this.height = height;
    this.unit = Math.min(width,height);
  }

  light(left, top, width, height, color) {
    let light = this.lights.get(color);
    if (!light) {
      light = document.createElement("canvas");
      light.width = light.height = 192;
      const pen = light.getContext("2d");
      const gradient = pen.createRadialGradient(96,96,8.64,96,96,96);
      gradient.addColorStop(0,color);
      gradient.addColorStop(1,"transparent");
      pen.fillStyle = gradient;
      pen.fillRect(0,0,192,192);
      this.lights.set(color,light);
    }
    this.floor.drawImage(light,left-width,top-height,width*2,height*2);
  }

  shadow(left, top, size) {
    this.light(left, top, size, size * .26, "#14235699");
    this.light(left, top, size * .73, size * .156, "#17224681");
  }

  danceFloor(left, top, radius, time) {
    const pen = this.floor;
    pen.save();
    pen.translate(left,top);
    pen.scale(radius,radius*.351);
    const glass = pen.createRadialGradient(0,0,.04,0,0,1);
    glass.addColorStop(0,"#8bfff7e0");
    glass.addColorStop(.53,"#21cdf7eb");
    glass.addColorStop(.88,"#0476d9ed");
    glass.addColorStop(1,"#45e7fe");
    for (const [depth,color] of [[.205,"#1639a1"],[.157,"#ffa232"],[.12,"#073bae"],[0,glass]]) {
      pen.fillStyle = color;
      pen.beginPath();
      pen.arc(0,depth,1,0,tau);
      pen.fill();
    }
    for (const radius of [1,.912,.71,.432]) {
      pen.strokeStyle = radius === 1 ? "#ffe388" : "#e7fffd99";
      pen.lineWidth = radius === 1 ? .019 : .009;
      pen.beginPath();
      pen.arc(0,0,radius,0,tau);
      pen.stroke();
    }
    for (let index=0;index<28;index++) {
      const angle = index*tau/28 + time*.125;
      const glow = Math.cos(angle*7+time*2.25);
      const across = Math.cos(angle), depth = Math.sin(angle);
      pen.fillStyle = glow > .24 ? "#ffffba" : "#affdff";
      pen.beginPath();
      pen.arc(across*.952,depth*.952,.019+.006*glow,0,tau);
      pen.fill();
      if (index % 2 === 0) sparkle(pen,across*.813,depth*.813,.053,"#d3ffff");
    }
    pen.restore();
  }

  swirl(left, top, size, time, hue) {
    const pen = this.floor;
    pen.save();
    pen.translate(left,top);
    pen.scale(1,.38);
    pen.shadowColor = hue;
    pen.shadowBlur = 14;
    pen.lineCap = "round";
    pen.lineWidth = size * .027;
    for (let band = 0; band < 6; band++) {
      const start = time * (band % 2 ? -1 : 1) + band * 1.24;
      pen.strokeStyle = band % 2 ? hue : "#fff7ac";
      pen.beginPath();
      pen.arc(0,0,size * (.81 + .055 * band), start, start + 1.27);
      pen.stroke();
      sparkle(pen, Math.cos(start) * size, Math.sin(start) * size, .094 * size, "white");
    }
    pen.restore();
  }

  burst(left, top, amount = 8, party = false) {
    const distance = this.unit * (this.calm ? .16 : .56);
    const total = this.calm ? Math.min(8,amount) : amount;
    for (let index = 0; index < total; index++) {
      const direction = random(-1.36,1.36);
      const speed = random(.55,1.65) * distance;
      this.particles.push({
        left, top, age: 0, life: random(.83,1.69),
        dx: Math.sin(direction) * speed * (party ? 1.32 : .26),
        dy: -Math.cos(direction) * speed * (party ? 1.52 : .52),
        gravity: party ? distance * 2.6 : -distance * .19,
        party, size: random(.011, .042) * this.unit, spin: random(3,10),
        color: confetti[index % confetti.length]
      });
    }
    if (this.particles.length > 200) this.particles.splice(0, this.particles.length - 200);
  }

  frame(time, delta, screen, calm) {
    const {pen, width, height, unit} = this;
    this.calm = calm;
    const still = calm && screen !== "game" && !this.particles.length;
    if (still && this.idle === screen) return;
    this.idle = still ? screen : null;
    pen.clearRect(0,0,width,height);
    if (screen === "game" || this.playing) this.floor.clearRect(0,0,width,height);
    this.playing = screen === "game";
    const drift = calm ? 0 : time;
    for (let index = 0; index < this.dust.length; index++) {
      const mote = this.dust[index];
      const left = width * mote.across + Math.sin(drift * .62 + index) * unit * .037 * mote.wind;
      const top = height * (1.1 - (mote.up * 1.2 + drift * mote.rate) % 1.2);
      const size = mote.size * unit;
      const shimmer = Math.sin(index * 12 + drift * 2.2);
      if (index < (screen === "game" ? 15 : 26)) {
        const diameter = Math.max(size * .063, 5);
        pen.globalAlpha = screen === "game" ? .32 : .51 + .22 * shimmer;
        pen.drawImage(this.pearl,left,top,diameter,diameter);
      } else if (index < 38) {
        sparkle(pen,left,top,size * .011 * (1 + shimmer), "#ffffebd0");
      } else {
        pen.fillStyle = "#f0ffff";
        pen.globalAlpha = .38 + .31 * shimmer;
        pen.beginPath();
        pen.arc(left,top,Math.max(.7,size * .0025),0,tau);
        pen.fill();
      }
      pen.globalAlpha = 1;
    }
    this.particles = this.particles.filter(particle => {
      particle.age += delta;
      const {age,life,size,spin,party,color} = particle;
      if (age > life) return false;
      const left = particle.left + particle.dx * age + Math.sin(spin * age) * size;
      const top = particle.top + particle.dy * age + .5 * particle.gravity * age * age;
      pen.globalAlpha = clamp((life - age) * 3);
      if (!party) {
        pen.drawImage(this.pearl,left-size/2,top-size/2,size,size);
      } else if (spin > 7) {
        sparkle(pen,left,top,size * .78,color);
      } else {
        pen.save();
        pen.translate(left,top);
        pen.rotate(spin * age);
        pen.fillStyle = color;
        pen.fillRect(-size * .29,-size * .22,size * .6,size * .39 * Math.cos(12 * age));
        pen.restore();
      }
      pen.globalAlpha = 1;
      return true;
    });
  }
}
