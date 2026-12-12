import { audio } from "./audio.js";
import { clamp, ease, mix, tau } from "./math.js";
import { games, parade } from "./progress.js";
const spots = ["粉贝壳", "宝箱", "紫海绵", "恐龙蛋", "珊瑚洞", "海葵"];
const friends = ["宝龙", "三角龙", "翼龙"];
const randomIndex = length => Math.floor(Math.random() * length);
const chooseNext = (count, previous) => previous === undefined ? randomIndex(count) : (previous + 1 + randomIndex(count - 1)) % count;
export const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
export const sticker = number => `<i class="sticker s${number}" aria-hidden="true"></i>`;

const targets = document.querySelector("#targets");
const action = document.querySelector("#action");
const guide = document.querySelector("#guide");
const hint = document.querySelector("#hint");
const reward = document.querySelector("#reward");

function point(left, top) {
  if (!guide.hidden && guide.style.left === `${left}px` && guide.style.top === `${top}px`) return;
  guide.hidden = false;
  guide.style.left = `${left}px`;
  guide.style.top = `${top}px`;
}

function setAction(symbol, text) {
  action.hidden = !text;
  if (text) {
    action.innerHTML = icon(symbol) + text;
    action.dataset.icon = symbol;
  }
}

function locate(button, left, top, width, height) {
  Object.assign(button.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
}

function positions(count, portrait) {
  if (count === 4) return [[.276,.438],[.724,.438],[.294,.757],[.706,.757]];
  if (count === 5) return portrait ?
    [[.25,.344],[.75,.344],[.5,.567],[.248,.797],[.752,.797]] :
    [[.204,.439],[.5,.423],[.796,.439],[.324,.757],[.676,.757]];
  return portrait ?
    [[.25,.346],[.75,.346],[.25,.57],[.75,.57],[.25,.795],[.75,.795]] :
    [[.205,.43],[.5,.415],[.795,.43],[.184,.748],[.5,.777],[.816,.748]];
}

export class Adventure {
  constructor(world, stage, effects, unlock) {
    this.world = world;
    this.config = games[world] ?? parade;
    this.stage = stage;
    this.fx = effects;
    this.unlock = unlock;
    this.elapsed = 0;
    this.angle = 0;
    this.lastPress = -1;
    this.openings = [];
    this.round();
  }

  prompt(text, voice, portrait = this.hero, speak = true) {
    this.voice = voice;
    hint.innerHTML = (portrait === null ? "" : sticker(portrait)) + text + icon("volume");
    hint.setAttribute("aria-label", `${text}，再听一次`);
    if (speak) audio.say(voice);
  }

  round() {
    this.since = 0;
    this.misses = 0;
    this.awarded = false;
    this.prize = null;
    this.pointed = false;
    this.callTime = -5;
    this.speed = 0;
    this.angle = 0;
    guide.hidden = reward.hidden = true;
    targets.replaceChildren();
    setAction();
    const { props } = this.config;
    if (this.config === parade) {
      this.phase = "parade";
      this.leaders = Array.from({length:3}, (_,index) => ({across:.32+index*.18, down:.71}));
      this.leadTo = { across:.32, down:.71 };
      this.buttons = Array.from({length:5}, (_,index) => {
        const bubble = this.target(`星星 ${index+1}`,index);
        bubble.className = "note";
        bubble.innerHTML = icon("star");
        return bubble;
      });
      this.prompt("点亮星星","follow",null);
    } else if (props) {
      this.phase = "search";
      this.hero = chooseNext(3, this.hero);
      this.answer = chooseNext(props.length, this.answer);
      this.clueAt = 2.3;
      this.openings = props.map(() => null);
      const shuffled = [...props];
      this.buttons = props.map(() => {
        const type = shuffled.splice(randomIndex(shuffled.length),1)[0];
        return this.target(spots[type],type);
      });
      this.prompt(`找找${friends[this.hero]}`, this.elapsed ? "again" : "find");
    } else {
      this.phase = "ready";
      this.hero = this.hero === undefined ? 1 : (this.hero + 1) % 3;
      this.buttons = friends.map((name,index) => this.target(name,index));
      this.prompt(this.world === 3 ? "手拉手转圈" : "选一只恐龙", this.world === 3 ? "dance" : "twirl", null);
      setAction("spin","转起来");
    }
    this.resize(this.stage.width, this.stage.height);
  }

  target(name, type) {
    const button = document.createElement("button");
    button.className = "target";
    button.setAttribute("aria-label", name);
    button.dataset.index = targets.childElementCount;
    button.dataset.type = type;
    targets.append(button);
    return button;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    const portrait = width / height <= 2/3;
    const small = Math.min(width,height);
    this.heroSize = Math.min(width * .362, height * .273);
    this.lineSize = portrait ? Math.min(width*.246,height*.123) : Math.min(width * .178, height * .227);
    if (this.config === parade) {
      this.notes = this.buttons.map((button,index) => {
        const left = width * (portrait ? [.21,.72,.45,.8,.17][index] : .126 + index * .187);
        const top = height * (portrait ? [.31,.283,.466,.625,.66][index] : [.45,.323,.474,.317,.456][index]);
        button.style.left = `${left}px`;
        button.style.top = `${top}px`;
        return { left, top };
      });
    } else if (this.config.props) {
      const count = this.buttons.length;
      const layout = positions(count, portrait);
      const bounds = hint.getBoundingClientRect();
      const safeTop = bounds.top + bounds.height / 2 + Math.max(32,bounds.height / 2) + 4;
      this.slots = layout.map(([across,down],index) => {
        const front = down > .55;
        const desired = portrait ?
          Math.min(width * (count === 4 ? .258 : .226), height * (count === 4 ? .205 : .142)) :
          Math.min(width * (count === 4 ? .195 : .148), height * .191) * (front ? 1.07 : .94);
        const size = Math.min(desired, (height - safeTop) / (portrait && count > 4 ? 5.9 : 4.25));
        const left = across * width;
        const top = Math.max(down * height, safeTop + 1.24 * size);
        locate(this.buttons[index], left, top, Math.max(64, size * 1.74), Math.max(64, size * 1.49));
        return { left, top, size, type: Number(this.buttons[index].dataset.type) };
      });
    } else {
      this.line = this.buttons.map((button,index) => {
        const left = width / 2 + (index-1) * (portrait ? width*.235 : Math.min(width * .305,height * .59));
        const top = portrait ? height * (index === 1 ? .644 : .409) :
          height * .503 + (index === 1 ? small * .047 : -small * .016);
        locate(button, left, top, Math.max(64,this.lineSize * 1.61), Math.max(64,this.lineSize * 2.12));
        return {left, top};
      });
    }
    if (this.phase === "found") this.placeHeroButton();
  }

  placeHeroButton() {
    const middle = this.height * .695 - this.heroSize * .84;
    locate(this.buttons[this.answer],this.width/2,middle,this.heroSize*2.16,this.heroSize*1.97);
  }

  call() {
    if (this.elapsed - this.callTime < .65) return;
    this.callTime = this.elapsed;
    audio.call(this.hero);
    this.fx.burst(this.width / 2,this.height * .43,8);
  }

  award() {
    if (this.awarded) return;
    this.awarded = true;
    const total = this.unlock(this.config.id);
    audio.chime(true);
    this.fx.burst(this.width * .5,this.height * .53,72,true);
    navigator.vibrate?.(32);
    if (!total) return;
    this.prize = { due: this.elapsed + (this.phase === "fall" ? 2.32 : 1.95), shown: Infinity, complete: total === games.length };
  }

  canRetry() {
    return !this.prize || this.elapsed - this.prize.shown >= .75;
  }

  input(index, isAction = false) {
    if (this.phase === "parade") {
      if (!this.buttons[index] || this.buttons[index].disabled) return;
      this.buttons[index].disabled = true;
      const {left,top} = this.notes[index];
      this.lead(left,top);
      this.fx.burst(left,top,17,true);
      const frequency = [523.25,587.33,659.25,783.99,880][index];
      audio.tone(audio.sfx,frequency,frequency,1.4,.24);
      audio.tone(audio.sfx,frequency*2,frequency*2,.72,.078);
      if (this.buttons.every(button => button.disabled)) {
        this.relight = this.elapsed + 2;
        audio.chime(true);
        this.fx.burst(this.width/2,this.height*.59,92,true);
      }
      return;
    }
    if (this.elapsed - this.lastPress < .38) return;
    if (this.phase === "found") {
      if (isAction && !action.hidden && this.canRetry()) {
        this.lastPress = this.elapsed;
        audio.bubbles();
        this.round();
      } else if (index === this.answer) this.call();
      return;
    }
    if (this.phase === "search") {
      if (index === undefined || this.openings[index] !== null) return;
      this.lastPress = this.elapsed;
      const { left, top } = this.slots[index];
      this.openings[index] = this.elapsed;
      this.fx.burst(left,top,14);
      guide.hidden = true;
      if (index !== this.answer) {
        this.misses++;
        audio.bubbles(4);
        this.buttons[index].disabled = true;
        if (this.misses === 2) audio.say("clue");
        this.clueAt = this.since + .42;
        return;
      }
      this.phase = "found";
      this.since = 0;
      this.buttons.forEach((button,slot) => {
        button.classList.remove("lit","peek");
        button.disabled = slot !== index;
        button.hidden = slot !== index;
      });
      this.buttons[index].setAttribute("aria-label", `听${friends[this.hero]}叫`);
      this.placeHeroButton();
      this.prompt("找到啦！","yes");
      this.award();
      return;
    }
    if (this.phase === "fall") return;
    this.lastPress = this.elapsed;
    guide.hidden = true;
    if (this.phase === "ready") {
      this.buttons.forEach(button => { button.hidden = true; });
      this.since = 0;
      this.awarded = false;
      this.prize = null;
      reward.hidden = true;
      this.angle = 0;
      this.hero = index ?? this.hero;
      audio.call(this.hero);
      if (this.world === 3) {
        this.phase = "dance";
        this.speed = 1;
        this.prompt("转圈圈！","faster",null);
        setAction("spin","再快点");
      } else {
        this.phase = "spinning";
        this.prompt("转起来啦！","stop");
        setAction("stop","停下来");
      }
    } else if (this.phase === "dance") {
      this.speed = Math.min(3,this.speed + .56);
      audio.chime();
      this.fx.burst(this.width * .5,this.height * .46,40,true);
    } else if (this.phase === "spinning" && this.since > .52) {
      this.phase = "fall";
      this.since = 0;
      this.stopAngle = this.angle;
      this.prompt("晕乎乎！","dizzy");
      audio.wobble();
      setAction();
    }
  }

  update(delta) {
    this.elapsed += delta;
    this.since += delta;
    const calm = audio.prefs.calm;
    const time = this.elapsed * (calm ? .24 : 1);
    this.stage.begin(time, this.world);
    this.seaLife(time);
    if (this.config === parade) this.swim(time,delta);
    else if (this.config.props) this.hide(time);
    else this.spin(time, delta, calm);
    this.stage.end();
    if (this.prize && reward.hidden && this.elapsed >= this.prize.due) {
      this.prize.shown = this.elapsed;
      reward.hidden = false;
      reward.disabled = !this.prize.complete;
      reward.setAttribute("aria-label",this.prize.complete ? "集齐啦，一起去巡游" : "新贴纸");
      reward.innerHTML = `${sticker(this.world + 3)}<span class="lettering">${this.prize.complete ? icon("play")+"去巡游" : "新贴纸"}</span>`;
      audio.say(this.prize.complete ? "all" : "sticker");
      if (this.prize.complete) {
        this.fx.burst(this.width*.22,this.height*.58,60,true);
        this.fx.burst(this.width*.78,this.height*.58,60,true);
      }
    }
  }

  lead(left,top) {
    if (this.phase !== "parade") return;
    this.leadTo = {across:Math.max(.1,Math.min(.9,left/this.width)),down:Math.max(.23,Math.min(.86,top/this.height))};
    this.since = 0;
    guide.hidden = true;
  }

  swim(time,delta) {
    const {width,height} = this;
    const next = this.buttons.findIndex(button => !button.disabled);
    if (next === -1 && this.elapsed >= this.relight) {
      this.buttons.forEach(button => { button.disabled = false; });
      this.since = 0;
    } else if (next !== -1 && this.since > 5) {
      point(this.notes[next].left,this.notes[next].top);
    }
    const size = Math.min(width*.15,height*.131);
    for (let index = 2; index >= 0; index--) {
      const swimmer = this.leaders[index];
      const target = this.leaders[index-1] || this.leadTo;
      const across = (target.across - swimmer.across) * width;
      const down = (target.down - swimmer.down) * height;
      const distance = Math.hypot(across,down);
      const step = Math.min(1 - Math.exp(-delta*4.8), clamp(1 - (index ? size*1.65 : 0) / (distance+.001)));
      swimmer.across += across * step / width;
      swimmer.down += down * step / height;
      const left = swimmer.across * width;
      const top = swimmer.down * height + size * (.82 + .14*Math.sin(time*2.5+index));
      this.stage.draw("dino",index,left,top,size,{
        yaw:Math.atan2(across,size*.48), pitch:.1 + Math.atan2(down,size*.98)*.41,
        roll:-Math.sin(time * 1.74+index)*.19, layer:height*(3-index), power:.42
      });
    }
  }

  seaLife(time) {
    const {width,height,world} = this;
    const type = world === 4 ? 0 : Math.min(world,2);
    const count = [3,1,7][type];
    const unit = Math.min(height, width);
    for (let index = 0; index < count; index++) {
      const offset = index * .739;
      const across = type === 0 ? [.13,.74,.9][index] + Math.sin(time * .36 + offset) * .08 :
        ((time * .049 + .28 - index * .069 + 1.25) % 1.31 - .155);
      const left = width * across;
      const top = (type === 2 ? .21 : .243) * height + unit * .045 * Math.sin(time * 1.27 + index * 7.91);
      const size = unit * [.098,.121,.064][type] * (1 - index * .041);
      if (type !== 2) this.fx.light(left,top,size*1.44,size*1.44,type === 1 ? "#fff183b6" : "#ff74ffba");
      this.stage.draw("buddy",type,left,top,size,{ roll:.115 * Math.sin(time*1.2+offset), layer:-400 });
      if (type === 1 && Math.cos(time*1.8) > .7) {
        this.fx.light(left-size*.5,top,size*1.67,size*.52,"#fff5a3cc");
      }
    }
  }

  hide(time) {
    const {height,width,since,answer,heroSize} = this;
    const found = this.phase === "found";
    const arrival = found ? ease((since - .12) / .87) : 0;
    const show = this.misses >= 2 || since > 7;
    const direct = this.misses >= Math.min(4, this.slots.length - 1) || since > 13;
    const home = this.slots[answer];
    const intro = this.misses === 0 && !found && !audio.prefs.calm && since < 2;
    const showHead = show ? .94 : .45;
    const peek = showHead * ease((Math.sin(time * 2.19) - .08) * 1.53);
    if (!found && since >= this.clueAt) {
      this.fx.burst(home.left,home.top - home.size * .49,show ? 9 : 4);
      this.clueAt = since + (show ? 1.86 : 3.17);
    }
    if (direct && !found) {
      if (!this.pointed) audio.say("point");
      this.pointed = true;
      point(home.left,home.top);
    }
    if (!found && !intro) {
      const peeking = direct ? .98 : peek;
      const button = this.buttons[answer];
      if (button.classList.contains("peek") !== (peeking > .22)) button.classList.toggle("peek", peeking > .22);
      if (peeking > .01) {
        this.stage.draw("dino",this.hero,home.left,home.top + home.size * (.22 - .603 * peeking),home.size * .517,
          { roll: -.135, layer:home.top - home.size, peek:true });
      }
    }
    this.slots.forEach(({left,top,size,type},index) => {
      const target = index === answer;
      const opening = this.openings[index];
      const open = opening === null ? 0 : ease((this.elapsed - opening) / .53);
      const button = this.buttons[index];
      const lit = target && show && !found;
      if (target && lit && !button.classList.contains("lit")) button.classList.add("lit");
      const hover = !found && !open && button.matches(":hover,:focus-visible");
      const bounce = lit ? .06 * Math.sin(time * 4.63) : 0;
      const scale = size * (1 + bounce + (hover ? .052 : 0)) * (1 - .37 * open) * (1 - arrival * .59);
      const base = top + size * .621;
      this.fx.shadow(left,base,scale);
      if (lit || hover) this.fx.light(left,top,scale*1.32,scale*1.2,"#ffff94");
      this.stage.draw("spot",type,left,base,scale,{
        yaw: Math.sin(index*4.4) * .24, pitch:.154, power:open, layer:top,
        still: !hover && !lit && (open === 0 || open === 1) && (!found || arrival === 1)
      });
      if (open > 0 && !target) {
        this.stage.draw("buddy",this.world,left,top + size * (.512 - open * .718 + Math.sin(time * 2.8) * .05),size * .579 * open * (1 - arrival*.54),
          { flip:left>width/2, layer:base + size, roll:Math.sin(time * 3.6) * .12 });
      }
    });
    if (intro || found) {
      const ratio = intro ? 1 - ease((since-.69)/1.3) : arrival;
      const left = mix(home.left,width*.5,ratio);
      const base = mix(home.top + home.size*.39,height*.695,ratio) - Math.sin(ratio*Math.PI)*height*.116;
      const size = ratio * heroSize * (intro ? .87 : 1);
      const calling = Math.max(0,1 - (this.elapsed - this.callTime) * 1.3);
      const jump = calling * size*.26;
      this.fx.shadow(left,base,size*.78);
      this.fx.light(left,base-size,size*1.38,size*1.38,"#fff7a7c4");
      this.stage.draw("dino",this.hero,left,base - jump + size * .046 * Math.sin(time*3),size, {
        power:.58+calling, yaw:.29 * Math.sin(time * 2.12), layer:height + size, roll: .07*Math.sin(time*3.6)
      });
      if (found && since > .96 && this.canRetry() && action.hidden) setAction("loop","再找一次");
    }
  }

  spin(time, delta, calm) {
    const {width,height,phase,since} = this;
    const middle = width / 2;
    const ready = phase === "ready";
    const dance = phase === "dance";
    if (ready && since > 5 && guide.hidden) {
      const bounds = action.getBoundingClientRect();
      point(middle + bounds.width * .29,bounds.top + bounds.height * .56);
    }
    if (dance) {
      this.angle += delta * (calm ? .75 : 1.82) * this.speed;
      audio.tempo = 1 + (this.speed - 1) * .25;
      if (since > 3.2) this.award();
    }
    if (ready || dance) {
      const formed = dance ? ease(since / .84) * (1 - ease((since-6.3)/1.1)) : 0;
      const scale = mix(this.lineSize,Math.min(width*.208,height*.211),formed);
      const radius = 1.17 * scale;
      const ground = height * .66;
      const tall = width/height <= 2/3;
      if (this.world === 3) {
        const podium = Math.min(width*.469,height*.668);
        if (tall && formed < 1) {
          for (const actor of this.line) {
            this.fx.danceFloor(actor.left,actor.top + scale*.84,scale*.91*(1-formed),time);
          }
        }
        if (!tall || formed > 0) {
          this.fx.danceFloor(middle,ground,mix(tall ? 0 : podium, radius * 1.52,formed),time);
        }
      }
      if (formed > .01) this.fx.swirl(middle,ground,radius*1.37*formed,time*1.46,"#66ffff");
      const circle = this.line.map(({left,top},index) => {
        const angle = Math.PI + (index-1)*tau/3 + this.angle;
        const yaw = Math.atan2(-Math.sin(angle),-Math.cos(angle));
        const depth = Math.cos(angle) * radius;
        return {
          index, yaw, depth, left:mix(left,middle+Math.sin(angle)*radius,formed),
          base:mix(top + scale*.846,ground+depth*.4,formed)
        };
      }).sort((first,second) => first.depth - second.depth);
      for (const {left,base,index,yaw,depth} of circle) {
        const hover = ready && this.buttons[index].matches(":hover");
        const size = scale * (hover ? 1.055 : 1);
        this.fx.shadow(left,base+size*.048,size*.77);
        this.stage.draw("dino",index,left,base - (.072 + .061 * Math.sin(time*3.6+index)*(1-formed))*size,size,{
          yaw:mix((1-index)*.32,yaw,formed), layer:height+depth*.31, pitch:.087+formed*.32,
          link:formed>.6 ? radius/scale : 0, power: hover ? .7 : .24
        });
      }
      if (dance && since >= 7.4) this.finishSpin();
      return;
    }
    const fall = phase === "fall";
    if (!fall) {
      this.angle += delta * (calm ? 2.1 : 6.68) * Math.min(1,since*2);
      if (since >= 4.3) this.input();
    }
    const near = fall ? 1 : ease(since / .46);
    const size = this.heroSize * (.84 + .16 * near);
    const left = mix(this.line[this.hero].left,middle,near);
    const base = height*.697;
    const topple = fall ? ease((since-.7)/.48) * (1-ease((since-1.72)/.66)) : 0;
    const sway = fall ? Math.sin(since*13) * .22 * (1-ease(since/1.1)) : 0;
    const roll = sway + topple * (calm ? .65 : 1.44);
    const yaw = fall ? mix(this.stopAngle,Math.ceil(this.stopAngle/tau)*tau,ease(since/.48)) : this.angle;
    this.fx.shadow(middle,base,size * .83);
    if (!fall) this.fx.swirl(middle,base,size*1.23,time*2.63,"#ff8cf8");
    const anchor = left+Math.sin(roll)*size*.76;
    const foot = base - size*(.064 + topple*.51);
    this.stage.draw("dino",this.hero,anchor,foot,size,{yaw,roll,power:fall?.36:1,tilt:sway});
    if (fall) {
      if (since < 2.42) this.stage.draw("halo",0,anchor-Math.sin(roll)*size*1.22,foot-size*(1.9 - topple*1.23),size,
        { yaw:time, pitch:.35, roll:sway, layer:height + size });
      if (since > 1.32) this.award();
      if (since > 2.24 && this.voice !== "up") this.prompt("站好啦！","up");
      if (since > 3.1 && this.canRetry()) this.finishSpin();
    }
  }

  finishSpin() {
    this.phase = "ready";
    this.since = 0;
    guide.hidden = true;
    audio.tempo = 1;
    this.hero = (this.hero + 1) % 3;
    this.buttons.forEach(button => { button.hidden = false; });
    this.prompt(this.world === 3 ? "手拉手转圈" : "选一只恐龙", this.world === 3 ? "yay" : "twirl",null,!this.prize);
    setAction("loop","再玩一次");
  }
}
