// Data-driven controller for rigged actors. Attack timing comes from clip events.
import { move, overlap, rect } from "./core.js";
import { play, advance, duration, entity } from "./animation.js";
import { hurt, tick } from "./combat.js";

const random = (s) => (s.random ?? Math.random)();
const pick = (s, list) => list[Math.floor(random(s) * list.length)];

export function equip(t, slot, variant) {
  t.parts ??= {};
  t.off = (t.off || []).filter((v) => v !== slot);
  if (variant) t.parts[slot] = variant;
  else {
    delete t.parts[slot];
    t.off.push(slot);
  }
}
function setup(s, t) {
  t.ready = true;
  t.seen = t.hp;
  t.moved = 0;
  t.off ??= [];
  t.severed ??= [];
  for (let [slot, choices] of Object.entries(t.brain.equipment || {}))
    if (!t.parts?.[slot] && !t.off.includes(slot))
      equip(t, slot, pick(s, choices));
}
const size = (t) => t.size ?? 1;
// Distances written for the normal body start further out on an enlarged one.
const spread = (t) => ((size(t) - 1) * t.w) / size(t) / 2;
const weapon = (t) => t.brain.weapons?.[t.parts?.[t.brain.weaponSlot]] ?? t.brain;
function anim(s, t, name) {
  const a = t.brain.anims;
  const chosen =
    (t.severed.length && a[name + "Maimed"]) || (t.armed && a[name + "Armed"]) || a[name];
  return chosen && s.data.clips[chosen];
}
function loop(s, t, name) {
  const clip = anim(s, t, name);
  if (t.clip !== clip) play(t, clip);
}
function once(t, clip, kind, extra) {
  play(t, clip);
  t.action = { kind, clip, from: t.moved, ...extra };
}
function area(s, x, y, radius, damage, life, color) {
  s.areas.push({ x, y, radius, damage, life, color, ally: false, cool: 0 });
}
function blast(s, t, e) {
  const n = size(t),
    x = t.x + t.face * (e.x ?? 0) * n,
    y = t.y + (e.y ?? 0) * n,
    radius = e.radius * n;
  s.effects.push({ x, y, radius: radius / 2, color: t.brain.effectColor || "#b2ed75", life: 0.25 });
  if (Math.abs(s.p.x - x) < radius && Math.abs(s.p.y - 30 - y) < radius)
    hurt(s, s.p, t.damage, Math.sign(s.p.x - x) || 1);
}
function launch(s, t, shot, x, y, vx, vy, gravity) {
  const a = s.data.shots[shot.id];
  s.shots.push({
    ...a,
    x: t.x + t.face * x * size(t),
    y: t.y + y * size(t),
    vx: t.face * vx,
    vy,
    gravity,
    ally: false,
  });
}
function event(s, t, e) {
  const shots = t.brain.shots || {};
  if (e.kind === "hit") {
    const reach = weapon(t).reach ?? 0;
    const [x, y, w, h] = e.rect;
    // An enlarged swing also covers where the normal one struck, so Sema cannot stand
    // under or inside a large body and be safe.
    const n = size(t),
      near = Math.min(x * n, x),
      top = y * n,
      bottom = Math.max((y + h) * n, y + h);
    t.swing = { rect: [near, top, (x + w) * n - near + reach, bottom - top], left: e.dur ?? 0.1, done: false };
  } else if (e.kind !== "effect") return;
  else if (e.name === "fire") {
    const shot = shots.fire;
    launch(s, t, shot, e.x, e.y, s.data.shots[shot.id].speed, 0, s.data.shots[shot.id].gravity);
  } else if (e.name === "spit_ball") {
    // Ballistic arc that lands after shot.time at shot.range.
    const shot = shots.spit_ball,
      gravity = (8 * shot.arc) / (shot.time * shot.time);
    launch(s, t, shot, e.x, e.y, shot.range / shot.time, (-gravity * shot.time) / 2, gravity);
  } else if (e.name === "spit_rain") {
    const shot = shots.spit_rain;
    for (let i = 0; i < shot.count; i++) {
      const target = shot.x1 + ((shot.x2 - shot.x1) * i) / Math.max(1, shot.count - 1),
        gravity = 260,
        vy = (-e.y * size(t)) / shot.flight - (gravity * shot.flight) / 2;
      launch(s, t, shot, e.x, e.y, (target - e.x) / shot.flight, vy, gravity);
    }
  } else if (e.name === "explode" || e.name === "emerge" || e.name === "spore") blast(s, t, e);
  else if (e.name === "acid_pool")
    area(s, t.x + t.face * e.x * size(t), t.y, e.radius * size(t), t.damage / 2, t.brain.poolTime ?? 3);
  else if (e.name === "block") t.guard = e.dur;
  else if (e.name === "thorns") t.thorns = { radius: e.radius * size(t), damage: t.damage, left: e.dur };
  else if (e.name === "roll")
    t.roll = { radius: e.radius * size(t), every: e.hit_every, left: e.dur, cool: 0 };
  else if (e.name === "ground_hit") s.camera.shake = 3;
  else if (e.name === "split" && t.action?.kind === "split") {
    const offsets = [e.on_dx, e.arka_dx].map((v) => v * size(t));
    t.brain.split.into.forEach((type, i) => {
      const half = entity(s.data, type, t.x + t.face * offsets[i], t.y);
      half.face = t.face;
      (s.spawned ??= []).push(half);
    });
    t.gone = true;
  }
}
export function sever(s, t, part) {
  const rule = s.data.rigs[t.rig].severable?.[part];
  if (!rule || t.severed?.includes(part) || !t.hp) return false;
  if (!t.ready) setup(s, t);
  t.severed.push(part);
  t.off.push(...rule.hide);
  t.parts ??= {};
  Object.assign(t.parts, rule.replace);
  const clip = rule.anim && s.data.clips[t.rig + "." + rule.anim];
  if (rule.lethal) {
    t.hp = 0;
    s.events.push({ kind: "kill", target: t.type });
    s.p.souls += t.loot || 0;
  }
  if (clip) once(t, clip, rule.lethal ? "death" : "sever", { left: t.brain.corpse ?? 1.5 });
  return true;
}
function drive(s, t, clip, speed) {
  t.vx += t.face * speed;
  // Play locomotion at the rate that keeps the feet planted.
  return clip.moveSpeed ? Math.min(4, speed / (clip.moveSpeed * size(t))) : 1;
}
export function act(s, t, dt) {
  if (!t.ready) setup(s, t);
  const b = t.brain,
    p = s.p;
  tick(t, dt);
  t.guard = Math.max(0, (t.guard || 0) - dt);
  t.untargetable = Math.max(0, (t.untargetable || 0) - dt);
  if (t.thorns && (t.thorns.left -= dt) <= 0) t.thorns = null;
  const emit = (e) => event(s, t, e);
  if (t.preview) {
    t.state = "preview";
    if (!t.hp) t.gone = true;
    advance(t, dt, () => {});
    if (t.time >= duration(t.clip)) play(t, t.clip);
    return;
  }
  const dx = p.x - t.x,
    d = Math.abs(dx),
    level = Math.abs(p.y - t.y) < Math.max(t.h, 40),
    lost = d > t.sight;
  t.vx = t.push;
  let rate = 1;
  if (!t.hp) {
    if (t.action?.kind !== "death") {
      const name = (t.severed.length && b.anims.deathMaimed) || b.anims.death;
      once(t, s.data.clips[name], "death", { left: b.corpse ?? 1.5 });
      Object.assign(t, { swing: null, roll: null, guard: 0, thorns: null, untargetable: 0 });
    }
    t.state = "dead";
  } else if (t.hp < t.seen) {
    // Each threshold removes the next listed part exactly once.
    const threshold = b.sever?.[t.severed.length];
    const severed = threshold && t.hp / t.max <= threshold.at && sever(s, t, threshold.part);
    const free = !t.action || t.action.kind === "attack" || t.action.kind === "draw";
    if (!severed && free && !t.underground && anim(s, t, "hurt")) {
      t.swing = t.roll = null;
      once(t, anim(s, t, "hurt"), "hurt");
    }
    t.seen = t.hp;
  }
  if (t.hp && b.split && !t.didSplit && t.hp / t.max <= b.split.at && t.action?.kind !== "split") {
    t.didSplit = true;
    t.swing = null;
    once(t, s.data.clips[b.split.clip], "split");
  }
  const action = t.action;
  if (action) {
    if (action.kind !== "death") t.state = action.kind;
  } else if (t.underground) {
    t.state = "burrowed";
    t.untargetable = 0.1;
    t.face = Math.sign(dx) || 1;
    const clip = s.data.clips[b.burrow.move];
    if (t.clip !== clip) play(t, clip);
    if (d <= b.burrow.exit + spread(t) || lost) {
      t.underground = false;
      once(t, s.data.clips[b.burrow.up], "emerge");
    } else rate = drive(s, t, clip, clip.moveSpeed);
  } else if (lost) {
    t.armed = false;
    const idle = t.idleTime && t.age % (t.idleTime + t.patrolTime) < t.idleTime;
    t.state = idle ? "idle" : "patrol";
    loop(s, t, idle ? "idle" : "walk");
    if (!idle) {
      t.face = Math.sign(t.origin + Math.sin(t.age / 3) * 65 - t.x) || t.face;
      rate = drive(s, t, t.clip, b.walkSpeed);
    }
  } else {
    const set = weapon(t),
      reach = (a) =>
        (a.range && a.range + spread(t)) ??
        Math.max(0, ...s.data.clips[a.clip].events.filter((e) => e.kind === "hit").map((e) => e.rect[0] + e.rect[2])) * size(t) +
          (set.reach ?? 0) +
          rect(p)[2] / 2 -
          2;
    t.face = Math.sign(dx) || 1;
    const guard = b.guard;
    const guarding =
      guard &&
      p.clip &&
      level &&
      d < guard.near + spread(t) &&
      !(t.guardCool > t.age) &&
      (!guard.slot || !t.off.includes(guard.slot));
    if (guarding) t.guardCool = t.age + guard.every;
    if (guarding && random(s) < guard.chance) {
      t.armed = true;
      once(t, s.data.clips[guard.clip], "guard");
    } else if (b.burrow && d > b.burrow.min + spread(t) && !(t.burrowCool > t.age)) {
      t.burrowCool = t.age + b.burrow.every;
      once(t, s.data.clips[b.burrow.down], "burrow");
    } else if (b.anims.draw && !t.armed) {
      once(t, anim(s, t, "draw"), "draw");
    } else {
      t.armed = true;
      const fits = level ? set.attacks.filter((a) => d <= reach(a) && d >= (a.min ? a.min + spread(t) : 0)) : [];
      const far = Math.max(...set.attacks.map(reach));
      if (!t.cool && fits.length) {
        const next = fits[(t.used = (t.used ?? -1) + 1) % fits.length];
        t.state = "attack";
        const maimed = t.severed.length && s.data.clips[next.clip + "_maimed"];
        once(t, maimed || s.data.clips[next.clip], "attack", { damage: next.damage ?? set.damage ?? t.damage });
        t.cool = duration(t.clip) + t.delay;
      } else if (t.retreat && d < t.retreat) {
        t.state = "retreat";
        loop(s, t, "walk");
        rate = drive(s, t, t.clip, -b.walkSpeed);
      } else if (d > far) {
        t.state = "chase";
        loop(s, t, "run");
        const legs = t.severed.some((k) => k.includes("bacak")) ? 0.5 : 1;
        rate = drive(s, t, t.clip, t.speed * legs);
      } else {
        t.state = t.cool ? "recovery" : "idle";
        loop(s, t, "idle");
      }
    }
  }
  const current = t.action;
  if (current?.clip.rootMove && t.time < duration(current.clip))
    t.vx += (t.face * current.clip.rootMove * size(t)) / duration(current.clip);
  const before = t.x,
    // Actions that started this step begin advancing on the same step.
    finishedBefore = t.time >= duration(t.clip);
  move(t, s.map, dt, s.cfg.gravity);
  if (current?.clip.rootMove) t.moved += t.x - before;
  if (!finishedBefore) advance(t, dt * rate, emit);
  if (t.swing) {
    const [x, y, w, h] = t.swing.rect;
    const box = [t.x + (t.face > 0 ? x : -x - w), t.y + y, w, h];
    t.hit = box;
    if (!t.swing.done && overlap(box, rect(p))) {
      t.swing.done = true;
      hurt(s, p, t.action?.damage ?? t.damage, t.face);
    }
    if ((t.swing.left -= dt) <= 0) t.swing = t.hit = null;
  }
  if (t.roll) {
    t.roll.left -= dt;
    t.roll.cool -= dt;
    if (t.roll.cool <= 0 && Math.abs(p.x - t.x) < t.roll.radius + p.w / 2 && level) {
      hurt(s, p, t.damage, Math.sign(p.x - t.x) || 1);
      t.roll.cool = t.roll.every;
    }
    if (t.roll.left <= 0) t.roll = null;
  }
  if (t.action && t.time >= duration(t.action.clip)) {
    if (t.action.kind === "death") {
      if ((t.action.left -= dt) <= 0) t.gone = true;
    } else {
      if (t.action.kind === "draw") t.armed = true;
      if (t.action.kind === "burrow") t.underground = true;
      t.action = null;
      t.moved = 0;
    }
  }
}
