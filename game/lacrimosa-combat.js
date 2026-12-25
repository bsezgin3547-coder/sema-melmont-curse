import { updateFinalPhase, avatarAttack } from "./bosses/lacrimosa-avatar.js";
import { body, clamp, overlap, rect } from "../engine/core.js";
import { advance, play } from "../engine/animation.js";
import { hurt, tick } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { drawPivot, pivotPose, worldAnchor } from "../engine/pivot-rig.js";

const rigIds = {
  avatar: "lacrimosa.avatar",
  boss: "boss.lacrimosa",
  attack: "lacrimosa.attack_hand",
  shield: "lacrimosa.shield_hand",
  arm: "lacrimosa.grab_arm",
  chain: "lacrimosa.grab_arm",
};
const sizes = {
  avatar: [68,184],
  boss: [90, 134],
  attack: [45, 90],
  shield: [42, 120],
  arm: [56, 86],
  chain: [44, 64],
};
const names = {
  avatar: "Avatar",
  boss: "Lacrimosa",
  attack: "Taş el",
  shield: "Koruyucu el",
  arm: "Yakalama kolu",
  chain: "Zincir kol",
};

export function startEncounter(s, map = "lacrimosa.test", { testing = true } = {}) {
  // Old chapter-four saves can still contain the replaced placeholder enemy.
  const live = s.story?.live[map];
  if (live && s.data.maps[map].encounter.preset)
    live.forEach((row,i) => { if (row?.[0] === rigIds.boss && row[3] === "lacrimosa") live[i] = null; });
  enter(s, map, s.data.maps[map].spawns.fight ? "fight" : "start");
  if (testing) s.testing = true;
  s.p.hp = s.p.max;
  s.encounter = new Lacrimosa(s);
  return s.encounter;
}

class Lacrimosa {
  ai = true;
  debug = false;
  turn = 0;
  normalCount = 0;
  chainCount = 0;
  hands = [];
  captor = null;

  constructor(s) {
    this.s = s;
    this.cfg = { ...s.data.maps[s.map.encounter.preset]?.encounter, ...s.map.encounter };
    this.floor = s.map.solid[0][1];
    this.boss = this.actor("boss", 805, this.cfg.bossHP);
    this.boss.minHP = 1;
    this.boss.damageBlocked = () =>
      (this.boss.phase === 3 && this.boss.minHP > 0) || this.hands.filter((t) => t.kind === "shield" && t.hp && t.closed)
        .length === 2;
    this.clip(this.boss, "idle");
    this.rest = this.cfg.cooldown;
  }
  actor(kind, x, hp) {
    const t = {
      ...body(x, this.floor, ...sizes[kind]),
      role: "enemy",
      type: rigIds[kind],
      rig: rigIds[kind],
      kind,
      name: names[kind],
      hp,
      max: hp,
      phase: 1,
      encounterPart: true,
      age: 0,
      color: "#857880",
    };
    this.s.actors.push(t);
    if (kind !== "boss") this.hands.push(t);
    return t;
  }
  clip(t, name) {
    t.state = name;
    t.clock = 0;
    play(t, this.s.data.clips[t.rig + "." + name]);
  }
  rig(t) {
    return this.s.data.rigs[t.rig];
  }
  local(t) {
    const rig = this.rig(t),
      origin = t.originPoint ?? [rig.canvas[0] / 2, rig.groundY];
    return new DOMMatrix()
      .rotate(t.angle ?? 0)
      .scale(rig.worldScale * (t.factor ?? 1))
      .translate(-origin[0], -origin[1]);
  }
  anchor(t, name, time = t.time) {
    const base = new DOMMatrix()
      .translate(t.x, t.y)
      .scale(t.face, 1)
      .multiply(this.local(t));
    return worldAnchor(
      this.rig(t),
      pivotPose(this.rig(t), t.clip, time),
      name,
      base,
    );
  }
  visible(t) {
    return !t.warning && !t.gone;
  }
  draw(ctx, t, media) {
    return drawPivot(
      ctx,
      this.rig(t),
      t.clip,
      t.time,
      media,
      ctx.getTransform().multiply(this.local(t)),
      undefined,
      t.side,
    );
  }
  drawOverlay(c) {
    for (const t of [this.boss, ...this.hands]) {
      if (t.warning) {
        c.fillStyle = "#ffab55";
        c.fillRect(t.targetX - 30, this.floor - 5, 60, 5);
      }
      if (!this.debug) continue;
      c.strokeStyle = "#74ffb1";
      c.strokeRect(...rect(t));
      c.fillStyle = "#ffcc63";
      for (const key of Object.keys(this.rig(t).anchors)) {
        const p = this.anchor(t, key);
        c.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
    }
  }
  release() {
    if (!this.captor) return;
    const p = this.s.p;
    this.captor = null;
    // This encounter's arena has one uninterrupted floor.
    p.x = clamp(p.x, p.w / 2, this.s.map.width - p.w / 2);
    Object.assign(p, {
      y: this.floor,
      vx: 0,
      vy: 0,
      push: 0,
      ground: true,
      jumps: 0,
      clip: null,
      hit: null,
    });
  }
  removeHands() {
    this.release();
    for (const t of this.hands) t.gone = true;
    this.s.actors = this.s.actors.filter((t) => !t.gone);
    this.hands = [];
  }
  stop() {
    this.removeHands();
    this.s.actors = this.s.actors.filter((t) => t !== this.boss);
    this.s.encounter = null;
  }
  phase(n) {
    if (n === 3 && this.boss.phase === 3) return;
    this.removeHands();
    this.finalSpawned = false;
    this.boss.minHP = 1;
    this.boss.phase = n;
    this.pending = null;
    this.clip(this.boss, n === 3 ? "phase3_transition" : n === 2 ? "rage_idle" : "idle");
    this.rest = this.cfg.cooldown;
  }
  request(kind) {
    const need = kind === "shield" || kind === "rage" ? 2 : 1;
    if (
      this.boss.phase === 3 || !this.boss.hp ||
      this.pending ||
      this.hands.length ||
      need > this.cfg.maxHands ||
      (kind === "rage" && this.boss.phase !== 2)
    )
      return false;
    this.pending = kind;
    this.clip(
      this.boss,
      { attack: "cast_1", shield: "cast_2", arm: "cast_3", rage: "cast_heavy" }[
        kind
      ],
    );
    return true;
  }
  spawn(kind) {
    const p = this.s.p,
      boss = this.boss,
      cfg = this.cfg;
    if (kind === "shield") {
      for (const [side, offset] of [
        ["left", -62],
        ["right", 62],
      ]) {
        const t = this.actor("shield", boss.x + offset, cfg.shieldHP);
        t.side = side;
        const r = this.rig(t);
        t.originPoint = [r.canvas[0] / 2 + offset / r.worldScale, r.groundY];
        this.clip(t, "emerge");
      }
      return;
    }
    const attack = kind === "attack",
      t = this.actor(
        attack ? "attack" : "arm",
        p.x,
        attack ? cfg.handHP : cfg.armHP,
      );
    t.face = p.x < boss.x ? -1 : 1;
    if (attack) t.factor = 0.65;
    t.rage = kind === "rage";
    t.nextAttack = attack
      ? this.normalCount++ % 2
        ? "swipe"
        : "slam"
      : "grab";
    const rig = this.rig(t);
    t.originPoint = rig.anchors[attack ? "ground_pivot" : "ground_root"].point;
    this.clip(t, t.nextAttack);
    const event = t.clip.events.find(
      (e) => e.id === (attack ? "impact" : "grab_contact"),
    );
    const contact = attack
      ? this.strikePoint(t, event.time)
      : this.anchor(t, "grab_anchor", event.time);
    t.targetX = p.x;
    t.x = clamp(2 * p.x - contact.x, 30, this.s.map.width - 30);
    this.clip(t, "emerge");
    t.warning = cfg.warning;
  }
  chain(parent) {
    if (this.hands.length >= this.cfg.maxHands) return;
    const t = this.actor("chain", parent.x, this.cfg.armHP);
    t.parent = parent;
    t.face = parent.face;
    t.factor = 0.85;
    t.originPoint = this.rig(t).anchors.chain_root.point;
    t.nextAttack = this.chainCount++ % 2 ? "chain_swipe" : "chain_grab";
    this.attach(t);
    this.clip(t, "chain_emerge");
  }
  attach(t) {
    const point = this.anchor(t.parent, "rage_spawn_anchor");
    t.x = point.x;
    t.y = point.y;
  }
  aimChain(t) {
    const p = this.s.p;
    const grab = t.nextAttack === "chain_grab";
    const clip = this.s.data.clips[t.rig + "." + t.nextAttack];
    const time = clip.events.find(
      (e) => e.id === (grab ? "grab_contact" : "impact"),
    ).time;
    const pose = pivotPose(this.rig(t), clip, time);
    const tip = worldAnchor(
      this.rig(t),
      pose,
      grab ? "grab_anchor" : "palm_anchor",
      this.local(t),
    );
    const targetAngle = Math.atan2(p.y - p.h / 2 - t.y, (p.x - t.x) * t.face);
    t.angle = ((targetAngle - Math.atan2(tip.y, tip.x)) * 180) / Math.PI;
  }
  strikePoint(t, time) {
    const tip = this.anchor(t, "impact_tip", time);
    if (t.state !== "swipe") return tip;
    const base = this.anchor(t, "ground_pivot", time);
    const u = clamp(
      (this.floor - this.s.p.h / 2 - base.y) / (tip.y - base.y || 1),
      0,
      1,
    );
    return {
      x: base.x + (tip.x - base.x) * u,
      y: base.y + (tip.y - base.y) * u,
    };
  }
  contact(point, radius) {
    return overlap(
      [point.x - radius, point.y - radius, 2 * radius, 2 * radius],
      rect(this.s.p),
    );
  }
  marker(t, e) {
    const s = this.s,
      p = s.p,
      cfg = this.cfg;
    if (e.id === "rage_spawn") this.chain(t);
    if (e.id === "cage_closed") t.closed = true;
    if (e.id === "cage_opened") t.closed = false;
    if (e.id === "release_target" && this.captor === t) this.release();
    if (e.id === "crush_impact" && this.captor === t)
      hurt(s, p, cfg.crushDamage, t.face);
    if (e.id === "grab_contact") {
      const point = this.anchor(t, "grab_anchor", e.time);
      if (
        !this.captor &&
        !p.dash &&
        !p.immune &&
        this.contact(point, cfg.contactRadius)
      ) {
        this.captor = t;
        Object.assign(p, {
          clip: null,
          hit: null,
          vx: 0,
          vy: 0,
          dash: 0,
          push: 0,
        });
      } else t.missed = true;
    }
    if (e.id === "impact") {
      const point =
        t.kind === "attack"
          ? this.strikePoint(t, e.time)
          : this.anchor(t, "palm_anchor", e.time);
      if (this.contact(point, cfg.contactRadius))
        hurt(s, p, cfg.damage, t.face);
    }
  }
  updateHand(t, dt) {
    if (t.gone) return;
    tick(t, dt);
    if (t.parent) {
      if (!t.parent.hp || t.parent.gone) {
        if (this.captor === t) this.release();
        t.gone = true;
        return;
      }
      this.attach(t);
    }
    if (!t.hp && !t.dying) {
      if (this.captor === t) this.release();
      t.closed = false;
      t.dying = true;
      t.warning = 0;
      this.clip(t, t.kind === "shield" ? "break" : "death");
    }
    if (t.warning > 0) {
      t.warning = Math.max(0, t.warning - dt);
      return;
    }
    t.clock += dt;
    advance(t, dt, (e) => this.marker(t, e));
    const prefix = t.parent ? "chain_" : "";
    if (this.captor === t) {
      const q = this.anchor(t, "grab_anchor");
      this.s.p.x = q.x;
      this.s.p.y = q.y + this.s.p.h / 2;
    }
    if (t.missed) {
      t.missed = false;
      this.clip(t, prefix + "grab_miss");
      return;
    }
    if (
      t.state === "protect_idle" &&
      (t.clock >= this.cfg.shieldSeconds ||
        this.hands.some((h) => h.kind === "shield" && !h.hp))
    ) {
      this.clip(t, "open");
      return;
    }
    if (t.state === prefix + "hold" && t.clock >= this.cfg.holdSeconds) {
      this.clip(t, prefix + "crush");
      return;
    }
    if (
      t.state === "rage_cast" &&
      this.hands.some((h) => h.parent === t && !h.gone)
    )
      return;
    if (t.clip.loop || t.time < t.clip.duration) return;
    if (t.dying || t.state.endsWith("retract")) {
      t.gone = true;
      return;
    }
    const next =
      {
        emerge:
          t.kind === "shield" ? "close" : t.rage ? "rage_cast" : t.nextAttack,
        close: "protect_idle",
        open: "retract",
        chain_emerge: t.nextAttack,
        grab: "hold",
        chain_grab: "chain_hold",
        crush: "release",
        chain_crush: "chain_release",
      }[t.state] ?? prefix + "retract";
    if (t.state === "chain_emerge") this.aimChain(t);
    this.clip(t, next);
  }
  avatarAttack(name) {
    return this.hands.some(t => avatarAttack(this,t,name));
  }
  update(dt) {
    const b = this.boss;
    if (!b.hp || !this.s.p.hp) {
      this.stop();
      return;
    }
    tick(b, dt);
    if (b.phase === 1 && b.hp <= b.max * this.cfg.phaseRatio) this.phase(2);
    if (b.phase === 2 && b.hp <= b.max * this.cfg.phase3Ratio) this.phase(3);
    if (b.phase === 3) return updateFinalPhase(this, dt);
    advance(b, dt, (e) => {
      if (e.id === "command" && this.pending) {
        this.spawn(this.pending);
        this.pending = null;
      }
    });
    if (!b.clip.loop && b.time >= b.clip.duration)
      this.clip(b, b.phase === 1 ? "idle" : "rage_idle");
    for (const t of [...this.hands]) this.updateHand(t, dt);
    const hadHands = this.hands.length;
    this.hands = this.hands.filter((t) => !t.gone);
    if (this.hands.length || this.pending) return;
    if (hadHands)
      this.rest = this.cfg.cooldown * (b.phase === 2 ? this.cfg.rageTempo : 1);
    this.rest -= dt;
    if (!this.ai || this.rest > 0) return;
    const near = Math.abs(this.s.p.x - b.x) < this.cfg.nearDistance;
    const cycle = near
      ? ["attack", "shield", "arm"]
      : ["arm", "attack", "shield"];
    if (b.phase === 2) cycle.push("rage");
    const kind = cycle[this.turn++ % cycle.length];
    this.request(
      this.cfg.maxHands < 2 && ["rage", "shield"].includes(kind)
        ? "attack"
        : kind,
    );
  }
}
