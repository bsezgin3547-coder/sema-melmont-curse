// Three Witches. Numbers and clip ids come from the arena's "encounter" record.
// Phase "chase": two one-eyed sisters throw puppets, the blind one sews and stabs a voodoo doll.
// Phase "ritual": the blind sister takes their eyes. Phase "copy": she fights as a copy of the hero.
import { body, clamp, move, overlap, rect } from "../engine/core.js";
import { fire, hurt, tick } from "../engine/combat.js";
import { visual } from "../engine/animation.js";
import { enter } from "../engine/world.js";

export function startEncounter(s, map = "three_witches.arena", { testing = true, phase = "chase" } = {}) {
  enter(s, map);
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.p.mana = 100;
  s.encounter = new ThreeWitches(s);
  if (phase === "copy") s.encounter.skipToCopy();
  return s.encounter;
}

export class ThreeWitches {
  ai = true;
  debug = false;
  captor = null;
  phase = "chase";
  clock = 0;
  run = 0;
  scroll = 0;
  sew = 0;
  needle = null;
  flying = [];
  smoke = [];

  constructor(s) {
    this.s = s;
    this.cfg = structuredClone(s.map.encounter);
    this.floor = s.map.solid[0][1];
    const c = this.cfg;
    this.carts = c.carts.map((a, i) => {
      const t = s.data.types[a.type];
      return this.actor({
        ...body(a.x, this.floor, ...c.cartBody),
        kind: a.kind,
        art: a.art ?? a.kind,
        type: a.type,
        name: t.name,
        color: t.color,
        hp: t.hp,
        max: t.hp,
        loot: t.loot,
        home: a.x,
        offset: i,
        face: -1,
        cool: c.firstThrow + i * c.throwStagger,
        anim: "drive",
      });
    });
    this.sisters = this.carts.filter((a) => a.kind === "sister");
    this.boss = this.carts.find((a) => a.kind === "blind");
    this.boss.damageBlocked = () => this.sisters.some((a) => a.hp);
    this.zoom = s.camera.zoom;
    s.camera.zoom = c.zoom;
    s.camera.follow(s.p, s.map, 0);
  }
  actor(a) {
    const t = { role: "enemy", encounterPart: true, sight: this.s.map.width, age: 0, immune: 0, time: 0, ...a };
    this.s.actors.push(t);
    return t;
  }
  get puppets() {
    return this.s.actors.filter((a) => a.kind === "puppet" && a.encounterPart);
  }
  set(a, anim) {
    if (a.anim !== anim) Object.assign(a, { anim, time: 0 });
  }
  puff(x, y) {
    for (let i = 0; i < 7; i++)
      this.smoke.push({ x: x + ((i % 3) - 1) * 12, y: y - 10 - (i % 4) * 11, life: 0.5 + i * 0.07 });
  }
  clear() {
    for (const a of this.puppets) this.puff(a.x, a.y);
    this.s.actors = this.s.actors.filter((a) => a.kind !== "puppet");
    this.s.shots = this.s.shots.filter((a) => !a.witch);
    this.flying = [];
    this.needle = null;
    this.sew = 0;
  }
  stop() {
    this.clear();
    this.smoke = [];
    this.s.camera.zoom = this.zoom;
    this.s.actors = this.s.actors.filter((a) => !this.carts.includes(a));
    if (this.s.encounter === this) this.s.encounter = null;
  }

  // Commands used by the AI and by the F2 panel.
  throwPuppet(index) {
    const a = this.sisters[index];
    if (this.phase !== "chase" || !a?.hp || a.anim === "throw") return false;
    if (this.flying.length + this.puppets.filter((t) => t.hp).length >= this.cfg.puppet.max) return false;
    this.set(a, "throw");
    a.released = false;
    return true;
  }
  stab() {
    if (this.phase !== "chase" || this.needle) return false;
    this.sew = 1;
    this.needle = { left: this.cfg.needle.count, wait: this.cfg.needle.warn };
    return true;
  }
  slash() {
    const a = this.boss;
    if (this.phase !== "copy" || !a.hp || a.attack) return false;
    a.face = Math.sign(this.s.p.x - a.x) || a.face;
    a.attack = { kind: "slash", time: 0 };
    return true;
  }
  shoot() {
    const a = this.boss;
    if (this.phase !== "copy" || !a.hp || a.attack) return false;
    a.face = Math.sign(this.s.p.x - a.x) || a.face;
    a.attack = { kind: "shot", time: 0 };
    return true;
  }
  skipToCopy() {
    for (const a of this.sisters) {
      a.hp = 0;
      a.anim = "death";
      a.time = 99;
    }
    this.transform();
  }

  transform() {
    const a = this.boss,
      hero = this.s.data.types[this.s.data.player];
    this.phase = "copy";
    this.clear();
    this.puff(a.x, this.floor);
    Object.assign(a, body(a.x, this.floor, this.s.p.w, this.s.p.h), {
      kind: "copy",
      name: this.cfg.copy.name,
      face: -1,
      hp: this.cfg.copy.hp,
      max: this.cfg.copy.hp,
      idleClip: hero.idleClip,
      runClip: hero.runClip,
      hurtbox: hero.hurtbox,
      untargetable: 0,
      damageBlocked: undefined,
      attack: null,
      cool: this.cfg.copy.cooldown,
      runTime: 0,
      turn: 0,
    });
  }

  update(dt) {
    const s = this.s,
      p = s.p;
    if (!p.hp) return;
    this.clock += dt;
    for (const a of this.smoke) {
      a.life -= dt;
      a.y -= 18 * dt;
    }
    this.smoke = this.smoke.filter((a) => a.life > 0);
    for (const a of this.carts) a.time += dt;
    if (this.phase === "copy") return this.copy(dt);
    for (const a of this.carts) tick(a, dt);
    if (this.phase === "ritual") {
      if ((this.ritual -= dt) <= 0) this.transform();
      return;
    }
    if (this.sisters.every((a) => !a.hp)) {
      this.phase = "ritual";
      this.ritual = this.cfg.ritualSeconds;
      this.clear();
      this.boss.untargetable = 1;
      this.set(this.boss, "ritual");
      this.sisters.forEach((a) => this.set(a, "death"));
      return;
    }
    this.chase(dt);
  }
  chase(dt) {
    const s = this.s,
      p = s.p,
      c = this.cfg;
    this.scroll += c.scroll * dt;
    for (const a of this.carts) {
      if (!a.hp) {
        this.set(a, "death");
        // The wreck slides back a little and then stays.
        a.x = Math.max(a.home - c.wreckSlide, a.x - c.scroll * dt);
        continue;
      }
      a.x = a.home + Math.sin(this.clock * c.swaySpeed + a.offset * 2) * c.sway;
    }
    // The road pulls the hero back; the blind witch's cart is the front limit.
    p.x = clamp(p.x - c.drift * dt, c.margin, this.boss.x - c.behind);
    this.run += dt;
    if (p.ground && !p.clip) p.runTime = this.run;
    this.sisters.forEach((a, i) => this.weave(a, i, dt));
    this.voodoo(dt);
    for (const a of this.flying) {
      a.t += dt;
      const u = Math.min(1, a.t / c.puppet.flight);
      a.x = a.from[0] + (a.to - a.from[0]) * u;
      a.y = a.from[1] + (this.floor - a.from[1]) * u - Math.sin(Math.PI * u) * c.puppet.arc;
      if (u === 1) this.land(a.to);
    }
    this.flying = this.flying.filter((a) => a.t < c.puppet.flight);
    for (const a of this.puppets) this.puppet(a, dt);
    s.actors = s.actors.filter((a) => !a.gone);
  }
  weave(a, i, dt) {
    const c = this.cfg;
    if (!a.hp) return;
    if (a.anim === "throw") {
      if (!a.released && a.time >= c.puppet.release) {
        a.released = true;
        // Always thrown leftwards, onto the road behind the carts.
        const to = clamp(this.s.p.x + (i ? -c.puppet.spread : c.puppet.spread), c.margin, a.x - 80);
        // Starts where the drawn doll leaves the hand.
        this.flying.push({ from: [a.x - 62, a.y - 45], x: a.x - 62, y: a.y - 45, to, t: 0 });
      }
      if (a.time >= c.puppet.throwSeconds) {
        this.set(a, "drive");
        a.cool = c.throwEvery;
      }
    } else if (this.ai && (a.cool -= dt) <= 0) this.throwPuppet(i);
  }
  voodoo(dt) {
    const c = this.cfg.needle,
      a = this.boss,
      n = this.needle;
    if (!n) {
      this.set(a, "sew");
      if (this.ai && (this.sew = Math.min(1, this.sew + dt / c.sewSeconds)) === 1) this.stab();
      return;
    }
    this.set(a, "needle");
    if ((n.wait -= dt) > 0) return;
    // Dash immunity dodges a stab.
    hurt(this.s, this.s.p, c.damage, 0);
    this.s.effects.push({ x: this.s.p.x, y: this.s.p.y - this.s.p.h / 2, color: "#e0527a", life: 0.2 });
    if (--n.left) n.wait = c.every;
    else {
      this.needle = null;
      this.sew = 0;
    }
  }
  land(x) {
    const c = this.cfg.puppet;
    this.actor({
      ...body(x, this.floor, ...c.body),
      kind: "puppet",
      type: "witch.puppet",
      name: c.name,
      color: c.color,
      hp: c.hp,
      max: c.hp,
      face: -1,
      cool: c.ready,
      anim: "run",
    });
  }
  puppet(a, dt) {
    const c = this.cfg.puppet,
      p = this.s.p;
    tick(a, dt);
    a.time += dt;
    if (!a.hp) {
      this.set(a, "death");
      if (a.time >= c.deathSeconds) a.gone = true;
      return;
    }
    const dx = p.x - a.x;
    a.vx = 0;
    if (a.anim === "attack") {
      if (!a.struck && a.time >= c.windup) {
        a.struck = true;
        const hit = [a.face > 0 ? a.x : a.x - c.reach, a.y - a.h, c.reach, a.h];
        if (overlap(hit, rect(p))) hurt(this.s, p, c.damage, a.face);
      }
      if (a.time >= c.attackSeconds) {
        this.set(a, "run");
        a.cool = c.cooldown;
      }
    } else if (this.ai) {
      a.face = Math.sign(dx) || a.face;
      a.cool -= dt;
      if (Math.abs(dx) > c.reach * 0.75) a.vx = a.face * c.speed;
      else if (a.cool <= 0 && Math.abs(p.y - a.y) < a.h) {
        this.set(a, "attack");
        a.struck = false;
      }
    }
    a.vx += (a.push || 0) - this.cfg.drift * 0.5;
    move(a, this.s.map, dt, this.s.cfg.gravity);
  }
  copy(dt) {
    const s = this.s,
      p = s.p,
      a = this.boss,
      c = this.cfg.copy;
    tick(a, dt);
    if (!a.hp) {
      if (!this.dead) {
        this.dead = true;
        this.clear();
        this.puff(a.x, a.y);
        a.gone = true;
      }
      return;
    }
    const dx = p.x - a.x;
    a.vx = 0;
    if (a.attack) this.strike(a, dt);
    else if (this.ai) {
      a.face = Math.sign(dx) || a.face;
      a.cool = Math.max(0, a.cool);
      if (Math.abs(dx) > c.reach) a.vx = a.face * c.speed;
      if (a.ground && p.y < a.y - 60 && Math.abs(dx) < 160) a.vy = -s.cfg.jump;
      if (!a.cool) {
        if (Math.abs(dx) <= c.reach) this.slash();
        else if (Math.abs(dx) >= c.shotRange) this.shoot();
      }
    }
    a.runTime = a.vx ? a.runTime + dt : 0;
    a.vx += a.push || 0;
    move(a, s.map, dt, s.cfg.gravity);
  }
  // Same hit box and timing as the hero's own attack clip, with a readable windup in front.
  strike(a, dt) {
    const c = this.cfg.copy,
      s = this.s,
      clip = s.data.clips[s.p.attackClip] || s.data.clips.attack,
      hit = clip.events.find((e) => e.kind === "hit"),
      act = a.attack;
    act.time += dt;
    const at = c.windup + (act.kind === "slash" ? hit.time : 0);
    if (!act.done && act.time >= at) {
      act.done = true;
      if (act.kind === "slash") {
        const [x, y, w, h] = hit.rect;
        if (overlap([a.x + (a.face > 0 ? x : -x - w), a.y + y, w, h], rect(s.p)))
          hurt(s, s.p, c.damage, a.face);
      } else {
        fire(s, a, s.data.wind);
        Object.assign(s.shots.at(-1), { damage: c.shotDamage, speed: c.shotSpeed, vx: a.face * c.shotSpeed, witch: true });
      }
    }
    if (act.time >= at + c.recover) {
      a.attack = null;
      a.cool = c.cooldown;
    }
  }

  visible(t) {
    return !t.gone;
  }
  // Without artwork this returns false and the engine draws its placeholder box.
  sprite(ctx, id, time, media) {
    const clip = this.s.data.clips[id];
    return !!clip && !!media[clip.image] && visual(ctx, { clip, time, age: time }, this.s.data, media, "sprite");
  }
  draw(ctx, t, media) {
    this.media = media;
    if (t.kind === "copy") return visual(ctx, t, this.s.data, media, "sprite");
    const id = this.cfg.clips[t.art ?? t.kind]?.[t.anim];
    // Carts always drive right; the puppet art faces left.
    ctx.save();
    ctx.scale(t.kind === "puppet" ? -1 : t.face, 1);
    const drawn = this.sprite(ctx, id, t.time, media);
    ctx.restore();
    if (drawn || t.anim !== "death") return drawn;
    // Placeholder wreck or fallen puppet: a flat box.
    ctx.fillStyle = "#3b2c33";
    ctx.fillRect(-t.w / 2, -t.h / 4, t.w, t.h / 4);
    return true;
  }
  drawOverlay(c) {
    const p = this.s.p,
      f = this.floor,
      width = this.s.map.width;
    c.save();
    if (this.phase === "chase") {
      c.fillStyle = "#c9b08a55";
      for (let x = -(this.scroll % 90); x < width; x += 90) c.fillRect(x, f + 12, 34, 3);
      const bar = this.boss;
      c.fillStyle = "#120d14d0";
      c.fillRect(bar.x - 32, bar.y - bar.h - 22, 64, 7);
      c.fillStyle = this.needle ? "#e0527a" : "#c9a15a";
      c.fillRect(bar.x - 31, bar.y - bar.h - 21, 62 * this.sew, 5);
    }
    const color = this.cfg.puppet.color;
    for (const a of this.flying) {
      c.save();
      c.translate(a.x, a.y);
      if (!this.media || !this.sprite(c, this.cfg.clips.doll, 0, this.media)) {
        c.fillStyle = color;
        c.fillRect(-7, -16, 14, 16);
      }
      c.restore();
      c.fillStyle = "#00000066";
      c.fillRect(a.to - 12, f - 3, 24, 3);
    }
    if (this.needle && this.needle.wait <= this.cfg.needle.warn) {
      c.strokeStyle = "#ff5d8a";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(p.x, p.y - p.h - 34 - this.needle.wait * 30);
      c.lineTo(p.x, p.y - p.h - 14);
      c.stroke();
    }
    for (const a of this.puppets)
      if (a.anim === "attack" && !a.struck) {
        c.fillStyle = "#ffab55";
        c.fillRect(a.face > 0 ? a.x : a.x - this.cfg.puppet.reach, f - 4, this.cfg.puppet.reach, 4);
      }
    const a = this.boss;
    if (this.phase === "copy" && a.hp) {
      // Tells the copy apart from the player.
      c.fillStyle = "#b56cff";
      c.beginPath();
      c.moveTo(a.x, a.y - a.h - 8);
      c.lineTo(a.x - 6, a.y - a.h - 18);
      c.lineTo(a.x + 6, a.y - a.h - 18);
      c.fill();
      if (a.attack && !a.attack.done) {
        c.fillStyle = "#c884ff";
        c.fillRect(a.face > 0 ? a.x : a.x - this.cfg.copy.reach, f - 4, this.cfg.copy.reach, 4);
      }
    }
    for (const s of this.smoke) {
      c.globalAlpha = Math.min(0.6, s.life);
      c.fillStyle = "#6e5a84";
      c.beginPath();
      c.arc(s.x, s.y, 16, 0, 2 * Math.PI);
      c.fill();
    }
    c.globalAlpha = 1;
    if (this.debug)
      for (const t of this.s.actors) {
        c.strokeStyle = "#74ffb1";
        c.strokeRect(...rect(t));
      }
    c.restore();
  }
}
