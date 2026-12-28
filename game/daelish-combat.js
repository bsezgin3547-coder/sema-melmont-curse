// Petyr Daelish. One controller for the first meeting and the final fight; every number
// comes from the arena's "encounter" record. A move is a list of clip stages: clip markers
// decide when a blow lands or a spell leaves his hand. It only reads where the player is.
import { body, clamp, move, overlap, rect } from "../engine/core.js";
import { hurt, tick } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { value } from "../engine/condition.js";
import { preload3d, play3d, advance3d, draw3d, anchor3d } from "../engine/rig3d.js";
import { drawHazard, drawAura } from "./daelish-effects.js";

// A story map names the arena whose numbers it borrows and overrides only what differs.
// Presets may borrow from another preset: story arena → first meeting → full fight.
const settings = (s, map) => {
  const own = s.data.maps[map].encounter;
  return structuredClone(own.preset ? { ...settings(s, own.preset), ...own } : own);
};

export function startEncounter(s, map = "daelish.test", { testing = true, anchor } = {}) {
  const c = settings(s, map),
    type = c.actor ?? c.boss;
  // Old saves can still hold the placeholder enemy this fight replaced.
  for (const rows of Object.values(s.story?.live ?? {}))
    rows.forEach((row, i) => row?.[0] === type && (rows[i] = null));
  enter(s, map);
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.p.mana = 100;
  s.encounter = new Daelish(s, anchor ?? anchor3d, testing);
  // The model is loaded and warmed up before anyone may move.
  if (!anchor) s.encounter.load();
  return s.encounter;
}

export class Daelish {
  ai = true;
  debug = false;
  loading = false;
  failed = false;
  held = null;
  clock = 0;

  constructor(s, anchor, testing = true) {
    this.s = s;
    this.anchorAt = anchor;
    this.testing = testing;
    const c = (this.cfg = settings(s, s.id));
    this.floor = s.map.solid[0][1];
    this.seed = c.seed;
    this.first = c.mode === "first";
    // The first meeting also ends in defeat, so the story must not treat that as a death.
    if (this.first && !testing && s.story) s.story.holdDeath = true;
    const type = c.actor ?? c.boss;
    this.boss = {
      ...body(c.bossX, this.floor, ...c.body),
      role: "enemy",
      type,
      rig3d: c.rig3d,
      name: c.name,
      size: c.size,
      hp: c.hp,
      max: c.hp,
      encounterPart: true,
      sight: s.map.width,
      age: 0,
      face: -1,
      color: "#8a1f2e",
    };
    s.actors.push(this.boss);
    this.zoom = s.camera.zoom;
    s.camera.zoom = c.zoom;
    this.reset(1);
    this.enterStage();
  }

  // Health at which a phase is over. No blow, however large, goes past it.
  floorOf(phase) {
    const [two, three] = this.cfg.thresholds,
      max = this.boss.max;
    if (phase === 1) return Math.round(max * two);
    if (this.first) return Math.round(max * value(this.s, this.cfg.endBelow));
    return phase === 2 ? Math.round(max * three) : 0;
  }
  ceilingOf(phase) {
    return phase === 1 ? this.boss.max : this.floorOf(phase - 1);
  }
  reset(phase) {
    this.phase = phase;
    this.act = null;
    this.hazards = [];
    this.said = new Set();
    this.line = null;
    this.voice = null;
    this.rest = 0.8;
    this.last = null;
    this.quiet = 0;
    this.turning = 0;
    this.cool = {};
    for (const [id, m] of Object.entries(this.cfg.moves)) this.cool[id] = m.first ?? 0;
    this.boss.minHP = this.floorOf(phase);
    this.seen = this.boss.hp;
  }
  // He puts his helmet on (or rises) before the first blow; he cannot be hurt meanwhile.
  enterStage() {
    this.boss.untargetable = 1;
    this.act = { kind: "entry" };
    this.face();
    this.play(this.cfg.entry.clip, this.cfg.entry.rate);
    this.say("start");
  }

  load() {
    this.loading = true;
    this.failed = false;
    preload3d(this.s.data, [this.cfg.rig3d]).finally(() => {
      // Without its anchors the model did not arrive: the fight waits instead of starting blind.
      if (this.anchor("chest")) this.loading = false;
      else this.failed = true;
    });
  }
  // While loading, or while the player is in his grip, the game ignores the player's input.
  get captor() {
    return this.loading ? this : this.held;
  }
  // A story step only counts the fight as won once the defeat has finished playing.
  get defeated() {
    return !this.boss.hp && !!(this.won || this.stopped);
  }
  random() {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  clear() {
    this.release();
    this.act = null;
    this.hazards = [];
    Object.assign(this.boss, { y: this.floor, vx: 0, push: 0, untargetable: 0, damageScale: 1 });
    this.s.effects.length = 0;
    this.s.shots = this.s.shots.filter((a) => a.ally);
    this.s.camera.shake = 0;
  }
  stop() {
    this.stopped = true;
    this.clear();
    this.line = null;
    this.s.camera.zoom = this.zoom;
    this.s.actors = this.s.actors.filter((t) => t !== this.boss);
    if (this.s.encounter === this) this.s.encounter = null;
  }

  get clips() {
    return this.s.data.rig3d[this.boss.rig3d].clips;
  }
  get clip() {
    return this.boss.anim3d?.name;
  }
  get over() {
    return this.boss.anim3d.time >= this.clips[this.clip].duration;
  }
  play(clip, rate = 1) {
    play3d(this.s.data, this.boss, clip);
    Object.assign(this.boss.anim3d, { speed: rate, time: 0, next: false });
  }
  anchor(name) {
    return this.anchorAt(this.s.data, this.boss, name);
  }
  point(name) {
    const b = this.boss;
    return (name && this.anchor(name)) ?? [b.x + b.face * 40, b.y - 70];
  }
  face(x = this.s.p.x) {
    this.boss.face = x < this.boss.x ? -1 : 1;
  }
  inArena(x) {
    return clamp(x, this.cfg.margin, this.s.map.width - this.cfg.margin);
  }

  // Each line is said once in a fight.
  say(id) {
    const l = this.cfg.barks[id];
    if (!l || this.said.has(id)) return;
    this.said.add(id);
    this.line = { ...l, time: this.cfg.barkSeconds };
    this.voice = l.audio;
  }

  // ---- moves ----
  allowed(id) {
    const m = this.cfg.moves[id];
    return !!m && m.phases.includes(this.phase) && (!m.soul || this.cfg.souls.includes(m.soul)) && (!m.ultimate || !this.first);
  }
  request(id) {
    const b = this.boss;
    if (!this.allowed(id) || this.act || !b.hp || this.loading) return false;
    const m = this.cfg.moves[id];
    this.act = { kind: "move", id, index: -1 };
    this.cool[id] = m.cooldown;
    this.last = id;
    this.quiet = 0;
    if (m.bark) this.say(m.bark);
    this.stage(0);
    return true;
  }
  get rate() {
    const act = this.act;
    return (act.st.rate ?? 1) * (this.phase === 3 && !this.cfg.moves[act.id].ultimate ? this.cfg.fury : 1);
  }
  stage(index) {
    const act = this.act,
      b = this.boss,
      st = this.cfg.moves[act.id].stages[index];
    Object.assign(act, { index, st, time: 0, done: new Set(), aimed: new Set(), vel: new Map(), taken: 0, cool: 0, every: 0, from: b.y });
    if (st.warp === "behind") b.x = this.inArena(this.s.p.x - this.s.p.face * st.gap);
    if (st.warp === "center") b.x = this.s.map.width / 2;
    b.untargetable = st.untouchable ? 1 : 0;
    b.damageScale = st.open ? this.cfg.vulnerable : 1;
    this.aim(0);
    this.play(st.clip, this.rate);
    for (const h of st.start ?? []) this.cast(h);
  }
  // He turns only at the listed moments of a clip, never while a blow is already falling.
  aim(time) {
    const act = this.act;
    for (const at of act.st.aim ?? [])
      if (time >= at && !act.aimed.has(at)) {
        act.aimed.add(at);
        this.face();
      }
  }
  // Velocity is fixed when a movement window opens, from where the player stood then.
  drive() {
    const act = this.act,
      b = this.boss,
      t = b.anim3d.time;
    b.vx = 0;
    for (const [i, m] of (act.st.moves ?? []).entries()) {
      const [from, to] = m.at;
      if (t < from || t >= to) continue;
      if (!act.vel.has(i)) {
        const seconds = Math.max(0.05, (to - t) / this.rate),
          px = this.s.p.x,
          side = Math.sign(px - b.x) || b.face,
          goal = this.inArena(px - side * m.stop);
        act.vel.set(i, clamp((goal - b.x) / seconds, -m.speed, m.speed));
      }
      b.vx = act.vel.get(i);
    }
  }
  height(st, t) {
    const k = st.lift;
    if (!k) return 0;
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (t <= k[i][0]) return k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (t - k[i - 1][0])) / (k[i][0] - k[i - 1][0]);
    return k.at(-1)[1];
  }
  area([x0, x1, top], x = this.boss.x, face = this.boss.face) {
    return [face > 0 ? x + x0 : x - x1, this.floor - top, x1 - x0, top];
  }

  // ---- damage to the player ----
  hit(damage, from, { push = this.cfg.push, unavoidable = false } = {}) {
    const p = this.s.p;
    if (this.s.god || !p.hp) return false;
    if (unavoidable) p.immune = 0;
    if (p.immune > 0) return false;
    const before = p.hp,
      dir = Math.sign(p.x - from) || 1;
    hurt(this.s, p, damage, dir);
    if (p.hp >= before) return false;
    p.push = dir * push;
    p.immune = this.cfg.hitGap; // the next blow of a series is its own blow
    return true;
  }
  spark(x, y, color = "#d8364f", life = 0.2, radius = 7) {
    this.s.effects.push({ x, y, color, life, radius });
  }

  // ---- spells are hazards: wait, mark the floor, then hurt what they touch ----
  cast(spec) {
    for (let i = 0; i < (spec.count ?? 1); i++)
      this.hazards.push({ ...spec, n: i, delay: (spec.delay ?? 0) + i * (spec.every ?? 0), armed: false });
  }
  // Where a spell lands is fixed when its warning appears, not when it was cast.
  arm(h) {
    const b = this.boss,
      p = this.s.p,
      w = this.s.map.width;
    let x = b.x + b.face * (h.dx ?? 0),
      y = this.floor - (h.lift ?? 0),
      vx = (h.speed ?? 0) * b.face,
      vy = 0;
    if (h.at === "player") x = p.x + (h.dx ?? 0);
    if (h.at === "arena") x = h.n ? this.cfg.margin + this.random() * (w - 2 * this.cfg.margin) : p.x;
    if (h.at === "sides") {
      // Runs in from alternate walls towards the player.
      const left = (h.n + (h.side ?? 0)) % 2 === 0;
      x = left ? 0 : w;
      vx = (left ? 1 : -1) * h.speed;
    }
    if (h.at === "anchor") {
      [x, y] = this.point(h.anchor);
      const dx = p.x - x,
        dy = p.y - p.h / 2 - y,
        d = Math.hypot(dx, dy) || 1;
      vx = (dx / d) * h.speed;
      vy = (dy / d) * h.speed;
    }
    if (h.at === "boss") x = b.x;
    Object.assign(h, { armed: true, dir: b.face, x, y, vx, vy, left: h.warn ?? 0, age: 0, cool: 0 });
  }
  reach(h) {
    return h.radius ? [h.x - h.radius, this.floor - h.h, 2 * h.radius, h.h] : [h.x - h.w / 2, h.y - h.h, h.w, h.h];
  }
  haunt(dt) {
    const p = this.s.p;
    for (const h of this.hazards) {
      if (!h.armed) {
        if ((h.delay -= dt) > 0) continue;
        this.arm(h);
      }
      if (h.left > 0) {
        h.left -= dt;
        if (h.left > 0) continue;
        if (h.shake) this.s.camera.shake = h.shake;
      }
      h.age += dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.cool -= dt;
      if (h.damage && !h.spent && h.cool <= 0 && overlap(this.reach(h), rect(p))) {
        if (h.tick) {
          // Fog burns without shoving.
          if (!this.s.god) hurt(this.s, p, h.damage, 0);
          h.cool = h.tick;
        } else h.spent = this.hit(h.damage, h.x - (h.vx || 0), h) && !h.lasting;
      }
      h.gone = h.age >= h.life || h.x < -80 || h.x > this.s.map.width + 80 || h.y > this.floor + 40;
    }
    this.hazards = this.hazards.filter((h) => !h.gone);
  }

  // ---- what clip markers do ----
  marker(e) {
    const s = this.s,
      b = this.boss,
      act = this.act,
      st = act.st;
    for (const h of st.cast?.[e.id] ?? []) this.cast(h);
    if (e.id === "grab" && st.grab) {
      if (!s.god && !s.p.immune && s.p.hp && overlap(this.area(st.grab), rect(s.p))) this.seize();
      return;
    }
    if (e.id === st.throwAt) return this.release(st.throw);
    const h = st.hits?.[e.id];
    if (!h) return;
    act.done.add(e.id);
    if (st.held) {
      // A held player cannot dodge; only God stops the blow.
      if (this.held) this.hit(h.damage, b.x, { unavoidable: true, push: 0 });
    } else if (overlap(this.area(h.box), rect(s.p))) this.hit(h.damage, b.x, h);
    if (h.shake) s.camera.shake = h.shake;
    const at = this.point(e.anchor);
    this.spark(at[0], at[1], this.phase === 3 ? "#ff4040" : "#e8d2ff");
  }

  seize() {
    const p = this.s.p;
    this.held = this.boss;
    Object.assign(p, { clip: null, hit: null, dash: 0, push: 0, vx: 0, vy: 0, ground: false });
    this.hold();
  }
  hold() {
    const p = this.s.p,
      [x, y] = this.point("grab_anchor");
    p.x = clamp(x, p.w / 2, this.s.map.width - p.w / 2);
    p.y = Math.min(this.floor, y + p.h * 0.5);
    p.vx = p.vy = 0;
    p.face = -this.boss.face;
  }
  // Always puts the player down on the floor, inside the arena.
  release(throwSpeed = 0) {
    if (!this.held) return;
    const p = this.s.p;
    this.held = null;
    p.x = clamp(p.x, p.w / 2, this.s.map.width - p.w / 2);
    Object.assign(p, {
      y: this.floor,
      vx: 0,
      vy: 0,
      push: this.boss.face * throwSpeed,
      ground: true,
      jumps: 0,
      immune: Math.max(p.immune || 0, throwSpeed ? this.s.cfg.immunity : 0),
    });
  }

  // ---- phases ----
  transition() {
    this.clear();
    const b = this.boss,
      next = this.phase + 1,
      t = this.cfg.transitions[next];
    this.act = { kind: "transition", next };
    b.hp = this.seen = this.floorOf(this.phase);
    b.untargetable = 1;
    this.face();
    this.play(t.clip, t.rate);
    if (t.bark) this.say(t.bark);
    if (t.shake) this.s.camera.shake = t.shake;
  }
  enterPhase(n) {
    const b = this.boss;
    this.phase = n;
    b.minHP = this.floorOf(n);
    b.untargetable = 0;
    this.last = null;
    if (n === 3) this.cool.ultimate = this.cfg.moves.ultimate.first;
    this.finish(0.3);
  }
  // F2 only: jump straight to a phase with full health for it.
  setPhase(n) {
    if (this.first && n > 2) return false;
    this.clear();
    this.dead = this.won = false;
    this.boss.hp = this.ceilingOf(n);
    const said = this.said;
    this.reset(n);
    this.said = said;
    this.cool.ultimate = this.cfg.moves.ultimate.first;
    this.finish(1);
    return true;
  }
  finish(recover) {
    this.release();
    this.act = null;
    this.rest = recover ?? this.cfg.rest[this.phase - 1];
    Object.assign(this.boss, { untargetable: 0, damageScale: 1, y: this.floor, vx: 0 });
    this.boss.states3d = this.gait(false);
    this.play(this.boss.states3d.idle);
    this.boss.anim3d.hold = false;
  }
  gait(far) {
    const g = this.cfg.gait[this.phase - 1];
    return { idle: g.idle, move: (far ? g.run : g.walk).clip };
  }

  perform(dt) {
    const a = this.act,
      b = this.boss;
    if (a.kind === "entry") return void (this.over && this.finish(0.3));
    if (a.kind === "transition") return void (this.over && this.enterPhase(a.next));
    if (a.kind === "stagger") return void (this.over && this.finish());
    const st = a.st;
    a.time += dt;
    this.aim(b.anim3d.time);
    this.drive();
    const height = st.lift ? this.height(st, a.time) : 0;
    b.y = this.floor - height;
    for (const [t, list] of st.every ?? [])
      if (a.time >= a.every) {
        a.every += t;
        for (const h of list) this.cast(h);
      }
    if (st.pull && !this.held) this.pull(st.pull);
    if (st.drain && this.drain(st.drain, dt)) return;
    // A stage with its own length ignores the clip's: loops need one, the ultimate is timed.
    if (st.seconds ? a.time < st.seconds : !this.over) return;
    const m = this.cfg.moves[a.id],
      next = m.stages[a.index + 1];
    if (next && (!next.held || this.held)) return this.stage(a.index + 1);
    const chain = this.ai && this.random() < this.cfg.chainChance[this.phase - 1] && this.followUp(m);
    this.finish(chain ? 0 : m.recover);
    if (chain) this.request(chain);
  }
  pull(speed) {
    const p = this.s.p,
      gap = this.boss.x - p.x;
    // Always weaker than a walk, so running away works.
    if (!this.s.god && Math.abs(gap) > 20) p.push = Math.sign(gap) * speed;
  }
  // Draws the player in; touching him feeds him. Enough damage breaks it.
  drain(d, dt) {
    const a = this.act,
      b = this.boss,
      p = this.s.p;
    if (a.taken >= d.interrupt) {
      this.act = { kind: "stagger" };
      b.damageScale = this.cfg.vulnerable;
      this.play("stagger");
      return true;
    }
    this.pull(d.pull);
    if ((a.cool -= dt) <= 0 && !this.s.god && p.hp && Math.abs(p.x - b.x) < d.reach && p.y > this.floor - d.height) {
      a.cool = d.tick;
      hurt(this.s, p, d.damage, 0);
      // He can never drink himself back into an earlier phase.
      b.hp = this.seen = Math.min(this.ceilingOf(this.phase), b.hp + d.heal);
      this.spark(b.x, b.y - 70, "#8affd0", 0.3, 9);
    }
    return false;
  }

  // ---- AI ----
  usable(id, gap) {
    const m = this.cfg.moves[id];
    return this.allowed(id) && m.weight > 0 && this.cool[id] <= 0 && gap >= m.range[0] && gap <= m.range[1];
  }
  followUp(m) {
    const gap = Math.abs(this.s.p.x - this.boss.x),
      list = (m.chain ?? []).filter((id) => this.usable(id, gap));
    return list[Math.floor(this.random() * list.length)];
  }
  choose() {
    const gap = Math.abs(this.s.p.x - this.boss.x);
    if (this.phase === 3 && this.usable("ultimate", gap)) return "ultimate";
    const list = Object.entries(this.cfg.moves).filter(([id]) => id !== this.last && this.usable(id, gap));
    let roll = this.random() * list.reduce((n, [, m]) => n + m.weight, 0);
    return list.find(([, m]) => (roll -= m.weight) <= 0)?.[0] ?? null;
  }
  roam(dt) {
    const b = this.boss,
      g = this.cfg.gait[this.phase - 1],
      p = this.s.p;
    this.turning = (p.x - b.x) * b.face < 0 ? this.turning + dt : 0;
    if (this.turning >= this.cfg.turnDelay) this.face();
    const gap = Math.abs(p.x - b.x),
      far = gap > g.run.beyond,
      pace = far ? g.run : g.walk;
    b.states3d = this.gait(far);
    b.anim3d.hold = !this.ai;
    b.anim3d.speed = 1;
    if (!this.ai) return;
    if (gap > g.stop) {
      b.vx = Math.sign(p.x - b.x) * pace.speed;
      // Playback follows the ground speed, so the feet do not slide.
      b.anim3d.speed = pace.speed / pace.native;
    }
    this.quiet += dt;
    if ((this.rest -= dt) > 0) return;
    // After a long silence a repeat is better than standing still.
    if (this.quiet > 1.5) this.last = null;
    const id = this.choose();
    if (id) this.request(id);
    else this.rest = 0.1;
  }

  // The first meeting ends at his threshold or at the player's fall: no death, no reward.
  conclude() {
    this.won = true;
    this.boss.hp = 0;
    const p = this.s.p;
    if (!p.hp) p.hp = this.testing ? p.max : 1;
    if (this.s.story) this.s.story.holdDeath = false;
    this.stop();
  }
  die(dt) {
    const s = this.s,
      b = this.boss;
    if (!this.dead) {
      this.dead = true;
      this.clear();
      b.untargetable = 1;
      this.play("defeated_kneel");
      this.say("defeat");
    }
    advance3d(s.data, b, dt);
    if (this.won || !this.over || (this.line && this.line.time > 0.2)) return;
    this.won = true;
    s.p.souls += s.data.types[b.type]?.loot ?? 0;
    s.camera.zoom = this.zoom;
  }

  update(dt) {
    const s = this.s,
      p = s.p,
      b = this.boss;
    if (this.loading) return;
    // A fallen player respawns through the world, which calls stop().
    if (!p.hp) return this.first ? this.conclude() : this.release();
    tick(b, dt);
    this.clock += dt;
    if (this.line && (this.line.time -= dt) <= 0) this.line = null;
    if (!b.hp) return this.die(dt);
    const taken = Math.max(0, this.seen - b.hp);
    this.seen = b.hp;
    if (this.first && this.phase === 2 && b.hp <= this.floorOf(2)) return this.conclude();
    if (this.phase < (this.first ? 2 : 3) && b.hp <= this.floorOf(this.phase) && this.act?.kind !== "transition") this.transition();
    // Now and then he mocks a player who has not managed to hurt him for a while.
    if (this.phase === 1 && this.clock > this.cfg.tauntAfter && !this.act) this.say("taunt");
    for (const id in this.cool) this.cool[id] -= dt;
    b.vx = 0;
    if (this.act) {
      if (this.act.kind === "move") this.act.taken += taken;
      this.perform(dt);
    } else this.roam(dt);
    this.haunt(dt);
    const drift = b.vx,
      y = b.y;
    move(b, s.map, dt, 0);
    b.y = y;
    b.x = this.inArena(b.x);
    b.vx = drift;
    advance3d(s.data, b, dt, (e) => this.act?.kind === "move" && this.marker(e));
    if (this.held) this.hold();
    if (s.effects.length > 40) s.effects.splice(0, s.effects.length - 40);
    if (!p.hp && this.first) this.conclude();
  }

  // ---- drawing ----
  visible(t) {
    return !this.loading && !t.gone;
  }
  draw(ctx, t) {
    if (this.phase === 3 && t.hp) drawAura(ctx, this.clock);
    return draw3d(ctx, t, this.s.data);
  }
  // The floor shows the area the next blow will test.
  warnings() {
    const a = this.act;
    if (a?.kind !== "move" || !this.boss.hp) return [];
    const t = this.boss.anim3d.time;
    if (a.st.grab) return this.held || t > this.marked("grab") ? [] : [this.area(a.st.grab)];
    if (a.st.held) return [];
    const next = this.clips[this.clip]?.events.find((e) => e.time >= t && a.st.hits?.[e.id]);
    return next && (next.time - t) / this.rate < 0.7 ? [this.area(a.st.hits[next.id].box)] : [];
  }
  marked(id) {
    return this.clips[this.clip].events.find((e) => e.id === id)?.time ?? 0;
  }
  drawOverlay(c) {
    const b = this.boss,
      floor = this.floor;
    c.save();
    c.globalAlpha = 0.35 + 0.2 * Math.sin(this.clock * 14);
    c.fillStyle = "#ff4a4a";
    for (const [x, , w] of this.warnings()) c.fillRect(x, floor - 4, w, 4);
    c.globalAlpha = 1;
    for (const h of this.hazards) if (h.armed) drawHazard(c, h, floor, this.clock);
    if (this.act?.st?.drain && b.hp) {
      // The threads that pull at the player.
      c.strokeStyle = "#8affd0";
      c.lineWidth = 1.5;
      const p = this.s.p,
        [x, y] = this.point("soul_origin");
      for (let i = -1; i <= 1; i++) {
        c.globalAlpha = 0.6;
        c.beginPath();
        c.moveTo(p.x, p.y - p.h / 2 + i * 8);
        c.quadraticCurveTo((p.x + x) / 2, y - 30 + 20 * Math.sin(this.clock * 9 + i * 2), x, y);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    if (b.hp && b.damageScale > 1) {
      c.fillStyle = "#ffe08a";
      c.font = "bold 12px Georgia";
      c.textAlign = "center";
      c.fillText("Savunmasız", b.x, b.y - 130);
    }
    if (this.debug) {
      c.lineWidth = 1;
      c.strokeStyle = "#74ffb1";
      c.strokeRect(...rect(b));
      c.strokeStyle = "#ff5540";
      const a = this.act;
      for (const h of Object.values(a?.st?.hits ?? {})) if (h.box) c.strokeRect(...this.area(h.box));
      if (a?.st?.grab) c.strokeRect(...this.area(a.st.grab));
      for (const h of this.hazards) if (h.armed) c.strokeRect(...this.reach(h));
      c.fillStyle = "#ffcc63";
      for (const name of Object.keys(this.s.data.rig3d[b.rig3d].anchors)) {
        const at = this.anchor(name);
        if (at) c.fillRect(at[0] - 1.5, at[1] - 1.5, 3, 3);
      }
      c.fillStyle = "#fff0db";
      c.font = "9px system-ui";
      c.textAlign = "center";
      c.fillText(this.status, b.x, floor + 14);
    }
    c.restore();
  }
  get status() {
    const a = this.act;
    return "Faz " + this.phase + " · " + (a?.id ?? a?.kind ?? "takip") + " · " + (this.clip ?? "-") + " " + (this.boss.anim3d?.time.toFixed(2) ?? "");
  }
  drawHud(c, width, mixer) {
    if (this.loading) {
      c.fillStyle = "#050409";
      c.fillRect(0, 0, width, 540);
      c.fillStyle = "#f7e3c4";
      c.font = "22px Georgia";
      c.textAlign = "center";
      c.fillText(this.failed ? "Daelish modeli yüklenemedi. Sayfayı yenileyin." : "Petyr Daelish yükleniyor…", width / 2, 270);
      return;
    }
    // A voice file plays once it exists in the project; until then the subtitle stands alone.
    if (this.voice && mixer) {
      mixer.play(this.voice, "dialogue");
      this.voice = null;
    }
    if (!this.line) return;
    c.font = "19px Georgia";
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = "#0b0810e0";
    c.strokeText(this.line.textTr, width / 2, 450, width - 40);
    c.fillStyle = "#ffd9d0";
    c.fillText(this.line.textTr, width / 2, 450, width - 40);
  }
}
