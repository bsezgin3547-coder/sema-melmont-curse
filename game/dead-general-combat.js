// The Dead General (story id: Radanan). Numbers come from the arena's "encounter" record.
// Phase 1 two axes, phase 2 bare hands while the axes fight alone, phase 3 a timed rage he
// cannot be hurt in; the fight is won when he falls after it. It only reads where the
// player is, never what is pressed. A move is a list of clip stages; clip markers decide
// when a blow lands.
import { body, clamp, move, overlap, rect } from "../engine/core.js";
import { hurt, tick } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { preload3d, play3d, advance3d, draw3d, anchor3d } from "../engine/rig3d.js";
import { Axes } from "./dead-general-axes.js";

// A story map names the arena whose numbers it borrows and overrides only what differs.
const settings = (s, map) => {
  const own = s.data.maps[map].encounter;
  return structuredClone(own.preset ? { ...settings(s, own.preset), ...own } : own);
};
const sides = ["left", "right"];

export function startEncounter(s, map = "dead_general.test", { testing = true, anchor } = {}) {
  const c = settings(s, map);
  // Old saves can still hold the placeholder enemy this fight replaced.
  for (const rows of Object.values(s.story?.live ?? {}))
    rows.forEach((row, i) => row?.[0] === c.boss && (rows[i] = null));
  enter(s, map);
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.p.mana = 100;
  s.encounter = new DeadGeneral(s, anchor ?? anchor3d);
  // All three models are loaded and warmed up before anyone may move.
  if (!anchor) s.encounter.load();
  return s.encounter;
}

export class DeadGeneral {
  ai = true;
  debug = false;
  loading = false;
  failed = false;
  held = null;
  clock = 0;

  constructor(s, anchor) {
    this.s = s;
    this.anchorAt = anchor;
    const c = (this.cfg = settings(s, s.id));
    this.floor = s.map.solid[0][1];
    this.seed = c.seed;
    this.boss = {
      ...body(c.bossX, this.floor, ...c.body),
      role: "enemy",
      type: c.boss,
      rig3d: c.rig3d,
      name: c.name,
      size: c.size,
      hp: c.hp,
      max: c.hp,
      encounterPart: true,
      sight: s.map.width,
      age: 0,
      face: -1,
      color: "#3a4c6b",
      hidden3d: [],
      // Asked by the combat system when a blow actually reaches him.
      damageBlocked: () => this.parry(),
    };
    s.actors.push(this.boss);
    this.axes = new Axes(this);
    this.zoom = s.camera.zoom;
    s.camera.zoom = c.zoom;
    this.reset(1);
    this.enterStage();
  }

  get half() {
    return Math.round(this.boss.max * this.cfg.threshold);
  }
  reset(phase) {
    this.phase = phase;
    this.act = null;
    this.rest = 0.8;
    this.last = null;
    this.quiet = 0;
    this.turning = 0;
    this.flinch = 0;
    this.taken = 0;
    this.contact = false;
    this.rage = 0;
    this.cool = {};
    for (const [id, m] of Object.entries(this.cfg.moves)) this.cool[id] = m.first ?? 0;
    // No blow, however large, goes past the threshold or kills him outright.
    this.boss.minHP = phase === 1 ? this.half : 1;
    this.seen = this.boss.hp;
  }
  enterStage() {
    this.boss.untargetable = 1;
    this.act = { kind: "entry" };
    this.face();
    this.play(this.cfg.entry.clip, this.cfg.entry.rate);
  }

  load() {
    this.loading = true;
    this.failed = false;
    const ids = [this.cfg.rig3d, ...sides.map((side) => this.cfg.axeRigs[side])];
    preload3d(this.s.data, ids).finally(() => {
      // A model that did not arrive has no anchors: the fight waits instead of starting blind.
      const ready =
        this.anchor("chest") &&
        sides.every((side) => this.anchorAt(this.s.data, { rig3d: this.cfg.axeRigs[side], x: 0, y: 0, face: 1 }, "axe_tip"));
      if (ready) this.loading = false;
      else this.failed = true;
    });
  }
  // While loading, or while the player is in his grip, the game ignores the player's input.
  get captor() {
    return this.loading ? this : this.held;
  }
  // A story step only counts the fight as won once he has finished falling.
  get defeated() {
    return !this.boss.hp && !!(this.won || this.stopped);
  }
  random() {
    let t = (this.seed = (this.seed + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Lets go of the player and ends whatever was running.
  clear() {
    this.release();
    this.act = null;
    this.axes.calm();
    Object.assign(this.boss, { y: this.floor, vx: 0, push: 0, untargetable: 0, damageScale: 1 });
    this.s.effects.length = 0;
    this.s.shots = this.s.shots.filter((a) => a.ally);
    this.s.camera.shake = 0;
  }
  stop() {
    // A fight left during the rage is not a victory, even with an empty health bar.
    if (this.zeroed && !this.won) this.boss.hp = 1;
    this.stopped = true;
    this.clear();
    this.axes.remove();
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
  // "chain" lets the clip hand over to its own "next" clip, as the fall does.
  play(clip, rate = 1, chain = false) {
    play3d(this.s.data, this.boss, clip);
    Object.assign(this.boss.anim3d, { speed: rate, time: 0, next: chain ? undefined : false });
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

  // ---- moves ----
  allowed(id) {
    return !!this.cfg.moves[id]?.phases.includes(this.phase);
  }
  request(id) {
    if (!this.allowed(id) || this.act || this.won || this.loading) return false;
    const m = this.cfg.moves[id];
    this.act = { kind: "move", id, caught: false };
    this.cool[id] = m.cooldown;
    this.last = id;
    this.quiet = 0;
    this.stage(0);
    return true;
  }
  get rate() {
    return (this.act.st.rate ?? 1) * (this.phase === 3 ? this.cfg.fury : 1);
  }
  stage(index) {
    const act = this.act,
      p = this.s.p,
      st = this.cfg.moves[act.id].stages[index];
    Object.assign(act, { index, st, time: 0, aimed: new Set(), vel: new Map(), swept: false });
    // A leap is aimed at the floor or the platform the player stands on.
    if (st.rise) Object.assign(act, { ground: p.ground ? p.y : this.floor, from: this.boss.y });
    this.aim(0);
    this.play(st.clip, this.rate);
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
  // "stop" closes in on the player; "step" is a fixed distance along his facing.
  drive() {
    const act = this.act,
      b = this.boss,
      t = b.anim3d.time;
    b.vx = 0;
    for (const [i, m] of (act.st.moves ?? []).entries()) {
      const [from, to] = m.at;
      if (t < from || t >= to) continue;
      if (!act.vel.has(i)) {
        const seconds = Math.max(0.05, (to - t) / this.rate);
        if (m.step !== undefined) act.vel.set(i, (b.face * m.step) / seconds);
        else {
          const px = this.s.p.x,
            side = Math.sign(px - b.x) || b.face,
            goal = this.inArena(px - side * m.stop);
          act.vel.set(i, clamp((goal - b.x) / seconds, -m.speed, m.speed));
        }
      }
      b.vx = act.vel.get(i);
    }
  }
  height(st) {
    const k = st.lift,
      t = this.boss.anim3d.time;
    if (!k) return 0;
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (t <= k[i][0]) return k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (t - k[i - 1][0])) / (k[i][0] - k[i - 1][0]);
    return k.at(-1)[1];
  }
  area([x0, x1, top], x = this.boss.x, face = this.boss.face) {
    return [face > 0 ? x + x0 : x - x1, this.boss.y - top, x1 - x0, top];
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
  spark(x, y, color = "#8fd4ff", life = 0.2, radius = 7) {
    this.s.effects.push({ x, y, color, life, radius });
  }
  // A raised guard answers the blow that reaches it from the front.
  parry() {
    const st = this.act?.st,
      b = this.boss;
    if (!st?.guard || (this.s.p.x - b.x) * b.face < 0) return false;
    this.contact = true;
    this.spark(b.x + b.face * 34, b.y - 70, "#fff2b0", 0.18, 10);
    return true;
  }

  // ---- what clip markers do ----
  marker(e) {
    const act = this.act;
    // The axes leave his hands whenever the transition clip says so.
    if (e.id.startsWith("release_")) return this.axes.release(e.id.slice(8));
    if (e.id === "rage_start" || e.id === "roar_start" || e.id === "fists_clash") this.s.camera.shake = 10;
    if (act?.kind !== "move") return;
    const s = this.s,
      b = this.boss,
      st = act.st;
    if (e.id === "grab_contact" && st.grab) {
      // Only a real touch catches, and a dash slips through.
      if (!s.god && !(s.p.immune > 0) && s.p.hp && overlap(this.area(st.grab), rect(s.p))) this.seize();
      return;
    }
    if (e.id === st.throwAt) return this.release(st.throw);
    const h = st.hits?.[e.id];
    if (!h) return;
    // A held player cannot dodge; only God stops the blow.
    if (this.held) this.hit(h.damage, b.x, { unavoidable: true, push: 0 });
    else if (h.box && overlap(this.area(h.box), rect(s.p))) this.hit(h.damage, b.x, h);
    if (h.shake) s.camera.shake = h.shake;
    const at = this.point(e.anchor);
    this.spark(at[0], at[1], this.phase === 3 ? "#ff4040" : "#8fd4ff");
  }

  seize() {
    const p = this.s.p;
    this.act.caught = true;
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
      immune: Math.max(p.immune || 0, this.s.cfg.immunity),
    });
  }

  // ---- phases ----
  // I → II: he lets the axes go.
  transition() {
    this.clear();
    const b = this.boss;
    this.act = { kind: "transition" };
    b.hp = this.seen = this.half;
    b.untargetable = 1;
    this.face();
    this.play("phase2_transition");
  }
  // 0 HP: no death yet. He kneels, rises and cannot be hurt again.
  enrage() {
    this.clear();
    const b = this.boss;
    this.phase = 3;
    this.zeroed = true;
    this.rage = this.cfg.rageSeconds;
    this.act = { kind: "enrage" };
    b.hp = this.seen = 0;
    b.minHP = 0;
    b.untargetable = 1;
    b.barStays = true;
    // The axes rage with him, but not before he is on his feet again.
    for (const a of this.axes.list) a.delay = this.axes.wait();
    this.face();
    this.play("rage_transition");
  }
  // The time is up: nothing hurts any more and he falls.
  fall() {
    this.clear();
    this.rage = 0;
    this.act = { kind: "fall" };
    this.boss.untargetable = 1;
    this.axes.drop();
    this.play("rage_exhaustion", 1, true);
  }
  win() {
    const s = this.s,
      b = this.boss;
    this.won = true;
    this.act = null;
    b.barStays = false;
    s.p.souls += s.data.types[b.type]?.loot ?? 0;
    s.events.push({ kind: "kill", target: b.type });
    s.camera.zoom = this.zoom;
  }
  // F2 only: jump straight to a phase.
  setPhase(n) {
    if (this.loading) return false;
    this.clear();
    this.axes.remove();
    this.won = this.zeroed = false;
    const b = this.boss;
    b.barStays = false;
    b.hp = n === 1 ? b.max : this.half;
    this.reset(n === 1 ? 1 : 2);
    if (n > 1) sides.forEach((side) => this.axes.release(side));
    if (n === 3) this.enrage();
    else this.finish(1);
    return true;
  }
  finish(recover) {
    this.release();
    this.act = null;
    this.contact = false;
    this.rest = recover ?? this.cfg.rest[this.phase - 1];
    Object.assign(this.boss, { untargetable: this.phase === 3 ? 1 : 0, damageScale: 1, vx: 0 });
    this.boss.states3d = this.gait();
    this.play(this.boss.states3d.idle);
    this.boss.anim3d.hold = false;
  }
  gait(tier) {
    const g = this.cfg.gait[this.phase - 1];
    return { idle: g.idle, move: (tier ?? g.tiers[0]).clip };
  }

  perform(dt) {
    const a = this.act,
      b = this.boss;
    if (a.kind === "entry") return void (this.over && this.finish(0.2));
    if (a.kind === "turn" || a.kind === "flinch") return void (this.over && this.finish(a.rest));
    if (a.kind === "stagger") return void (this.over && this.finish());
    if (a.kind === "transition") {
      if (!this.over) return;
      // Should a marker have been missed, the axes still leave his hands.
      sides.forEach((side) => this.axes.release(side));
      this.reset(2);
      return this.finish(0.3);
    }
    if (a.kind === "enrage") return void (this.over && this.finish(0));
    if (a.kind === "fall") {
      if (this.clip === "death_collapse" && this.over) this.win();
      return;
    }
    const st = a.st;
    a.time += dt;
    this.aim(b.anim3d.time);
    this.drive();
    let ground = this.floor;
    if (st.perch) ground = a.ground ?? this.floor;
    if (st.rise) ground = a.from + (a.ground - a.from) * Math.min(1, b.anim3d.time / this.clips[st.clip].duration);
    if (st.rise || st.perch) b.y = ground - this.height(st);
    const c = st.contact,
      t = b.anim3d.time;
    if (c && !a.swept && t >= c.at[0] && t <= c.at[1] && overlap(this.area(c.box), rect(this.s.p)))
      a.swept = this.hit(c.damage, b.x, c);
    if (st.guard && this.contact && a.id === "block") {
      this.act = null;
      this.contact = false;
      return void this.request("counter");
    }
    // A stage with its own length ignores the clip's: loops need one.
    if (st.seconds ? a.time < st.seconds : !this.over) return;
    this.next();
  }
  // Grab stages branch on whether he actually caught the player.
  next() {
    const a = this.act,
      m = this.cfg.moves[a.id];
    if (this.held && !this.cfg.moves[a.id].stages.slice(a.index + 1).some((st) => st.when === "caught")) this.release(a.st.throw);
    for (let i = a.index + 1; i < m.stages.length; i++) {
      const when = m.stages[i].when;
      if (!when || (when === "caught") === a.caught) return this.stage(i);
    }
    const chain = this.ai && this.random() < this.cfg.chainChance[this.phase - 1] && this.followUp(m);
    this.finish(chain ? 0 : m.recover);
    if (chain) this.request(chain);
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
    const list = Object.entries(this.cfg.moves).filter(([id]) => id !== this.last && this.usable(id, gap));
    let roll = this.random() * list.reduce((n, [, m]) => n + m.weight, 0);
    return list.find(([, m]) => (roll -= m.weight) <= 0)?.[0] ?? null;
  }
  roam(dt) {
    const b = this.boss,
      g = this.cfg.gait[this.phase - 1],
      p = this.s.p,
      gap = Math.abs(p.x - b.x);
    this.turning = (p.x - b.x) * b.face < 0 ? this.turning + dt : 0;
    if (this.turning >= this.cfg.turnDelay) {
      this.turning = 0;
      this.face();
      // With the axes in hand the turn is a clip of its own; it starts facing backwards.
      if (this.phase === 1 && this.ai) {
        this.act = { kind: "turn", rest: this.rest };
        return this.play("turn", 1.4);
      }
    }
    const tier = g.tiers.findLast((t) => gap > t.beyond) ?? g.tiers[0];
    b.states3d = this.gait(tier);
    b.anim3d.hold = !this.ai;
    b.anim3d.speed = 1;
    if (!this.ai) return;
    if (gap > g.stop) {
      b.vx = Math.sign(p.x - b.x) * tier.speed;
      // Playback follows the ground speed, so the feet do not slide.
      b.anim3d.speed = tier.speed / tier.native;
    }
    this.quiet += dt;
    if ((this.rest -= dt) > 0) return;
    // After a long silence a repeat is better than standing still.
    if (this.quiet > 1.5) this.last = null;
    const id = this.choose();
    if (id) this.request(id);
    else this.rest = 0.1;
  }
  // Enough damage in a short time staggers him; a lone blow only makes him flinch.
  react(damage, dt) {
    this.flinch -= dt;
    this.taken = Math.max(0, this.taken - (this.cfg.poise / 8) * dt) + damage;
    if (!damage || this.phase === 3) return;
    const a = this.act,
      bare = this.phase === 2 ? "unarmed_" : "";
    // A catch in progress is never interrupted.
    if (a?.kind && a.kind !== "move" && a.kind !== "turn") return;
    if (a?.id?.includes("grab")) return;
    if (this.taken >= this.cfg.poise) {
      this.taken = 0;
      this.act = { kind: "stagger" };
      Object.assign(this.boss, { damageScale: this.cfg.vulnerable, y: this.floor, vx: 0 });
      this.play(bare + "stagger");
    } else if (!a && this.flinch <= 0) {
      this.flinch = this.cfg.flinchEvery;
      this.act = { kind: "flinch", rest: 0.1 };
      this.play(bare + "hurt");
    }
  }

  update(dt) {
    const s = this.s,
      p = s.p,
      b = this.boss;
    if (this.loading) return;
    // A fallen player respawns through the world, which calls stop().
    if (!p.hp && !this.won) return this.release();
    tick(b, dt);
    this.clock += dt;
    if (!this.won) {
      const damage = Math.max(0, this.seen - b.hp);
      this.seen = b.hp;
      if (this.phase === 1 && b.hp <= this.half && this.act?.kind !== "transition") this.transition();
      else if (this.phase === 2 && b.hp <= 1) this.enrage();
      else this.react(damage, dt);
      // The clock is the simulation's: it stands still while the game is paused.
      if (this.phase === 3 && this.act?.kind !== "enrage" && this.rage > 0 && (this.rage -= dt) <= 1e-9) this.fall();
    }
    for (const id in this.cool) this.cool[id] -= dt;
    b.vx = 0;
    if (this.act) this.perform(dt);
    else if (!this.won) this.roam(dt);
    // Back down after a leap onto a platform.
    if (!(this.act?.st?.rise || this.act?.st?.perch)) b.y = Math.min(this.floor, b.y + 520 * dt);
    const drift = b.vx,
      y = b.y;
    move(b, s.map, dt, 0);
    b.y = y;
    b.x = this.inArena(b.x);
    b.vx = drift;
    if (!this.won) advance3d(s.data, b, dt, (e) => this.marker(e));
    const grabbing = !!this.held || !!this.act?.id?.includes("grab"),
      angry = !this.act || this.act.kind === "move" || this.act.kind === "flinch" || this.act.kind === "stagger";
    this.axes.update(dt, angry && !grabbing, this.ai);
    if (this.held) this.hold();
    if (s.effects.length > 40) s.effects.splice(0, s.effects.length - 40);
  }

  // ---- drawing ----
  visible(t) {
    return !this.loading && !t.gone;
  }
  draw(ctx, t) {
    if (t.kind === "axe") {
      // The game has mirrored the canvas by the actor's facing; rotate in world terms.
      ctx.scale(t.face, 1);
      ctx.rotate(t.angle);
      ctx.scale(t.face, 1);
      return draw3d(ctx, t, this.s.data);
    }
    // The rage glow is painted behind him; the model itself is not changed.
    if (this.phase === 3 && this.rage > 0) {
      const glow = ctx.createRadialGradient(0, -55, 8, 0, -55, 85),
        pulse = 0.35 + 0.15 * Math.sin(this.clock * 9);
      glow.addColorStop(0, "rgba(120,200,255," + pulse + ")");
      glow.addColorStop(0.55, "rgba(255,60,40," + pulse * 0.6 + ")");
      glow.addColorStop(1, "rgba(255,60,40,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-90, -145, 180, 180);
    }
    return draw3d(ctx, t, this.s.data);
  }
  // The floor shows the area the next blow will test.
  warnings() {
    const a = this.act;
    if (a?.kind !== "move" || this.held) return [];
    const st = a.st,
      t = this.boss.anim3d.time,
      marked = (id) => this.clips[this.clip].events.find((e) => e.id === id)?.time ?? 0;
    if (st.grab) return t <= marked("grab_contact") ? [this.area(st.grab)] : [];
    if (st.contact) return t <= st.contact.at[1] ? [this.area(st.contact.box)] : [];
    const next = this.clips[this.clip].events.find((e) => e.time >= t && st.hits?.[e.id]?.box);
    return next && (next.time - t) / this.rate < 0.7 ? [this.area(st.hits[next.id].box)] : [];
  }
  drawOverlay(c) {
    if (this.loading) return;
    const b = this.boss;
    c.save();
    c.globalAlpha = 0.35 + 0.2 * Math.sin(this.clock * 14);
    c.fillStyle = "#ff4a4a";
    for (const [x, y, w, h] of this.warnings()) c.fillRect(x, y + h - 4, w, 4);
    c.globalAlpha = 1;
    this.axes.draw(c);
    if (b.hp && b.damageScale > 1) {
      c.fillStyle = "#ffe08a";
      c.font = "bold 12px Georgia";
      c.textAlign = "center";
      c.fillText("Savunmasız", b.x, b.y - 130);
    }
    if (this.debug) this.drawDebug(c);
    c.restore();
  }
  drawDebug(c) {
    const b = this.boss,
      st = this.act?.st;
    c.lineWidth = 1;
    c.strokeStyle = "#74ffb1";
    c.strokeRect(...rect(b));
    c.strokeStyle = "#ff5540";
    for (const h of Object.values(st?.hits ?? {})) if (h.box) c.strokeRect(...this.area(h.box));
    for (const box of [st?.grab, st?.contact?.box]) if (box) c.strokeRect(...this.area(box));
    const r = this.cfg.axes.radius;
    for (const a of this.axes.list) c.strokeRect(a.x - r, a.y - r, 2 * r, 2 * r);
    c.fillStyle = "#ffcc63";
    for (const name of Object.keys(this.s.data.rig3d[b.rig3d].anchors)) {
      const at = this.anchor(name);
      if (at) c.fillRect(at[0] - 1.5, at[1] - 1.5, 3, 3);
    }
    c.fillStyle = "#fff0db";
    c.font = "9px system-ui";
    c.textAlign = "center";
    c.fillText(this.status, b.x, this.floor + 14);
  }
  get status() {
    const a = this.act;
    return "Faz " + this.phase + " · " + (a?.id ?? a?.kind ?? "takip") + " · " + (this.clip ?? "-") + " " + (this.boss.anim3d?.time.toFixed(2) ?? "");
  }
  drawHud(c, width) {
    c.textAlign = "center";
    if (this.loading) {
      c.fillStyle = "#050409";
      c.fillRect(0, 0, width, 540);
      c.fillStyle = "#f7e3c4";
      c.font = "22px Georgia";
      c.fillText(this.failed ? "Ölü General modelleri yüklenemedi. Sayfayı yenileyin." : "Ölü General yükleniyor…", width / 2, 270);
      return;
    }
    if (this.phase !== 3 || this.won || this.rage <= 0) return;
    // Under the empty health bar.
    c.font = "bold 20px Georgia";
    c.lineWidth = 4;
    c.strokeStyle = "#0b0810e0";
    const text = "Hayatta kal · " + Math.ceil(this.rage) + " sn";
    c.strokeText(text, width / 2, 58);
    c.fillStyle = "#ff8a72";
    c.fillText(text, width / 2, 58);
  }
}
