// Plague Doctor, two phases. Every number comes from the arena's "encounter" record.
// The doctor is a rig3d actor: clip markers decide when an attack lands, anchors decide where.
import { body, clamp, inside, move, overlap, rect } from "../engine/core.js";
import { hurt, tick } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { ready3d, play3d, advance3d, draw3d, anchor3d } from "../engine/rig3d.js";

export const attacks = {
  swipe: "staff_swipe",
  slam: "staff_slam",
  projectile: "poison_projectile",
  cloud: "poison_cloud",
  vial: "throw_vial",
  swarm: "swarm_cast",
  absorb: "poison_absorb_start",
};
export const phase2Attacks = {
  lunge: "phase2_lunge",
  double: "phase2_double_swipe",
  burst: "phase2_toxic_burst",
  cough: "phase2_cough_start",
};
const clipOf = { ...attacks, ...phase2Attacks, transition: "phase2_transition" };

export function startEncounter(s, map = "plague_doctor.test", { testing = true, anchor } = {}) {
  // Old chapter-one saves can still hold the placeholder enemy this fight replaced.
  const boss = settings(s, map).boss;
  s.story?.live[map]?.forEach((row, i, rows) => {
    if (row?.[0] === boss) rows[i] = null;
  });
  enter(s, map);
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.p.mana = 100;
  if (!anchor) ready3d();
  s.encounter = new PlagueDoctor(s, anchor ?? anchor3d);
  return s.encounter;
}

// A story map names the arena whose numbers it borrows and overrides only what differs.
const settings = (s, map) => {
  const own = s.data.maps[map].encounter;
  return structuredClone({ ...s.data.maps[own.preset]?.encounter, ...own });
};

export class PlagueDoctor {
  ai = true;
  debug = false;
  captor = null;
  turn = 0;
  chemical = 0;
  clock = 0;
  phase = 1;

  constructor(s, anchor) {
    this.s = s;
    this.anchorAt = anchor;
    this.cfg = settings(s, s.id);
    this.floor = s.map.solid[0][1];
    const c = this.cfg;
    this.boss = {
      ...body(c.bossX, this.floor - c.hover, ...c.body),
      role: "enemy",
      type: c.boss,
      rig3d: c.rig3d,
      name: c.name,
      size: c.size,
      hp: c.bossHP,
      max: c.bossHP,
      encounterPart: true,
      sight: s.map.width,
      age: 0,
      face: -1,
      color: "#3d5c46",
    };
    this.seen = this.boss.hp;
    // No single blow can jump over the second phase.
    this.boss.minHP = this.threshold;
    s.actors.push(this.boss);
    s.p.infection = 0;
    this.clear();
    this.rest = c.cooldown;
    // The arena shows more ground than the default camera; stop() gives it back.
    this.zoom = s.camera.zoom;
    s.camera.zoom = c.zoom;
    s.camera.follow(s.p, s.map, 0);
  }
  get threshold() {
    return Math.ceil(this.cfg.bossHP * this.cfg.phase2.at);
  }
  get states() {
    return this.phase === 2 ? this.cfg.phase2.states : this.s.data.rig3d[this.boss.rig3d].states;
  }
  // A story step only counts the fight as won once the death clip has finished.
  get defeated() {
    return !this.boss.hp && !!(this.won || this.stopped);
  }
  clear() {
    this.shots = [];
    this.vials = [];
    this.pools = [];
    this.reactions = [];
    this.fogs = [];
    this.swarms = [];
    this.act = null;
    this.quiet = 0;
  }
  calm() {
    this.s.p.infection = 0;
    delete this.s.p.regenFactor;
  }
  stop() {
    this.stopped = true;
    this.clear();
    this.calm();
    this.s.camera.zoom = this.zoom;
    this.s.actors = this.s.actors.filter((t) => t !== this.boss);
    if (this.s.encounter === this) this.s.encounter = null;
  }

  anchor(name) {
    return this.anchorAt(this.s.data, this.boss, name);
  }
  play(clip) {
    play3d(this.s.data, this.boss, clip);
  }
  get clip() {
    return this.boss.anim3d?.name;
  }
  get hidden() {
    return !!this.act?.hidden;
  }
  // No attack starts before the model can say where its staff and hands are.
  get ready() {
    return !!this.anchor("chest");
  }

  request(kind) {
    const b = this.boss;
    const set = this.phase === 2 ? phase2Attacks : attacks;
    if (!set[kind] || this.act || !b.hp || !this.ready) return false;
    if (kind === "absorb" && !(this.s.p.infection > 0)) return false;
    b.face = this.s.p.x < b.x ? -1 : 1;
    b.vx = 0;
    this.act = { kind, time: 0, taken: 0 };
    this.play(set[kind]);
    if (kind === "cough") this.coughIn = this.cfg.phase2.cough.every;
    // The cloud cast holds its last pose so vanish follows it directly.
    if (kind === "cloud") b.anim3d.next = false;
    return true;
  }
  finish(recover) {
    this.act = null;
    this.rest = recover ?? this.cfg.cooldown;
    this.boss.untargetable = 0;
    this.boss.damageScale = 1;
    this.play(this.states.idle);
    this.boss.anim3d.hold = false;
  }
  setStates() {
    this.boss.states3d = this.phase === 2 ? this.cfg.phase2.states : undefined;
  }
  // Phase I ends here: its attacks and hazards vanish, the infection stays.
  transition() {
    const b = this.boss;
    this.clear();
    this.act = { kind: "transition", time: 0 };
    b.hp = this.seen = this.threshold;
    b.untargetable = this.cfg.phase2.transitionSafe;
    b.push = 0;
    b.face = this.s.p.x < b.x ? -1 : 1;
    this.play("phase2_transition");
    b.anim3d.next = false;
  }
  enterPhase2() {
    this.phase = 2;
    this.boss.minHP = 0;
    this.boss.untargetable = 0;
    this.setStates();
    this.turn = 0;
    this.coughIn = this.cfg.phase2.cough.every;
  }
  // F2 only: jump straight to a phase with full health for it.
  setPhase(n) {
    const b = this.boss;
    this.clear();
    this.dead = this.won = false;
    if (n === 2) {
      b.hp = this.threshold;
      this.enterPhase2();
    } else {
      this.phase = 1;
      this.setStates();
      b.hp = b.max;
      b.minHP = this.threshold;
    }
    this.seen = b.hp;
    this.finish();
  }
  choose() {
    if (this.phase === 2) return this.choose2();
    const a = this.cfg.absorb,
      b = this.boss;
    if (this.s.p.infection >= a.min && b.hp < b.max && !(this.absorbRest > 0)) return "absorb";
    const near = Math.abs(this.s.p.x - b.x) <= this.cfg.swipe.range;
    const cycle = near
      ? ["swipe", "slam", "cloud"]
      : ["projectile", "vial", "swarm", "vial", "cloud"];
    return cycle[this.turn++ % cycle.length];
  }

  choose2() {
    const p = this.s.p,
      gap = Math.abs(p.x - this.boss.x);
    // Out of claw reach overhead: the burst is what climbs.
    if (p.y < this.floor - 60) return "burst";
    if (gap > this.cfg.phase2.double.range) return "lunge";
    return ["double", "burst", "double", "lunge"][this.turn++ % 4];
  }

  infect(amount) {
    this.s.p.infection = clamp(this.s.p.infection + amount, 0, 100);
    this.quiet = 0;
  }
  // Damage over time: no knockback and no immunity window.
  drain(amount) {
    if (!this.s.god) this.s.p.hp = Math.max(0, this.s.p.hp - amount);
  }
  hit(damage, infection, from) {
    const p = this.s.p;
    if (p.immune > 0) return false;
    hurt(this.s, p, damage, Math.sign(p.x - from) || 1);
    this.infect(infection);
    return true;
  }

  marker(e) {
    const s = this.s,
      p = s.p,
      b = this.boss,
      c = this.cfg;
    // State changes never depend on the model being drawn.
    if (e.id === "phase2_start") return this.enterPhase2();
    if (e.id === "vulnerable_start") return void (b.damageScale = c.phase2.cough.damageScale);
    if (e.id === "vulnerable_end") return void (b.damageScale = 1);
    const at = e.anchor && this.anchor(e.anchor);
    if (!at) return;
    const [x, y] = at;
    if (this.phase === 2) return this.marker2(x, y);
    if (this.act.kind === "transition") {
      s.effects.push({ x, y, color: "#8ee04a", life: e.id === "serum_drink" ? 0.6 : 0.25 });
      return;
    }
    if (e.id === "impact") {
      const r = c.swipe.radius,
        left = Math.min(b.x, x) - r;
      if (overlap([left, y - r, Math.max(b.x, x) + r - left, 2 * r], rect(p)))
        this.hit(c.swipe.damage, c.swipe.infection, b.x);
      s.effects.push({ x, y, color: "#d8e6c8", life: 0.15 });
    }
    if (e.id === "ground_impact") {
      const { radius, height, damage, infection } = c.slam;
      if (overlap([x - radius, this.floor - height, 2 * radius, height], rect(p)))
        this.hit(damage, infection, x);
      s.camera.shake = 9;
      s.effects.push({ x, y: this.floor - 4, color: "#b9d36a", life: 0.3 });
    }
    if (e.id === "projectile_release") {
      const dx = p.x - x,
        dy = p.y - p.h / 2 - y,
        n = Math.hypot(dx, dy) || 1,
        v = c.projectile.speed;
      this.shots.push({ x, y, vx: (dx / n) * v, vy: (dy / n) * v, life: c.projectile.life });
    }
    if (e.id === "cloud_spawn")
      this.fogs.push({ x: b.x, life: c.fog.seconds, radius: c.fog.radius });
    if (e.id === "vial_release") {
      const { flight: t, gravity } = c.vial,
        target = clamp(p.x, 20, s.map.width - 20);
      this.vials.push({
        x, y, target,
        vx: (target - x) / t,
        vy: (this.floor - y - (gravity * t * t) / 2) / t,
        left: t,
        type: this.chemical++ % c.chemicals.length,
      });
    }
    if (e.id === "swarm_release") this.swarms.push({ x, y, life: c.swarm.seconds });
  }

  marker2(x, y) {
    const s = this.s,
      p = s.p,
      b = this.boss,
      kind = this.act.kind,
      a = this.cfg.phase2[kind];
    if (kind === "burst") {
      if (Math.abs(p.x - x) < a.radius && p.y > this.floor - a.height) this.hit(a.damage, a.infection, x);
      this.fogs.push({ x, life: a.cloudSeconds, radius: a.radius });
      s.camera.shake = 10;
    } else if (kind === "lunge" || kind === "double") {
      // A claw sweep from the body to the hand, down to the floor; jumping clears it.
      const tip = b.x + b.face * Math.max(a.reach, (x - b.x) * b.face),
        left = Math.min(b.x, tip),
        top = Math.min(y, this.floor - 20) - a.radius;
      if (overlap([left, top, Math.abs(tip - b.x), this.floor - top], rect(p))) this.hit(a.damage, a.infection, b.x);
      s.effects.push({ x: tip, y, color: "#b8e070", life: 0.18 });
    }
  }

  update(dt) {
    const s = this.s,
      p = s.p,
      b = this.boss;
    // The fallen player respawns through the world, which calls stop().
    if (!p.hp) return;
    tick(b, dt);
    this.clock += dt;
    if (!b.hp) {
      if (!this.dead) {
        this.dead = true;
        this.clear();
        this.calm();
        b.untargetable = 0;
        b.damageScale = 1;
        this.play("death");
        b.anim3d.next = false;
      }
      advance3d(s.data, b, dt);
      if (!this.won && b.anim3d.time >= s.data.rig3d[b.rig3d].clips.death.duration) {
        this.won = true;
        s.p.souls += s.data.types[b.type]?.loot ?? 0;
        s.camera.zoom = this.zoom;
      }
      return;
    }
    this.dead = false;
    if (this.phase === 1 && this.act?.kind !== "transition" && b.hp <= this.threshold) this.transition();
    if (this.phase === 2) this.sideEffects(dt);
    const taken = Math.max(0, this.seen - b.hp);
    this.seen = b.hp;
    this.absorbRest = Math.max(0, (this.absorbRest || 0) - dt);
    this.hurtRest = Math.max(0, (this.hurtRest || 0) - dt);
    b.vx = 0;
    if (this.act) this.perform(dt, taken);
    else this.roam(dt, taken);
    const drift = b.vx;
    if (this.act?.kind !== "transition") b.vx += (b.push || 0) * this.cfg.knockback;
    move(b, s.map, dt, 0);
    b.x = clamp(b.x, this.cfg.margin, s.map.width - this.cfg.margin);
    const hover = this.phase === 2 ? this.cfg.phase2.hover : this.cfg.hover;
    b.y = this.floor - hover + Math.sin(this.clock * 2.4) * this.cfg.bob;
    b.vx = drift; // the move clip follows deliberate movement, not knockback
    advance3d(s.data, b, dt, (e) => this.act && !this.act.hidden && this.marker(e));
    this.hazards(dt);
    this.infection(dt);
    s.effects.length > 40 && s.effects.splice(0, s.effects.length - 40);
  }
  // The serum eats at him; whether it may finish him off is data.
  sideEffects(dt) {
    const b = this.boss,
      { dps, canKill } = this.cfg.phase2.self,
      floor = canKill ? 0 : Math.min(1, b.hp);
    b.hp = Math.max(floor, b.hp - dps * dt);
    this.seen = Math.min(this.seen, b.hp + Math.max(0, this.seen - b.hp - dps * dt));
    this.coughIn -= dt;
  }
  roam(dt, taken) {
    const b = this.boss,
      c = this.phase === 2 ? { ...this.cfg, ...this.cfg.phase2 } : this.cfg,
      p = this.s.p,
      flinch = this.phase === 2 ? "phase2_hurt" : "hurt";
    if (taken && !this.hurtRest) {
      this.play(flinch);
      this.hurtRest = c.hurtGap;
      return;
    }
    if (this.clip === flinch) return;
    b.face = p.x < b.x ? -1 : 1;
    if (!this.ai) return;
    const gap = Math.abs(p.x - b.x),
      want = gap > c.far ? 1 : gap < c.near ? -1 : 0,
      away = gap > c.engage;
    b.vx = want * b.face * c.speed * (away ? c.catchUp : 1);
    if (this.phase === 2 && this.coughIn <= 0) return void this.request("cough");
    if ((this.rest -= dt) <= 0 && !away) this.request(this.choose());
  }
  perform(dt, taken) {
    const a = this.act,
      b = this.boss,
      c = this.cfg,
      p = this.s.p;
    a.time += dt;
    if (a.kind === "absorb") return this.absorb(dt, taken);
    if (a.kind === "cough") return this.cough(dt);
    if (a.kind === "lunge") this.dash();
    if (a.stage) return this.relocate();
    const clip = this.s.data.rig3d[b.rig3d].clips[clipOf[a.kind]];
    // advance3d moves on to idle by itself when a one-shot clip ends.
    if (this.clip === clipOf[a.kind] && b.anim3d.time < clip.duration) return;
    if (a.kind === "cloud") {
      a.stage = "vanish";
      this.play("vanish");
      return;
    }
    this.finish((this.phase === 2 ? c.phase2[a.kind] : c[a.kind])?.recover);
  }
  // The lunge is ordinary velocity, so walls and the arena edge still stop it.
  dash() {
    const b = this.boss,
      cfg = this.cfg.phase2.lunge,
      t = b.anim3d.time;
    if (t < cfg.from || t >= cfg.to) return;
    // Aim once; a player who moves or jumps after that is missed.
    this.act.speed ??= Math.min(
      cfg.speed,
      Math.max(0, (this.s.p.x - b.x) * b.face - cfg.stop) / (cfg.to - cfg.from),
    );
    b.vx = b.face * this.act.speed;
  }
  cough(dt) {
    const a = this.act,
      b = this.boss,
      cfg = this.cfg.phase2.cough,
      clips = this.s.data.rig3d[b.rig3d].clips;
    if (a.ending) {
      if (this.clip !== "phase2_cough_end" || b.anim3d.time >= clips.phase2_cough_end.duration) this.finish(cfg.recover);
    } else if (this.clip === "phase2_cough_loop" && (a.looped = (a.looped ?? 0) + dt) >= cfg.seconds) {
      a.ending = true;
      this.play("phase2_cough_end");
    }
  }
  // vanish -> hidden -> emerge. The stage, not the clip, says where the doctor is.
  relocate() {
    const a = this.act,
      b = this.boss,
      f = this.cfg.fog,
      s = this.s,
      clips = s.data.rig3d[b.rig3d].clips;
    if (a.stage === "vanish") {
      if (this.clip === "vanish" && b.anim3d.time < clips.vanish.events[0].time) return;
      a.stage = "hidden";
      a.hidden = true;
      a.time = 0;
      // Reappear on the roomier side, never on top of the player.
      const margin = this.cfg.margin,
        left = s.p.x - f.distance,
        right = s.p.x + f.distance,
        useLeft = right > s.map.width - margin || (left >= margin && b.x > s.p.x);
      a.target = clamp(useLeft ? left : right, margin, s.map.width - margin);
    }
    if (a.stage === "hidden") {
      b.untargetable = 1;
      if (a.time < f.hidden) return;
      a.stage = "emerge";
      b.x = a.target;
      b.face = s.p.x < b.x ? -1 : 1;
      b.untargetable = 0;
      a.hidden = false;
      this.play("emerge");
    } else if (this.clip !== "emerge" || b.anim3d.time >= clips.emerge.duration) this.finish(f.recover);
  }
  absorb(dt, taken) {
    const a = this.act,
      b = this.boss,
      p = this.s.p,
      cfg = this.cfg.absorb;
    if (this.clip === "poison_absorb_end" || this.clip === "idle") {
      const end = this.s.data.rig3d[b.rig3d].clips.poison_absorb_end;
      if (this.clip === "idle" || b.anim3d.time >= end.duration)
        this.finish(a.broken ? cfg.interrupted : cfg.recover);
      return;
    }
    a.taken += taken;
    const over = () => {
      this.absorbRest = cfg.cooldown;
      this.play("poison_absorb_end");
    };
    if (a.taken >= cfg.interrupt) {
      a.broken = true;
      return over();
    }
    if (this.clip !== "poison_absorb_loop") return;
    a.pull = (a.pull || 0) + dt;
    const drawn = Math.min(p.infection, cfg.drain * dt);
    p.infection -= drawn;
    b.hp = Math.min(b.max, b.hp + drawn * cfg.heal);
    this.seen = b.hp;
    if (p.infection <= 0 || a.pull >= cfg.seconds) over();
  }

  hazards(dt) {
    const s = this.s,
      p = s.p,
      c = this.cfg,
      target = rect(p);
    for (const a of this.shots) {
      a.life -= dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      const r = c.projectile.radius;
      if (overlap([a.x - r, a.y - r, 2 * r, 2 * r], target) && this.hit(c.projectile.damage, c.projectile.infection, a.x - a.vx))
        a.life = 0;
      if (s.map.solid.some((m) => inside(a.x, a.y, m)) || a.x < 0 || a.x > s.map.width) a.life = 0;
    }
    this.shots = this.shots.filter((a) => a.life > 0);
    for (const a of this.vials) {
      const step = Math.min(dt, a.left);
      a.x += a.vx * step;
      a.vy += c.vial.gravity * step;
      a.y += a.vy * step;
      if ((a.left -= dt) <= 0) this.spill(a.target, a.type);
    }
    this.vials = this.vials.filter((a) => a.left > 0);
    const feet = (x, radius) => p.y > this.floor - 12 && Math.abs(p.x - x) < radius;
    for (const a of this.pools) {
      a.life -= dt;
      if (a.life > 0 && feet(a.x, a.radius)) {
        this.drain(c.vial.dps * dt);
        this.infect(c.vial.infection * dt);
      }
    }
    this.pools = this.pools.filter((a) => a.life > 0);
    for (const a of this.reactions) {
      if ((a.warn -= dt) > 0) continue;
      const r = c.reaction.radius;
      if (overlap([a.x - r, this.floor - r, 2 * r, r], rect(p))) this.hit(c.reaction.damage, c.reaction.infection, a.x);
      s.camera.shake = 12;
      for (let i = -2; i <= 2; i++)
        s.effects.push({ x: a.x + (i * r) / 3, y: this.floor - 24 + Math.abs(i) * 8, color: "#ffe08a", life: 0.3 });
    }
    this.reactions = this.reactions.filter((a) => a.warn > 0);
    for (const a of this.fogs) {
      a.life -= dt;
      if (a.life > 0 && Math.abs(p.x - a.x) < a.radius && p.y > this.floor - 120) this.infect(c.fog.infection * dt);
    }
    this.fogs = this.fogs.filter((a) => a.life > 0);
    for (const a of this.swarms) {
      a.life -= dt;
      const dx = p.x - a.x,
        dy = p.y - p.h / 2 - a.y,
        n = Math.hypot(dx, dy) || 1,
        v = Math.min(n, c.swarm.speed * dt);
      a.x += (dx / n) * v;
      a.y += (dy / n) * v;
      if (n < c.swarm.radius + p.w / 2) this.infect(c.swarm.infection * dt);
    }
    this.swarms = this.swarms.filter((a) => a.life > 0);
  }
  // A pool that touches a pool of another chemical turns both into a delayed blast.
  spill(x, type) {
    const c = this.cfg,
      other = this.pools.find((a) => a.type !== type && Math.abs(a.x - x) < a.radius + c.vial.radius);
    if (other) {
      this.pools = this.pools.filter((a) => a !== other);
      this.reactions.push({ x: (x + other.x) / 2, warn: c.reaction.warn });
    } else this.pools.push({ x, type, radius: c.vial.radius, life: c.vial.seconds });
  }
  infection(dt) {
    const p = this.s.p,
      c = this.cfg.infection;
    this.quiet += dt;
    if (this.quiet > c.decayDelay) p.infection = Math.max(0, p.infection - c.decay * dt);
    if (p.infection >= c.fullAt) this.drain(c.fullDps * dt);
    else if (p.infection >= c.lowAt) this.drain(c.lowDps * dt);
    p.regenFactor = p.infection >= c.slowAt ? c.regenFactor : 1;
  }

  visible(t) {
    return !this.hidden && !t.gone;
  }
  draw(ctx, t) {
    return draw3d(ctx, t, this.s.data);
  }
  drawOverlay(c) {
    const cfg = this.cfg,
      b = this.boss,
      floor = this.floor,
      pulse = 0.35 + 0.25 * Math.sin(this.clock * 14);
    const zone = (x, w, h, color, alpha = pulse) => {
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.fillRect(x, floor - h, w, h);
      c.globalAlpha = 1;
    };
    const dot = (x, y, r, color, alpha = 1) => {
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.fill();
      c.globalAlpha = 1;
    };
    c.save();
    if (b.hp && !this.hidden) dot(b.x, floor + 3, 3, "#000", 0.5);
    for (const a of this.pools) zone(a.x - a.radius, 2 * a.radius, 6, cfg.chemicals[a.type].color, 0.75);
    for (const a of this.reactions) {
      const r = cfg.reaction.radius;
      zone(a.x - r, 2 * r, 10, "#ff5533", 0.4 + pulse);
      c.strokeStyle = "#ffcc55";
      c.strokeRect(a.x - r, floor - r, 2 * r, r);
      c.fillStyle = "#ffe08a";
      c.font = "bold 16px Georgia";
      c.textAlign = "center";
      c.fillText("!", a.x, floor - 40);
    }
    for (const a of this.vials) {
      const color = cfg.chemicals[a.type].color;
      zone(a.target - cfg.vial.radius, 2 * cfg.vial.radius, 3, color);
      dot(a.x, a.y, 4, color);
    }
    for (const a of this.shots) dot(a.x, a.y, cfg.projectile.radius, "#9be34f");
    for (const a of this.swarms)
      for (let i = 0; i < 14; i++) {
        const t = this.clock * (5 + (i % 4)) + i * 2.4,
          r = cfg.swarm.radius * (0.35 + (i % 5) / 6);
        dot(a.x + Math.cos(t) * r, a.y + Math.sin(t * 1.3) * r, 1.6, i % 3 ? "#1b2414" : "#8fbf45");
      }
    for (const a of this.fogs) {
      const fade = Math.min(1, a.life);
      for (let i = 0; i < 9; i++) {
        const u = (i - 4) / 4;
        dot(a.x + u * a.radius * 0.75, floor - 26 - (i % 3) * 16 + Math.sin(this.clock + i) * 4, a.radius * 0.32, "#4f9a45", 0.3 * fade);
      }
    }
    const act = this.act;
    if (act && b.hp) {
      const events = this.s.data.rig3d[b.rig3d].clips[clipOf[act.kind]].events,
        before = (id) => this.clip === clipOf[act.kind] && b.anim3d.time < events.find((e) => e.id === id).time,
        two = cfg.phase2;
      if (act.kind === "lunge" && before("impact")) {
        const length = two.lunge.speed * (two.lunge.to - two.lunge.from) + two.lunge.reach;
        zone(Math.min(b.x, b.x + b.face * length), length, 4, "#ff7744");
      }
      if (act.kind === "double" && before("impact_2"))
        zone(Math.min(b.x, b.x + b.face * two.double.range), two.double.range, 4, "#ffab55");
      if (act.kind === "burst" && before("toxic_burst")) {
        zone(b.x - two.burst.radius, 2 * two.burst.radius, 5, "#9be34f");
        c.globalAlpha = pulse;
        c.strokeStyle = "#c8ff70";
        c.beginPath();
        c.arc(b.x, floor - 30, two.burst.radius, Math.PI, 2 * Math.PI);
        c.stroke();
        c.globalAlpha = 1;
      }
      if (act.kind === "swipe" && before("impact")) zone(Math.min(b.x, b.x + b.face * cfg.swipe.range), cfg.swipe.range, 4, "#ffab55");
      if (act.kind === "slam" && before("ground_impact"))
        zone(b.x + b.face * cfg.slam.offset - cfg.slam.radius, 2 * cfg.slam.radius, 5, "#ff7744");
      const tip = act.kind === "projectile" && before("projectile_release") && this.anchor("staff_tip");
      if (tip) dot(tip[0], tip[1], 3 + 6 * pulse, "#c8ff70", 0.8);
      if (act.hidden && act.time >= cfg.fog.hidden - cfg.fog.warn) zone(act.target - 26, 52, 7, "#9be34f");
      const chest = this.clip === "poison_absorb_loop" && this.anchor("chest");
      if (chest) {
        c.strokeStyle = "#8ee04a";
        c.lineWidth = 2;
        c.setLineDash([6, 4]);
        c.lineDashOffset = this.clock * 30;
        c.beginPath();
        c.moveTo(this.s.p.x, this.s.p.y - this.s.p.h / 2);
        c.lineTo(chest[0], chest[1]);
        c.stroke();
        c.setLineDash([]);
      }
    }
    if (b.hp && b.damageScale > 1) {
      c.fillStyle = "#ffe08a";
      c.font = "bold 12px Georgia";
      c.textAlign = "center";
      c.fillText("Öksürüyor · savunmasız", b.x, floor - 96);
    }
    if (this.debug && !this.hidden) {
      c.strokeStyle = "#74ffb1";
      c.strokeRect(...rect(b));
      for (const name of Object.keys(this.s.data.rig3d[b.rig3d].anchors)) {
        // The staff is hidden in phase II, so its anchors mean nothing there.
        const at = !(this.phase === 2 && name.startsWith("staff")) && this.anchor(name);
        if (at) dot(at[0], at[1], 2, "#ffcc63");
      }
    }
    c.restore();
  }
  // Screen space, under the player's bars.
  drawHud(c, width) {
    const p = this.s.p,
      i = this.cfg.infection,
      scale = Math.min(1, width / 650),
      w = 180;
    c.save();
    c.scale(scale, scale);
    c.fillStyle = "#120d14d0";
    c.fillRect(20, 156, w + 8, 30);
    c.fillStyle = p.infection >= i.fullAt ? "#d84a3a" : p.infection >= i.slowAt ? "#d8b13a" : "#6fbf3f";
    c.fillRect(24, 174, (w * p.infection) / 100, 8);
    c.fillStyle = "#fff0db";
    for (const at of [i.lowAt, i.slowAt]) c.fillRect(24 + (w * at) / 100, 173, 1, 10);
    c.font = "12px Georgia";
    c.textAlign = "left";
    c.fillText("Enfeksiyon " + Math.ceil(p.infection) + " / 100" + (p.infection >= i.slowAt ? " · yorgun" : ""), 24, 169);
    c.restore();
  }
}
