// The Dead General's two axes once he lets go of them: separate rig3d actors that hover,
// warn, strike along a locked line and pull back. They cannot be hurt. Each has its own
// timer; the fight only makes sure their warnings never start together.
import { clamp, overlap, rect } from "../engine/core.js";
import { play3d, advance3d } from "../engine/rig3d.js";

const angleOf = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const turn = (a, goal, max) => {
  const d = Math.atan2(Math.sin(goal - a), Math.cos(goal - a));
  return a + clamp(d, -max, max);
};

export class Axes {
  list = [];
  lastWarn = -Infinity;

  constructor(fight) {
    this.fight = fight;
  }
  get cfg() {
    return this.fight.cfg.axes;
  }
  get tune() {
    return this.cfg.phases[Math.max(2, this.fight.phase)];
  }
  has(side) {
    return this.list.some((a) => a.side === side);
  }
  wait() {
    const [lo, hi] = this.tune.wait;
    return lo + this.fight.random() * (hi - lo);
  }

  // Takes the axe out of his hand: the new actor starts where the held one is and points
  // the same way, and the held mesh is hidden, so there is never a second copy.
  release(side) {
    if (this.has(side)) return;
    const f = this.fight,
      boss = f.boss,
      pivot = f.point(side + "_axe_pivot"),
      handle = f.anchor(side + "_axe_handle"),
      tip = f.anchor(side + "_axe_tip"),
      a = {
        kind: "axe",
        side,
        type: "",
        name: "",
        // "npc" keeps every attack of the player away from it.
        role: "npc",
        silent: true,
        encounterPart: true,
        rig3d: f.cfg.axeRigs[side],
        x: pivot[0],
        y: pivot[1],
        w: 40,
        h: 40,
        vx: 0,
        face: boss.face,
        hp: 1,
        max: 1,
        age: 0,
        immune: 0,
        color: "#3a4c6b",
      };
    play3d(f.s.data, a, "idle", { hold: true });
    const low = f.anchorAt(f.s.data, a, "axe_handle"),
      high = f.anchorAt(f.s.data, a, "axe_tip");
    a.rest = low && high ? angleOf(low, high) : -Math.PI / 2;
    a.angle = handle && tip ? angleOf(handle, tip) - a.rest : 0;
    Object.assign(a, { state: "release", time: 0, delay: 0, from: [a.x, a.y] });
    boss.hidden3d = [...new Set([...(boss.hidden3d ?? []), "weapon_" + side])];
    this.list.push(a);
    f.s.actors.push(a);
  }

  remove() {
    this.fight.s.actors = this.fight.s.actors.filter((t) => !this.list.includes(t));
    this.list = [];
    this.fight.boss.hidden3d = [];
  }
  // Calls off every attack: back to hovering, harmless.
  calm() {
    for (const a of this.list) if (a.state !== "fall") this.rest(a);
  }
  rest(a) {
    Object.assign(a, { state: "hover", time: 0, delay: this.wait(), line: null });
    play3d(this.fight.s.data, a, "idle");
  }
  drop() {
    for (const a of this.list) {
      Object.assign(a, { state: "fall", time: 0, line: null, vy: 0 });
      play3d(this.fight.s.data, a, "idle");
    }
  }

  // Where a pattern starts and ends, from where the player stands at this moment.
  plan(a, pattern) {
    const f = this.fight,
      p = f.s.p,
      { from, to } = this.cfg.patterns[pattern],
      dir = Math.sign(p.x - a.x) || (a.side === "left" ? 1 : -1),
      ground = p.ground ? p.y : f.floor,
      at = ([dx, up]) => [clamp(p.x + dir * dx, 20, f.s.map.width - 20), ground - up];
    return { pattern, from: at(from), to: at(to) };
  }
  // Starts the warning; the line is locked here and no longer follows the player.
  strike(side, pattern) {
    const a = this.list.find((x) => x.side === side);
    if (!a || a.state === "release" || a.state === "fall" || !this.cfg.patterns[pattern]) return false;
    Object.assign(a, { state: "warn", time: 0, line: this.plan(a, pattern), hurt: false, from: [a.x, a.y] });
    this.lastWarn = this.fight.clock;
    return true;
  }

  home(a) {
    const f = this.fight,
      p = f.s.p,
      side = a.side === "left" ? -1 : 1;
    return [
      clamp(p.x + side * this.cfg.hoverSide, 30, f.s.map.width - 30),
      f.floor - this.cfg.hoverHeight + Math.sin(f.clock * 2.6 + side * 2) * 9,
    ];
  }
  glide(a, [x, y], speed, dt) {
    const dx = x - a.x,
      dy = y - a.y,
      d = Math.hypot(dx, dy),
      n = d > speed * dt ? (speed * dt) / d : 1;
    a.x += dx * n;
    a.y += dy * n;
    return n === 1;
  }
  // The blade's whole path since the last step is tested, so a fast axe cannot skip over.
  touch(a, x, y) {
    const f = this.fight,
      r = this.cfg.radius,
      body = rect(f.s.p),
      n = Math.max(1, Math.ceil(Math.hypot(a.x - x, a.y - y) / r));
    for (let i = 0; i <= n; i++) {
      const px = x + ((a.x - x) * i) / n,
        py = y + ((a.y - y) * i) / n;
      if (overlap([px - r, py - r, 2 * r, 2 * r], body)) return true;
    }
    return false;
  }

  // "armed" is false while he is transforming or holding the player: no new attack starts.
  update(dt, armed, ai) {
    const f = this.fight,
      tune = this.tune;
    for (const a of this.list) {
      a.time += dt;
      advance3d(f.s.data, a, dt);
      if (a.state === "fall") {
        const ground = f.floor - 12;
        a.vy += f.s.cfg.gravity * dt;
        a.y = Math.min(ground, a.y + a.vy * dt);
        // Ends lying flat.
        a.angle = turn(a.angle, a.side === "left" ? Math.PI - a.rest : -a.rest, 7 * dt);
      } else if (a.state === "release") {
        const k = Math.min(1, a.time / this.cfg.release),
          [x, y] = this.home(a);
        a.x = a.from[0] + (x - a.from[0]) * k;
        a.y = a.from[1] + (y - a.from[1]) * k - Math.sin(k * Math.PI) * 40;
        a.angle = turn(a.angle, 0, 3 * dt);
        if (k === 1) {
          this.rest(a);
          // The second axe waits longer, so the two never move as one.
          if (a.side === "right") a.delay += tune.gap;
        }
      } else if (a.state === "hover") {
        this.glide(a, this.home(a), this.cfg.follow, dt);
        a.angle = turn(a.angle, 0, 5 * dt);
        a.delay -= dt;
        const busy = this.list.some((o) => o !== a && o.state === "warn");
        if (ai && armed && a.delay <= 0 && !busy && f.clock - this.lastWarn >= tune.gap) {
          const names = Object.keys(this.cfg.patterns);
          this.strike(a.side, names[Math.floor(f.random() * names.length)]);
        }
      } else if (a.state === "warn") {
        const k = Math.min(1, a.time / tune.warn),
          [x, y] = a.line.from;
        a.x = a.from[0] + (x - a.from[0]) * k;
        a.y = a.from[1] + (y - a.from[1]) * k;
        a.angle = turn(a.angle, angleOf(a.line.from, a.line.to) - a.rest, 9 * dt);
        if (k === 1) {
          Object.assign(a, { state: "strike", time: 0 });
          play3d(f.s.data, a, "spin");
        }
      } else if (a.state === "strike") {
        const x = a.x,
          y = a.y,
          done = this.glide(a, a.line.to, tune.speed, dt);
        a.angle += 16 * dt * (a.line.to[0] < a.line.from[0] ? -1 : 1);
        if (!a.hurt && !f.held && this.touch(a, x, y)) a.hurt = f.hit(tune.damage, x);
        if (done) Object.assign(a, { state: "retreat", time: 0, line: null });
      } else if (a.state === "retreat") {
        a.angle = turn(a.angle, 0, 10 * dt);
        if (this.glide(a, this.home(a), this.cfg.follow * 1.5, dt) || a.time > 1.2) this.rest(a);
      }
    }
  }

  // Warning: the locked line and the place it ends.
  draw(c) {
    const r = this.cfg.radius;
    for (const a of this.list) {
      if (a.state !== "warn") continue;
      const { from, to } = a.line;
      c.save();
      c.globalAlpha = 0.45 + 0.3 * Math.sin(this.fight.clock * 18);
      c.strokeStyle = "#ff5a4a";
      c.lineWidth = 2;
      c.setLineDash([9, 7]);
      c.beginPath();
      c.moveTo(...from);
      c.lineTo(...to);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.arc(to[0], to[1], r, 0, 2 * Math.PI);
      c.stroke();
      c.restore();
    }
  }
}
