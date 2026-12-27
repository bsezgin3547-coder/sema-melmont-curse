// Nalenia, two phases. Every number comes from the arena's "encounter" record.
// An attack is a list of clip stages; clip markers decide when a blow lands.
import { body, clamp, move, overlap, rect } from "../engine/core.js";
import { hurt, tick } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { preload3d, play3d, advance3d, draw3d, anchor3d } from "../engine/rig3d.js";

// A story map names the arena whose numbers it borrows and overrides only what differs.
const settings = (s, map) => {
  const own = s.data.maps[map].encounter;
  return structuredClone({ ...s.data.maps[own.preset]?.encounter, ...own });
};

export function startEncounter(s, map = "nalenia.test", { testing = true, anchor } = {}) {
  const type = settings(s, map).boss;
  // Old chapter-eight saves can still hold the placeholder enemy this fight replaced.
  for (const rows of Object.values(s.story?.live ?? {}))
    rows.forEach((row, i) => row?.[0] === type && (rows[i] = null));
  enter(s, map);
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.p.mana = 100;
  s.encounter = new Nalenia(s, anchor ?? anchor3d);
  // Both forms are loaded and warmed up before anyone may move.
  if (!anchor) s.encounter.load();
  return s.encounter;
}

export class Nalenia {
  ai = true;
  debug = false;
  loading = false;
  held = null;
  phase = 1;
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
      rig3d: c.phase1.rig3d,
      name: c.name,
      size: c.size,
      hp: c.phase1.hp,
      max: c.phase1.hp,
      minHP: 1, // the first bar cannot kill her
      encounterPart: true,
      sight: s.map.width,
      age: 0,
      face: -1,
      color: "#d86a5a",
    };
    s.actors.push(this.boss);
    this.zoom = s.camera.zoom;
    s.camera.zoom = c.zoom;
    this.reset();
  }
  reset() {
    this.act = null;
    this.zones = [];
    this.phantoms = [];
    this.flash = 0;
    this.rest = 1;
    this.turn = 0;
    this.last = null;
    this.quiet = 0;
    this.hurtRest = 0;
    this.seen = this.boss.hp;
    this.cool = {};
    for (const [id, a] of Object.entries(this.set.attacks)) this.cool[id] = a.first ?? 0;
  }
  load() {
    this.loading = true;
    preload3d(this.s.data, [this.cfg.phase1.rig3d, this.cfg.phase2.rig3d]).finally(() => (this.loading = false));
  }
  // While loading, or while the player is in her grip, the game ignores the player's input.
  get captor() {
    return this.loading ? this : this.held;
  }
  get set() {
    return this.phase === 2 ? this.cfg.phase2 : this.cfg.phase1;
  }
  // A story step only counts the fight as won once the death clip has finished.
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
    this.zones = [];
    this.phantoms = [];
    const b = this.boss;
    Object.assign(b, { y: this.floor, vx: 0, push: 0, untargetable: 0, damageScale: 1 });
    this.s.effects.length = 0;
    this.s.areas = this.s.areas.filter((a) => a.ally);
    this.s.shots = this.s.shots.filter((a) => a.ally);
    this.s.camera.shake = 0;
  }
  stop() {
    this.stopped = true;
    this.clear();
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
  play(clip, rate = 1, from = 0) {
    play3d(this.s.data, this.boss, clip);
    Object.assign(this.boss.anim3d, { speed: rate, time: from, next: false });
  }
  // Anchors only place effects and the held player, so a missing model never stalls the fight.
  anchor(name) {
    const b = this.boss;
    return this.anchorAt(this.s.data, b, name) ?? [b.x + b.face * 36, b.y - 52];
  }
  face(x = this.s.p.x) {
    this.boss.face = x < this.boss.x ? -1 : 1;
  }

  // ---- attacks ----
  request(id) {
    const a = this.set.attacks[id],
      b = this.boss;
    if (!a || this.act || !b.hp || this.loading) return false;
    this.act = { kind: "attack", id, index: -1 };
    this.cool[id] = a.cooldown;
    this.last = id;
    this.quiet = 0;
    this.stage(0);
    return true;
  }
  stage(index) {
    const act = this.act,
      st = this.set.attacks[act.id].stages[index];
    Object.assign(act, { index, st, done: new Set(), aimed: new Set(), vel: new Map() });
    this.aim(0);
    this.play(st.clip, st.rate);
  }
  // She turns only at the listed moments of a clip: never a free-running homing attack.
  aim(time) {
    const act = this.act;
    for (const at of [...(act.st.aim ?? []), ...(act.st.aimLate ?? [])])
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
        const seconds = Math.max(0.05, (to - t) / act.st.rate);
        let v = -b.face * m.speed;
        if (m.to !== "back") {
          const px = this.s.p.x,
            side = Math.sign(px - b.x) || b.face,
            goal = clamp(px + side * (m.to === "past" ? m.stop : -m.stop), this.cfg.margin, this.s.map.width - this.cfg.margin);
          v = clamp((goal - b.x) / seconds, -m.speed, m.speed);
        }
        act.vel.set(i, v);
      }
      b.vx = act.vel.get(i);
    }
  }
  height(st, t) {
    const k = st.lift;
    if (!k || t <= k[0][0]) return k?.[0][1] ?? 0;
    for (let i = 1; i < k.length; i++)
      if (t <= k[i][0]) return k[i - 1][1] + ((k[i][1] - k[i - 1][1]) * (t - k[i - 1][0])) / (k[i][0] - k[i - 1][0]);
    return k.at(-1)[1];
  }
  area([x0, x1, top], x = this.boss.x, face = this.boss.face) {
    return [face > 0 ? x + x0 : x - x1, this.floor - top, x1 - x0, top];
  }
  blow(id) {
    const st = this.act?.st;
    return st?.hits?.[id] ?? (id.startsWith("hit") ? st?.hit : null);
  }

  // Damage that lands heals her; a dodge, God mode or a miss does not.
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
    const steal = this.cfg.lifesteal;
    if (steal.enabled && this.boss.hp) this.heal(steal.perHit);
    return true;
  }
  heal(amount) {
    const b = this.boss;
    b.hp = this.seen = Math.min(b.max, b.hp + amount);
    this.spark(b.x, b.y - 60, "#ff5d73", 0.3, 9);
  }
  spark(x, y, color = "#ffd0a0", life = 0.18, radius = 7) {
    this.s.effects.push({ x, y, color, life, radius });
  }

  marker(e) {
    const s = this.s,
      p = s.p,
      b = this.boss,
      act = this.act;
    if (act.kind !== "attack") {
      if (e.id === "roar_start") s.camera.shake = 9;
      return;
    }
    const st = act.st;
    if (e.id === "vulnerable_start") return void (b.damageScale = this.cfg.vulnerable);
    if (e.id === "vulnerable_end") return void (b.damageScale = 1);
    if (e.id.startsWith("phantom_spawn")) return this.summon();
    if (e.id === "grab_contact" && st.grab) {
      if (!s.god && !p.immune && p.hp && overlap(this.area(st.grab), rect(p))) this.seize();
      return;
    }
    if (st.held) {
      if (e.id === "impale" && this.held) {
        // A held player cannot dodge; only God stops the blade.
        this.hit(st.damage, b.x, { unavoidable: true, push: 0 });
        s.camera.shake = 10;
      } else if (e.id === "grab_release") this.release(st.throw);
      return;
    }
    const h = this.blow(e.id);
    if (h) {
      act.done.add(e.id);
      if (overlap(this.area(h.box), rect(p))) this.hit(h.damage, b.x, h);
      const at = e.anchor ? this.anchor(e.anchor) : [b.x + b.face * 45, this.floor - 45];
      this.spark(at[0], at[1], this.phase === 2 ? "#ff8a7a" : "#ffe7c4");
    }
    if (act.id === "rot" && e.id === "hit_1") {
      this.zones.push({ x: b.x, life: this.cfg.rotZone.seconds, cool: 0.4 });
      s.camera.shake = 14;
      for (let i = -3; i <= 3; i++) this.spark(b.x + i * 35, this.floor - 5, "#c9465a", 0.35, 9);
    }
  }

  seize() {
    const p = this.s.p;
    this.held = this.boss;
    Object.assign(p, { clip: null, hit: null, dash: 0, push: 0, vx: 0, vy: 0, ground: false });
    this.hold();
  }
  hold() {
    const p = this.s.p,
      [x, y] = this.anchor("grab_anchor");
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

  // ---- phantom cats share the phase II model; each strikes once and vanishes ----
  summon() {
    const c = this.cfg.phantom,
      n = this.phantoms.length;
    const side = n % 2 ? 1 : -1;
    let x = this.s.p.x + side * c.distance;
    if (x < this.cfg.margin || x > this.s.map.width - this.cfg.margin) x = this.s.p.x - side * c.distance;
    this.phantoms.push({ x, face: this.s.p.x < x ? -1 : 1, wait: c.warn + n * c.gap, vx: 0, rig3d: this.cfg.phase2.rig3d });
  }
  haunt(dt) {
    const c = this.cfg.phantom;
    for (const g of this.phantoms) {
      if (!g.anim3d) {
        if ((g.wait -= dt) > 0) continue;
        g.face = this.s.p.x < g.x ? -1 : 1;
        play3d(this.s.data, g, c.clip);
        Object.assign(g.anim3d, { speed: c.rate, time: c.start, next: false });
      }
      const clip = this.s.data.rig3d[g.rig3d].clips[c.clip],
        impact = clip.events.find((e) => e.id === "hit_1").time;
      if (g.anim3d.time < impact) g.x = clamp(g.x + g.face * c.dash * dt, this.cfg.margin, this.s.map.width - this.cfg.margin);
      advance3d(this.s.data, g, dt, (e) => {
        if (e.id === "hit_1" && overlap(this.area(c.box, g.x, g.face), rect(this.s.p))) this.hit(c.damage, g.x);
      });
      g.gone = g.anim3d.time >= clip.duration;
    }
    this.phantoms = this.phantoms.filter((g) => !g.gone);
  }
  rot(dt) {
    const c = this.cfg.rotZone,
      p = this.s.p;
    for (const z of this.zones) {
      z.life -= dt;
      if ((z.cool -= dt) > 0) continue;
      if (p.y > this.floor - c.height && Math.abs(p.x - z.x) < c.radius && !p.immune) {
        // Ground rot hurts but is not a blow of hers: no lifesteal.
        if (!this.s.god) hurt(this.s, p, c.damage, 0);
        z.cool = c.tick;
      }
    }
    this.zones = this.zones.filter((z) => z.life > 0);
  }

  // F2 only: jump straight to a phase with full health for it.
  setPhase(n) {
    const b = this.boss,
      form = n === 2 ? this.cfg.phase2 : this.cfg.phase1;
    this.clear();
    this.phase = n;
    this.dead = this.won = false;
    Object.assign(b, { rig3d: form.rig3d, anim3d: null, hp: form.hp, max: form.hp, minHP: n === 2 ? 0 : 1 });
    this.reset();
    this.finish(1);
  }

  // ---- phase change ----
  transition() {
    if (this.phase !== 1 || this.act?.kind === "transition") return;
    this.clear();
    const b = this.boss;
    this.act = { kind: "transition" };
    b.hp = this.seen = 1;
    b.untargetable = 1;
    this.face();
    this.play("phase1_defeat");
  }
  changeForm() {
    const b = this.boss,
      two = this.cfg.phase2;
    this.phase = 2;
    b.rig3d = two.rig3d;
    b.anim3d = null;
    b.max = two.hp;
    for (let i = -4; i <= 4; i++) this.spark(b.x + i * 12, this.floor - 20 - (16 - i * i) * 4, "#e0495c", 0.45, 11);
    this.s.camera.shake = 14;
  }
  enterPhase2() {
    const b = this.boss;
    Object.assign(b, { hp: this.cfg.phase2.hp, minHP: 0, untargetable: 0 });
    this.reset();
    this.finish(0.2);
  }
  perform(dt) {
    const a = this.act,
      b = this.boss;
    if (a.kind === "transition") {
      if (this.clip === "phase1_defeat" && this.over) return this.play("mask_remove");
      if (this.clip === "mask_remove") {
        // The flash grows over the end of the clip and hides the model swap.
        const left = this.clips.mask_remove.duration - b.anim3d.time;
        this.flash = Math.max(this.flash, clamp(1 - left / this.cfg.transition.flash, 0, 1));
        if (this.over) {
          this.changeForm();
          this.flash = 1;
          this.play("transformation");
        }
        return;
      }
      if (this.clip === "transformation" && this.over) this.enterPhase2();
      return;
    }
    if (a.kind === "hurt") return void (this.over && this.finish());
    if (a.kind === "retreat") {
      a.time -= dt;
      b.vx = -b.face * this.cfg.retreat.speed;
      if (a.time <= 0 || b.x <= this.cfg.margin || b.x >= this.s.map.width - this.cfg.margin) this.finish(0);
      return;
    }
    this.aim(b.anim3d.time);
    this.drive();
    b.y = this.floor - this.height(a.st, b.anim3d.time);
    if (!this.over) return;
    const attack = this.set.attacks[a.id],
      next = attack.stages[a.index + 1];
    if (next && (!next.held || this.held)) return this.stage(a.index + 1);
    const chain = this.ai && this.random() < this.set.chainChance && this.followUp(attack);
    this.finish(chain ? 0 : attack.recover);
    if (chain) this.request(chain);
  }
  finish(recover) {
    this.release();
    this.act = null;
    this.rest = recover ?? this.set.rest;
    Object.assign(this.boss, { untargetable: 0, damageScale: 1, y: this.floor, vx: 0 });
    this.boss.states3d = { idle: "idle", move: "walk" };
    this.play("idle");
    this.boss.anim3d.hold = false;
  }

  // ---- AI: it only knows where the player is, never what is being pressed ----
  usable(id, gap) {
    const a = this.set.attacks[id];
    return a.weight > 0 && this.cool[id] <= 0 && gap >= a.range[0] && gap <= a.range[1];
  }
  followUp(attack) {
    const gap = Math.abs(this.s.p.x - this.boss.x),
      list = (attack.chain ?? []).filter((id) => this.usable(id, gap));
    return list[Math.floor(this.random() * list.length)];
  }
  choose() {
    const b = this.boss,
      gap = Math.abs(this.s.p.x - b.x),
      behind = (this.s.p.x - b.x) * b.face < 0;
    const list = Object.entries(this.set.attacks).filter(([id]) => id !== this.last && this.usable(id, gap));
    const answer = behind && list.find(([, a]) => a.behind);
    if (answer) return answer[0];
    let roll = this.random() * list.reduce((n, [, a]) => n + a.weight, 0);
    return list.find(([, a]) => (roll -= a.weight) <= 0)?.[0] ?? null;
  }
  roam(dt, taken) {
    const b = this.boss,
      g = this.set.gait,
      p = this.s.p;
    if (taken && this.phase === 1 && this.hurtRest <= 0) {
      this.hurtRest = this.set.hurtGap;
      this.act = { kind: "hurt" };
      return this.play("hurt", 1.3);
    }
    // Turning takes a moment, so getting behind her means something.
    const behind = (p.x - b.x) * b.face < 0;
    this.turning = behind ? (this.turning ?? 0) + dt : 0;
    if (this.turning >= this.set.turnDelay) this.face();
    const gap = Math.abs(p.x - b.x),
      far = gap > g.run.beyond,
      pace = far ? g.run : g.walk;
    b.states3d = { idle: "idle", move: far ? "run" : "walk" };
    b.anim3d.hold = !this.ai;
    b.anim3d.speed = 1;
    if (!this.ai) return;
    if (gap > g.stop) {
      b.vx = Math.sign(p.x - b.x) * pace.speed;
      b.anim3d.speed = pace.speed / pace.native;
    }
    this.quiet += dt;
    if ((this.rest -= dt) > 0) return;
    const room = b.face > 0 ? b.x - this.cfg.margin : this.s.map.width - this.cfg.margin - b.x;
    if (gap < 55 && room > 90 && this.quiet < 1 && this.random() < this.set.retreatChance) {
      this.act = { kind: "retreat", time: this.cfg.retreat.seconds };
      this.rest = 0;
      b.states3d = { idle: "idle", move: "walk" };
      this.play("walk", this.cfg.retreat.speed / g.walk.native);
      return;
    }
    // After a long silence a repeat is better than standing still.
    if (this.quiet > 1.2) this.last = null;
    const id = this.choose();
    if (id) this.request(id);
    else this.rest = 0.1;
  }

  update(dt) {
    const s = this.s,
      p = s.p,
      b = this.boss;
    // The fallen player respawns through the world, which calls stop().
    if (this.loading) return;
    if (!p.hp) return this.release();
    tick(b, dt);
    this.clock += dt;
    this.flash = Math.max(0, this.flash - dt * 1.2);
    if (!b.hp) {
      if (!this.dead) {
        this.dead = true;
        this.clear();
        this.play("death");
      }
      advance3d(s.data, b, dt);
      if (!this.won && this.over) {
        this.won = true;
        p.souls += s.data.types[b.type]?.loot ?? 0;
        s.camera.zoom = this.zoom;
      }
      return;
    }
    this.dead = false;
    if (this.phase === 1 && b.hp <= 1) this.transition();
    const taken = Math.max(0, this.seen - b.hp);
    this.seen = b.hp;
    this.hurtRest -= dt;
    for (const id in this.cool) this.cool[id] -= dt;
    this.rot(dt);
    this.haunt(dt);
    b.vx = 0;
    if (!b.anim3d) this.finish(this.rest);
    if (this.act) this.perform(dt);
    else this.roam(dt, taken);
    const drift = b.vx,
      y = b.y;
    move(b, s.map, dt, 0);
    b.y = y;
    b.x = clamp(b.x, this.cfg.margin, s.map.width - this.cfg.margin);
    b.vx = drift;
    advance3d(s.data, b, dt, (e) => this.act && this.marker(e));
    if (this.held) this.hold();
    if (s.effects.length > 40) s.effects.splice(0, s.effects.length - 40);
  }

  // ---- drawing ----
  visible(t) {
    return !this.loading && !t.gone;
  }
  draw(ctx, t) {
    return draw3d(ctx, t, this.s.data);
  }
  // The floor shows the area the next blow will test.
  warnings() {
    const a = this.act;
    if (a?.kind !== "attack" || !this.boss.hp) return [];
    const t = this.boss.anim3d.time;
    if (a.st.grab) return this.held ? [] : [this.area(a.st.grab)];
    const next = this.clips[this.clip]?.events.find((e) => e.time >= t && this.blow(e.id));
    return next && next.time - t < 0.6 ? [this.area(this.blow(next.id).box)] : [];
  }
  drawOverlay(c) {
    const b = this.boss,
      floor = this.floor;
    c.save();
    c.globalAlpha = 0.3 + 0.2 * Math.sin(this.clock * 14);
    c.fillStyle = "#ff5540";
    for (const [x, , w] of this.warnings()) c.fillRect(x, floor - 4, w, 4);
    for (const z of this.zones) {
      const r = this.cfg.rotZone.radius;
      c.globalAlpha = Math.min(0.6, z.life);
      c.fillStyle = "#8f2438";
      c.fillRect(z.x - r, floor - 7, 2 * r, 7);
      c.fillStyle = "#e0697a";
      for (let i = -4; i <= 4; i++) c.fillRect(z.x + (i * r) / 4.5, floor - 10 - ((this.clock * 30 + i * 7) % 12), 2, 2);
    }
    for (const g of this.phantoms) {
      c.globalAlpha = this.cfg.phantom.alpha * (g.anim3d ? 1 : 0.5);
      if (!g.anim3d) {
        c.fillStyle = "#ff8a9a";
        c.beginPath();
        c.ellipse(g.x, floor, 26, 5, 0, 0, 2 * Math.PI);
        c.fill();
        continue;
      }
      c.save();
      c.translate(g.x, floor);
      c.scale(g.face, 1);
      draw3d(c, g, this.s.data);
      c.restore();
    }
    if (this.flash > 0) {
      const x = b.x,
        y = floor - 45,
        glow = c.createRadialGradient(x, y, 10, x, y, 130);
      glow.addColorStop(0, "#fff1e6");
      glow.addColorStop(0.55, "#d8364f");
      glow.addColorStop(1, "#d8364f00");
      c.globalAlpha = this.flash;
      c.fillStyle = glow;
      c.fillRect(x - 130, y - 130, 260, 260);
    }
    c.globalAlpha = 1;
    if (this.debug) {
      c.lineWidth = 1;
      c.strokeStyle = "#74ffb1";
      c.strokeRect(...rect(b));
      c.strokeStyle = "#ff5540";
      for (const r of this.warnings()) c.strokeRect(...r);
      c.fillStyle = "#ffcc63";
      for (const name of Object.keys(this.s.data.rig3d[b.rig3d].anchors)) {
        const at = this.anchorAt(this.s.data, b, name);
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
  drawHud(c, width) {
    if (!this.loading) return;
    c.fillStyle = "#050409";
    c.fillRect(0, 0, width, 540);
    c.fillStyle = "#f7e3c4";
    c.font = "22px Georgia";
    c.textAlign = "center";
    c.fillText("Nalenia yükleniyor…", width / 2, 270);
  }
}
