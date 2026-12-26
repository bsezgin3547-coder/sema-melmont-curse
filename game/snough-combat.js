// Executioner Snough, two phases. Every number comes from the arena's "encounter" record.
// Snough is a rig3d actor: clip markers decide when an attack lands, anchors decide where.
import { body, clamp, move, overlap, rect } from "../engine/core.js";
import { hurt, tick } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { ready3d, play3d, advance3d, draw3d, anchor3d } from "../engine/rig3d.js";

export const attacks = { swing: "axe_swing", slam: "axe_slam", drag: "axe_drag_attack" };
export const phase2Attacks = { combo: "triple_combo", spin: "spin_attack", grab: "grab", execution: "execution_jump" };

export function startEncounter(s, map = "snough.test", { testing = true, anchor } = {}) {
  const boss = settings(s, map).boss;
  // Old chapter-six saves can still hold the placeholder enemy this fight replaced.
  s.story?.live[map]?.forEach((row, i, rows) => {
    if (row?.[0] === boss) rows[i] = null;
  });
  enter(s, map);
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.p.mana = 100;
  if (!anchor) ready3d();
  s.encounter = new Snough(s, anchor ?? anchor3d);
  return s.encounter;
}

// A story map names the arena whose numbers it borrows and overrides only what differs.
const settings = (s, map) => {
  const own = s.data.maps[map].encounter;
  return structuredClone({ ...s.data.maps[own.preset]?.encounter, ...own });
};

export class Snough {
  ai = true;
  debug = false;
  captor = null;
  turn = 0;
  series = 0;
  clock = 0;
  phase = 1;

  constructor(s, anchor) {
    this.s = s;
    this.anchorAt = anchor;
    this.cfg = settings(s, s.id);
    this.floor = s.map.solid[0][1];
    const c = this.cfg;
    this.boss = {
      ...body(c.bossX, this.floor, ...c.body),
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
      color: "#5c3d3d",
    };
    this.seen = this.boss.hp;
    // No single blow can jump over the second phase.
    this.boss.minHP = this.threshold;
    s.actors.push(this.boss);
    this.act = null;
    this.rest = c.cooldown;
    this.zoom = s.camera.zoom;
    s.camera.zoom = c.zoom;
    s.camera.follow(s.p, s.map, 0);
  }
  get threshold() {
    return Math.ceil(this.cfg.bossHP * this.cfg.phase2.at);
  }
  // A story step only counts the fight as won once the death clip has finished.
  get defeated() {
    return !this.boss.hp && !!(this.won || this.stopped);
  }
  // Ends whatever is going on: a held player is put down, Snough is back on the ground.
  clear() {
    this.release();
    this.act = null;
    const b = this.boss;
    b.y = this.floor;
    b.vx = 0;
    b.untargetable = 0;
    b.damageScale = 1;
    this.s.effects.length = 0;
    this.s.camera.shake = 0;
  }
  stop() {
    this.stopped = true;
    this.clear();
    this.s.camera.zoom = this.zoom;
    this.s.actors = this.s.actors.filter((t) => t !== this.boss);
    if (this.s.encounter === this) this.s.encounter = null;
  }

  anchor(name) {
    return this.anchorAt(this.s.data, this.boss, name);
  }
  // Where an anchor will be at a given moment of a clip, relative to the root, facing right.
  reachOf(clip, id, name) {
    const time = this.clips[clip].events.find((e) => e.id === id).time,
      probe = { rig3d: this.boss.rig3d, size: this.boss.size, x: 0, y: 0, vx: 0, face: 1, anim3d: { name: clip, time, speed: 1 } };
    return this.anchorAt(this.s.data, probe, name)?.[0];
  }
  get clips() {
    return this.s.data.rig3d[this.boss.rig3d].clips;
  }
  get clip() {
    return this.boss.anim3d?.name;
  }
  // The clip that is playing has reached its last frame.
  get over() {
    return this.boss.anim3d.time >= this.clips[this.clip].duration;
  }
  play(clip, rate = 1, from = 0) {
    play3d(this.s.data, this.boss, clip);
    Object.assign(this.boss.anim3d, { speed: rate, time: from, next: false });
  }
  // No attack starts before the model can say where the axe is.
  get ready() {
    return !!this.anchor("chest");
  }
  face(x) {
    this.boss.face = x < this.boss.x ? -1 : 1;
  }

  request(kind) {
    const b = this.boss;
    const set = this.phase === 2 ? phase2Attacks : attacks;
    if (!set[kind] || this.act || !b.hp || !this.ready) return false;
    this.face(this.s.p.x);
    b.vx = 0;
    const a = this.numbers(kind);
    this.act = { kind, done: new Set() };
    if (kind === "execution") {
      const list = a.drops;
      Object.assign(this.act, { stage: "jump", left: list[this.series++ % list.length], drop: 0 });
      this.executionRest = a.cooldown;
    }
    this.play(set[kind], a.rate);
    return true;
  }
  numbers(kind) {
    return this.phase === 2 ? this.cfg.phase2[kind] : this.cfg[kind];
  }
  finish(recover) {
    this.release();
    this.act = null;
    this.rest = recover ?? this.cfg.cooldown;
    this.boss.untargetable = 0;
    this.boss.damageScale = 1;
    this.boss.y = this.floor;
    this.boss.states3d = this.gait(false);
    this.play(this.boss.states3d.idle);
    this.boss.anim3d.hold = false;
  }
  gait(far) {
    const g = this.phase === 2 ? this.cfg.phase2.gait : this.cfg.gait;
    return { idle: g.idle, move: far && g.run ? g.run.clip : g.walk.clip };
  }
  // Phase I ends here.
  transition() {
    const b = this.boss;
    this.clear();
    this.act = { kind: "transition", done: new Set() };
    b.hp = this.seen = this.threshold;
    b.untargetable = 1;
    b.push = 0;
    this.face(this.s.p.x);
    this.play("phase2_transition");
  }
  enterPhase2() {
    this.phase = 2;
    this.boss.minHP = 0;
    this.boss.untargetable = 0;
    this.turn = 0;
    this.executionRest = this.cfg.phase2.execution.first;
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
      this.turn = 0;
      b.hp = b.max;
      b.minHP = this.threshold;
    }
    this.seen = b.hp;
    this.finish();
  }
  choose() {
    const gap = Math.abs(this.s.p.x - this.boss.x);
    if (this.phase === 1) {
      if (gap > this.cfg.swing.reach) return gap > this.cfg.drag.range ? null : "drag";
      return ["swing", "slam", "swing", "drag"][this.turn++ % 4];
    }
    if (this.executionRest <= 0) return "execution";
    if (gap > this.cfg.phase2.combo.range) return null;
    if (gap > this.cfg.phase2.grab.reach) return ["combo", "spin"][this.turn++ % 2];
    return ["combo", "grab", "spin", "combo"][this.turn++ % 4];
  }

  // Ordinary damage: dodging (immunity) and God stop it.
  hit(damage, from) {
    const p = this.s.p;
    if (p.immune > 0 || this.s.god || !p.hp) return false;
    hurt(this.s, p, damage, Math.sign(p.x - from) || 1);
    return true;
  }
  // The execution is not damage: it ends the player, unless dodged or in God mode.
  execute() {
    const p = this.s.p;
    if (p.immune > 0 || p.untargetable > 0 || this.s.god || !p.hp) return false;
    p.hp = 0;
    p.state = "dead";
    this.s.events.push({ kind: "kill", target: p.type });
    return true;
  }
  // From Snough's body to `reach` in front of him, `height` up from the floor.
  front(reach, height) {
    const b = this.boss;
    return [b.face > 0 ? b.x - 10 : b.x - reach, this.floor - height, reach + 10, height];
  }
  strike(area, damage) {
    return overlap(area, rect(this.s.p)) && this.hit(damage, this.boss.x);
  }
  spark(x, y, color = "#ffd0a0", life = 0.18, radius = 7) {
    this.s.effects.push({ x, y, color, life, radius });
  }

  marker(e) {
    const s = this.s,
      p = s.p,
      b = this.boss,
      act = this.act;
    // State changes never depend on the model being drawn.
    if (e.id === "phase2_start") return this.enterPhase2();
    if (e.id === "vulnerable_start") {
      // The third blow of the combo stays in the floor when it hit nobody.
      if (act.kind === "combo" && !act.done.has("impact_3")) return void (act.stick = true);
      b.damageScale = this.cfg.phase2.vulnerable;
      return;
    }
    if (e.id === "vulnerable_end") return void (b.damageScale = 1);
    if (e.id === "takeoff") {
      act.stage = "rise";
      act.t = 0;
      b.untargetable = 1;
      return;
    }
    if (e.id === "roar_start") return void (s.camera.shake = 8);
    const at = e.anchor && this.anchor(e.anchor);
    const [x, y] = at || [b.x + b.face * 45, this.floor - 45];
    if (e.id === "tug") return this.spark(x, y, "#c9b08a");
    if (act.kind === "transition") {
      if (e.id === "ground_impact") {
        s.camera.shake = 12;
        this.spark(x, this.floor - 4, "#d9884a", 0.35);
      }
      return;
    }
    const a = this.numbers(act.kind);
    if (act.kind === "swing") {
      if (e.id === "impact") {
        this.strike(this.front(a.reach, a.height), a.damage);
        this.spark(x, y);
      }
    } else if (act.kind === "slam") {
      if (e.id !== "ground_impact") return;
      const direct = [x - a.direct, this.floor - a.height, 2 * a.direct, a.height];
      if (overlap(direct, rect(p))) this.hit(a.damage, x);
      else if (overlap([x - a.radius, this.floor - a.shockHeight, 2 * a.radius, a.shockHeight], rect(p)))
        this.hit(a.shock, x);
      s.camera.shake = 10;
      this.spark(x, this.floor - 4, "#d9884a", 0.3);
    } else if (act.kind === "drag") {
      if (e.id === "impact") {
        this.strike(this.front(a.reach, a.height), a.damage);
        this.spark(x, y);
      }
    } else if (act.kind === "combo") {
      if (!["impact_1", "impact_2", "impact_3"].includes(e.id)) return;
      const last = e.id === "impact_3";
      if (this.strike(this.front(a.reach, last ? a.lastHeight : a.height), last ? a.lastDamage : a.damage))
        act.done.add(e.id);
      if (last) s.camera.shake = 9;
      this.spark(x, y);
    } else if (act.kind === "spin") {
      if (!e.id.startsWith("impact")) return;
      this.strike([b.x - a.radius, this.floor - a.height, 2 * a.radius, a.height], a.damage);
      this.spark(x, y);
    } else if (act.kind === "grab") {
      if (e.id === "grab_contact") {
        const tip = b.x + b.face * Math.max(a.reach, (x - b.x) * b.face + a.radius),
          area = [Math.min(b.x, tip), y - a.radius, Math.abs(tip - b.x), 2 * a.radius];
        if (!p.immune && p.hp && overlap(area, rect(p))) this.seize();
      } else if (e.id === "impact" && this.captor) {
        // A held player cannot dodge; only God stops the slam.
        p.immune = 0;
        this.hit(a.damage, b.x);
        s.camera.shake = 10;
      } else if (e.id === "throw_release") this.release(a.throw);
    } else if (act.kind === "execution" && e.id === "ground_impact") this.land();
  }

  seize() {
    const p = this.s.p;
    this.captor = this.boss;
    Object.assign(p, { clip: null, hit: null, dash: 0, push: 0, vx: 0, vy: 0, ground: false });
    this.hold();
  }
  hold() {
    const p = this.s.p,
      at = this.anchor("grab_anchor");
    if (!at) return;
    p.x = clamp(at[0], p.w / 2, this.s.map.width - p.w / 2);
    p.y = Math.min(this.floor, at[1] + p.h * 0.5);
    p.vx = p.vy = 0;
    p.face = -this.boss.face;
  }
  // Always puts the player down on the floor, inside the arena.
  release(throwSpeed = 0) {
    if (!this.captor) return;
    const p = this.s.p;
    this.captor = null;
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
  stick() {
    this.act = { kind: "stuck", t: 0, done: new Set() };
    this.play("axe_stuck");
  }

  // ---- Heavenly Execution: jump, track, lock, dive, impact, recover. ----
  execution(dt) {
    const a = this.act,
      b = this.boss,
      p = this.s.p,
      cfg = this.cfg.phase2.execution;
    a.t = (a.t ?? 0) + dt;
    if (a.stage === "rise") {
      const u = Math.min(1, a.t / cfg.rise);
      b.y = this.floor + (cfg.sky - this.floor) * u * (2 - u);
      if (this.clip === "execution_jump" && this.over) this.play("execution_air");
      if (u === 1 && this.clip === "execution_air") {
        a.stage = "track";
        a.t = 0;
      }
    } else if (a.stage === "track") {
      const dx = p.x - b.x;
      b.x = clamp(b.x + Math.sign(dx) * Math.min(Math.abs(dx), cfg.track * dt), this.cfg.margin, this.s.map.width - this.cfg.margin);
      if (a.t >= (a.drop ? cfg.airRepeat : cfg.air)) this.lock();
    } else if (a.stage === "lock") {
      if (a.t < cfg.warn) return;
      a.stage = "dive";
      a.t = 0;
      this.play("execution_dive");
    } else if (a.stage === "dive") {
      const u = Math.min(1, a.t / cfg.dive);
      b.y = cfg.sky + (this.floor - cfg.sky) * u * u;
      if (u < 1) return;
      a.stage = "impact";
      b.untargetable = 0;
      this.play("execution_impact");
    } else if (a.stage === "impact") {
      if (!this.over) return;
      a.drop++;
      if (--a.left > 0) {
        a.stage = "recover";
        this.play("execution_recover", cfg.recoverRate);
      } else {
        a.stage = "final";
        this.play("execution_final_recover");
      }
    } else if (a.stage === "recover") {
      if (!this.over) return;
      a.stage = "jump";
      this.face(p.x);
      // From the crouch, so he does not straighten up between two jumps.
      this.play("execution_jump", cfg.rate, cfg.crouch);
    } else if (a.stage === "final" && this.over) this.finish(cfg.recover);
  }
  // The target is fixed from here on; Snough is placed so the blade comes down on it.
  lock() {
    const a = this.act,
      b = this.boss,
      p = this.s.p,
      margin = this.cfg.margin,
      width = this.s.map.width;
    const reach = this.reachOf("execution_impact", "ground_impact", "axe_blade") ?? 45;
    a.target = clamp(p.x, p.w / 2, width - p.w / 2);
    const root = () => a.target - b.face * reach;
    if (root() < margin || root() > width - margin) b.face *= -1;
    b.x = clamp(root(), margin, width - margin);
    a.stage = "lock";
    a.t = 0;
  }
  // The narrow area under the blade kills; around it a weaker shock wave runs along the floor.
  land() {
    const a = this.act,
      s = this.s,
      p = s.p,
      cfg = this.cfg.phase2.execution,
      x = a.target;
    if (overlap(this.directArea(x), rect(p))) this.execute();
    else if (p.y > this.floor - cfg.shock.height && Math.abs(p.x - x) < cfg.shock.radius) this.hit(cfg.shock.damage, x);
    s.camera.shake = 14;
    for (let i = -3; i <= 3; i++) this.spark(x + (i * cfg.shock.radius) / 3, this.floor - 4, "#d9884a", 0.3);
  }
  directArea(x) {
    const d = this.cfg.phase2.execution.direct;
    return [x - d.half, this.floor - d.height, 2 * d.half, d.height];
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
        this.play("death");
      }
      advance3d(s.data, b, dt);
      if (!this.won && b.anim3d.time >= this.clips.death.duration) {
        this.won = true;
        s.p.souls += s.data.types[b.type]?.loot ?? 0;
        s.camera.zoom = this.zoom;
      }
      return;
    }
    this.dead = false;
    if (this.phase === 1 && this.act?.kind !== "transition" && b.hp <= this.threshold) this.transition();
    const taken = Math.max(0, this.seen - b.hp);
    this.seen = b.hp;
    this.hurtRest = Math.max(0, (this.hurtRest || 0) - dt);
    if (this.phase === 2 && this.act?.kind !== "execution") this.executionRest -= dt;
    b.vx = 0;
    if (this.act) this.perform(dt);
    else this.roam(dt, taken);
    const drift = b.vx;
    // In the air the fight moves him; the floor physics only applies on the ground.
    if (this.act?.kind !== "execution") {
      if (!this.act) b.vx += (b.push || 0) * this.cfg.knockback;
      move(b, s.map, dt, 0);
      b.y = this.floor;
    }
    b.x = clamp(b.x, this.cfg.margin, s.map.width - this.cfg.margin);
    b.vx = drift; // the move clip follows deliberate movement, not knockback
    advance3d(s.data, b, dt, (e) => this.act && this.marker(e));
    // A clip is only swapped once the old one has finished handing out its events.
    if (this.act?.stick) this.stick();
    if (this.captor) this.hold();
    s.effects.length > 40 && s.effects.splice(0, s.effects.length - 40);
  }
  roam(dt, taken) {
    const b = this.boss,
      c = this.cfg,
      p = this.s.p,
      g = this.phase === 2 ? c.phase2.gait : c.gait;
    // Only the heavy first phase flinches.
    if (this.phase === 1 && taken && !this.hurtRest) {
      this.play("hurt");
      this.hurtRest = c.hurtGap;
      return;
    }
    if (this.clip === "hurt" && !this.over) return;
    if (this.clip === "hurt") this.finish(this.rest);
    this.face(p.x);
    const gap = Math.abs(p.x - b.x),
      far = !!g.run && gap > g.run.beyond,
      pace = far ? g.run : g.walk;
    b.states3d = this.gait(far);
    b.anim3d.hold = !this.ai;
    b.anim3d.speed = 1;
    if (!this.ai) return;
    if (gap > g.stop) {
      b.vx = b.face * pace.speed;
      // Playback follows the ground speed, so the feet do not slide.
      b.anim3d.speed = pace.speed / pace.native;
    }
    this.rest -= dt;
    if (this.rest <= 0 || (this.phase === 2 && this.executionRest <= 0)) {
      const kind = this.choose();
      if (kind) this.request(kind);
    }
  }
  perform(dt) {
    const a = this.act;
    if (a.kind === "execution") return this.execution(dt);
    if (a.kind === "stuck") {
      const cfg = this.cfg.phase2.stuck;
      if ((a.t += dt) < cfg.seconds) return;
      a.kind = "recover";
      return this.play("axe_recover");
    }
    if (a.kind === "recover") return void (this.over && this.finish(this.cfg.phase2.stuck.recover));
    if (a.kind === "transition") return void (this.over && this.finish(this.cfg.phase2.cooldown));
    const n = this.numbers(a.kind);
    this.advanceSteps(n);
    if (!this.over) return;
    // A grab that caught someone continues with the throw; a miss only recovers.
    if (this.clip === "grab" && this.captor) return this.play("grab_throw");
    this.finish(n.recover);
  }
  // Attack movement is ordinary velocity over data-given clip times, so the arena still stops it.
  advanceSteps(n) {
    const t = this.boss.anim3d.time,
      step = n.steps?.find(([from, to]) => t >= from && t < to);
    if (!step) return;
    const [, , speed] = step,
      gap = (this.s.p.x - this.boss.x) * this.boss.face;
    if (gap > n.stop) this.boss.vx = this.boss.face * speed * (n.rate ?? 1);
  }

  visible(t) {
    return !t.gone;
  }
  draw(ctx, t) {
    return draw3d(ctx, t, this.s.data);
  }
  // Floor warnings show the very areas the next marker will test.
  warnings() {
    const act = this.act,
      b = this.boss,
      two = this.cfg.phase2;
    if (!act || !b.hp) return [];
    const before = (id) =>
      !act.done.has(id) && b.anim3d.time < (this.clips[this.clip]?.events.find((e) => e.id === id)?.time ?? 0);
    const span = ([x, , w]) => [x, w];
    if (act.kind === "swing" && before("impact")) return [span(this.front(this.cfg.swing.reach, 1))];
    if (act.kind === "drag" && before("impact")) {
      const d = this.cfg.drag,
        [from, to, speed] = d.steps[0],
        left = Math.max(0, to - Math.max(from, b.anim3d.time)) * speed,
        [x, w] = span(this.front(d.reach + left, 1));
      return [[x, w]];
    }
    if (act.kind === "slam" && before("ground_impact")) {
      const x = b.x + b.face * this.cfg.slam.offset,
        r = this.cfg.slam.radius;
      return [[x - r, 2 * r]];
    }
    if (act.kind === "combo" && before("impact_3")) return [span(this.front(two.combo.reach, 1))];
    if (act.kind === "spin" && before("impact_3")) return [[b.x - two.spin.radius, 2 * two.spin.radius]];
    if (act.kind === "grab" && this.clip === "grab" && before("grab_contact")) return [span(this.front(two.grab.reach, 1))];
    return [];
  }
  drawOverlay(c) {
    const b = this.boss,
      act = this.act,
      floor = this.floor,
      pulse = 0.35 + 0.25 * Math.sin(this.clock * 14);
    const zone = (x, w, h, color, alpha = pulse) => {
      c.globalAlpha = alpha;
      c.fillStyle = color;
      c.fillRect(x, floor - h, w, h);
      c.globalAlpha = 1;
    };
    c.save();
    for (const [x, w] of this.warnings()) zone(x, w, 4, "#ff7744");
    if (act?.kind === "execution") {
      const cfg = this.cfg.phase2.execution;
      // While he hunts, only a shadow follows the player.
      if (act.stage === "track") {
        c.globalAlpha = 0.55;
        c.fillStyle = "#000";
        c.beginPath();
        c.ellipse(b.x, floor, 30, 5, 0, 0, 2 * Math.PI);
        c.fill();
        c.globalAlpha = 1;
      }
      if (act.stage === "lock" || act.stage === "dive" || (act.stage === "impact" && b.anim3d.time < this.clips.execution_impact.events[0].time)) {
        const x = act.target,
          [left, top, w, h] = this.directArea(x);
        zone(x - cfg.shock.radius, 2 * cfg.shock.radius, 5, "#ff9a3c", 0.4 + pulse / 2);
        zone(left, w, 9, "#ff2222", 0.95);
        zone(left, w, h, "#ff2222", pulse / 2);
        c.strokeStyle = "#ff3b3b";
        c.lineWidth = 2;
        c.strokeRect(left, top, w, h);
        c.fillStyle = "#fff0db";
        c.font = "bold 18px Georgia";
        c.textAlign = "center";
        c.fillText("!", x, floor - 60);
      }
    }
    if (b.hp && b.damageScale > 1) {
      c.fillStyle = "#ffe08a";
      c.font = "bold 12px Georgia";
      c.textAlign = "center";
      c.fillText(act?.kind === "stuck" || act?.kind === "recover" ? "Balta saplandı · savunmasız" : "Savunmasız", b.x, floor - 122);
    }
    if (this.debug) {
      c.strokeStyle = "#74ffb1";
      c.lineWidth = 1;
      c.strokeRect(...rect(b));
      for (const [x, w] of this.warnings()) c.strokeRect(x, floor - 60, w, 60);
      c.fillStyle = "#ffcc63";
      for (const name of Object.keys(this.s.data.rig3d[b.rig3d].anchors)) {
        const at = this.anchor(name);
        if (at) c.fillRect(at[0] - 1.5, at[1] - 1.5, 3, 3);
      }
    }
    c.restore();
  }
}
