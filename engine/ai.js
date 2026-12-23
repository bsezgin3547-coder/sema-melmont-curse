import { move } from "./core.js";
import { hurt, fire, tick } from "./combat.js";
import { act } from "./actor.js";
export function think(s, t, dt) {
  if (t.brain) return act(s, t, dt);
  tick(t, dt);
  let dx = s.p.x - t.x,
    d = Math.abs(dx),
    dir = Math.sign(dx) || 1;
  t.phase = 1 + (t.phases || []).filter((v) => t.hp / t.max <= v).length;
  let state = t.bound
    ? "bound"
    : t.cool
      ? "recovery"
      : d > t.sight
        ? "patrol"
        : d < t.retreat
          ? "retreat"
          : d > t.range
            ? "chase"
            : "attack";
  if (
    state === "patrol" &&
    t.idleTime &&
    t.age % (t.idleTime + t.patrolTime) < t.idleTime
  )
    state = "idle";
  t.state = state;
  t.vx = t.push;
  if (state === "patrol") {
    t.face = Math.sign(t.origin + Math.sin(t.age) * 65 - t.x);
    t.vx += t.face * t.speed;
  } else if (state === "chase" || state === "retreat") {
    t.face = dir;
    t.vx += dir * t.speed * (state === "chase" ? 1 : -1);
  } else if (state === "attack") {
    t.face = dir;
    t.cool = t.delay / t.phase;
    if (t.shot && (!t.phases || t.phase > 1)) fire(s, t, t.shot);
    if (Math.abs(s.p.y - t.y) < t.h && (!t.shot || d < 60))
      hurt(s, s.p, t.damage * t.phase, dir);
  }
  if (t.fly) t.vy = (s.p.y - 20 + Math.sin(t.age * 4) * 20 - t.y) * 3;
  move(t, s.map, dt, t.fly ? 0 : s.cfg.gravity);
}
