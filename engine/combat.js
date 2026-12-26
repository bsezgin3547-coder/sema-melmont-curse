import { inside, rect, move, overlap } from "./core.js";
import { play, advance, duration } from "./animation.js";
import { has } from "./features.js";
export function hurt(s, t, n, dir) {
  if (t.untargetable > 0 || t.damageBlocked?.()) return;
  // A raised guard stops frontal damage; thorned guards answer a close attacker.
  if (t.guard > 0 && dir === -t.face) {
    if (t.thorns && Math.abs(s.p.x - t.x) < t.thorns.radius)
      hurt(s, s.p, t.thorns.damage, -dir);
    s.effects.push({ x: t.x + t.face * 10, y: t.y - t.h / 2, color: "#cfd8ff", life: 0.12 });
    return;
  }
  if (
    t.immune > 0 ||
    t.hp <= 0 ||
    (t.spirit && !t.bound) ||
    (t === s.p && s.god)
  )
    return;
  t.hp = Math.max(t.minHP ?? 0, t.hp - n * (t.damageScale ?? 1));
  t.immune = s.cfg.immunity;
  t.push = dir * s.cfg.knockback;
  s.camera.shake = 5;
  if (!t.hp) {
    t.state = "dead";
    s.events.push({ kind: "kill", target: t.type });
    if (t !== s.p) s.p.souls += t.loot || 0;
  }
}
export function fire(s, p, id, anchor) {
  let a = s.data.shots[id],
    point = anchor || a.mouth;
  s.shots.push({
    ...a,
    x: p.x + p.face * point[0],
    y: p.y + point[1],
    vx: p.face * a.speed,
    ally: p === s.p,
  });
}
export function projectiles(s, dt) {
  for (let a of s.shots) {
    let travel = Math.min(a.life, dt);
    a.life -= dt;
    a.vy += a.gravity * travel;
    // bounded travel per sample through the segment
    let n = Math.ceil(Math.hypot(a.vx, a.vy) * travel) || 1;
    for (let i = 0; i < n; i++) {
      a.x += (a.vx * travel) / n;
      a.y += (a.vy * travel) / n;
      let t = (a.ally ? s.actors : [s.p]).find(
        (t) =>
          t.role !== "npc" &&
          t.hp &&
          !(t.untargetable > 0) &&
          (!t.spirit || t.bound) &&
          inside(a.x, a.y, rect(t)),
      );
      if (
        t ||
        s.map.solid.some((r) => inside(a.x, a.y, r)) ||
        s.map.slopes.some(
          ([l, y, r, z]) =>
            a.x >= l && a.x <= r && a.y >= y + ((a.x - l) * (z - y)) / (r - l),
        )
      ) {
        if (t) hurt(s, t, a.damage, Math.sign(a.vx));
        a.life = 0;
        s.effects.push({ x: a.x, y: a.y, life: 0.22, color: a.color });
        if (a.area)
          s.areas.push({
            x: a.x,
            y: a.y,
            life: a.area,
            damage: a.damage,
            ally: a.ally,
            cool: 0,
          });
        break;
      }
    }
  }
  s.shots = s.shots.filter((a) => a.life > 0);
  for (let a of s.areas) {
    a.life -= dt;
    a.cool -= dt;
    if (a.life > 0 && a.cool <= 0) {
      for (let t of a.ally ? s.actors : [s.p])
        if (
          t.role !== "npc" &&
          Math.abs(t.x - a.x) < (a.radius ?? 50) &&
          Math.abs(t.y - a.y) < 65
        )
          hurt(s, t, a.damage, 0);
      a.cool = s.cfg.areaDelay;
    }
  }
  s.areas = s.areas.filter((a) => a.life > 0);
}
export function tick(t, dt) {
  t.age += dt;
  for (let key of [
    "immune",
    "bound",
    "cool",
    "dash",
    "dashCool",
    "bless",
    "chain",
    "reveal",
    "stun",
  ])
    t[key] = Math.max(0, (t[key] || 0) - dt);
  t.push = (t.push || 0) * 0.82;
}
export function control(s, i, dt) {
  let { p, cfg, data } = s;
  tick(p, dt);
  if (i.dir && !p.dash) p.face = Math.sign(i.dir);
  const can = (id) => has(data, id);
  if (i.tap("jump") && (p.ground || p.jumps < (p.extraJump ? 2 : 1))) {
    p.vy = -cfg.jump;
    p.jumps++;
    p.ground = false;
  }
  if (can("dash") && i.tap("dash") && !p.dashCool && (p.ground || p.airDash)) {
    p.dash = cfg.dashTime;
    p.dashCool = cfg.dashDelay;
    p.immune = cfg.dashShield;
  }
  if (can("mask") && i.tap("mask")) p.mask = !p.mask;
  if (can("prayer") && i.tap("pray") && !p.bless && p.mana >= cfg.prayerCost) {
    p.mana -= cfg.prayerCost;
    p.bless = cfg.prayerDelay;
    for (let t of s.actors)
      if (t.spirit && Math.abs(p.x - t.x) < cfg.prayerRange + (p.aura || 0)) {
        t.reveal = cfg.revealTime;
        if (p.mask) t.bound = cfg.bindTime;
      }
  }
  p.mana = Math.min(100, p.mana + dt * cfg.regen * (p.regenFactor ?? 1));
  if (!p.cool) {
    if (can("ranged") && i.tap("shoot") && p.mana >= cfg.shotCost) {
      fire(s, p, data.wind);
      s.shots.at(-1).damage += p.wind || 0;
      p.mana -= cfg.shotCost;
      p.cool = cfg.shotDelay;
    } else if ((can("whip") && i.tap("whip")) || (can("sword") && i.tap("sword"))) {
      p.whip = can("whip") && i.tap("whip");
      p.combo = p.chain ? (p.combo % 3) + 1 : 1;
      p.chain = cfg.comboTime;
      play(p, data.clips[p.attackClip] || data.clips.attack);
      p.cool = duration(p.clip) / (p.clip.speed ?? 1);
      let hook =
        p.whip &&
        s.map.grapples.find(
          ([x, y]) => Math.hypot(x - p.x, y - p.y) < cfg.grapple,
        );
      if (hook) {
        p.push = (hook[0] - p.x) * 10;
        p.vy = -cfg.jump * 1.32;
      }
    }
  }
  p.vx = p.dash ? p.face * cfg.dash : i.dir * cfg.speed + p.push;
  if (p.dash) p.vy = 0;
  move(p, s.map, dt, p.dash ? 0 : cfg.gravity);
  advance(p, dt, (e) => {
    if (e.kind === "hit") {
      let [x, y, w, h] = e.rect;
      if (p.whip) w = cfg.whip + (p.reach || 0);
      p.hit = [p.x + (p.face > 0 ? x : -x - w), p.y + y, w, h];
      for (let t of s.actors) {
        if (t.role !== "npc" && overlap(p.hit, rect(t)))
          hurt(
            s,
            t,
            Math.round(
              (cfg.damage + (p.bonus || 0)) *
                (p.whip ? cfg.whipFactor : 1) *
                (p.ground ? 1 : cfg.airFactor) *
                (1 + cfg.comboFactor * (p.combo - 1)),
            ),
            p.face,
          );
      }
    } else if (e.kind === "projectile") {
      let frame = p.clip.frames[Math.floor(e.time * p.clip.fps)],
        a = frame.anchors?.[e.anchor];
      fire(
        s,
        p,
        e.target,
        a?.map((v, i) => (v - frame.foot[i]) * p.clip.scale),
      );
    } else if (e.kind === "impulse") p.vy = e.value;
    else if (e.kind === "invulnerability") p.immune = e.value;
    else if (e.kind === "cameraShake") s.camera.shake = e.value;
    else s.events.push(e);
  });
  if (p.clip && !p.clip.loop && p.time >= duration(p.clip)) {
    p.clip = null;
    p.hit = null;
  }
}
