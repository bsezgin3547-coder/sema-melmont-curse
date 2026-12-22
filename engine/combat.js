import { inside, rect, move } from "./core.js";
import { play, advance, duration } from "./animation.js";
export function hurt(s, t, n, dir) {
  if (
    t.immune > 0 ||
    t.hp <= 0 ||
    (t.spirit && !t.bound) ||
    (t === s.p && s.god)
  )
    return;
  t.hp = Math.max(0, t.hp - n);
  t.immune = s.cfg.immunity;
  t.push = dir * 165;
  s.camera.shake = 5;
  if (!t.hp) {
    t.state = "dead";
    s.events.push({ kind: "kill", target: t.type });
    if (t !== s.p) s.p.souls += t.loot || 0;
  }
}
export function fire(s, p, id) {
  let a = s.data.shots[id];
  s.shots.push({
    ...a,
    x: p.x + p.face * a.mouth[0],
    y: p.y + a.mouth[1],
    vx: p.face * a.speed,
    ally: p === s.p,
  });
}
export function projectiles(s, dt) {
  for (let a of s.shots) {
    a.life -= dt;
    a.vy += a.gravity * dt;
    // bounded travel per sample through the segment
    let n = Math.ceil(Math.hypot(a.vx, a.vy) * dt) || 1;
    for (let i = 0; i < n; i++) {
      a.x += (a.vx * dt) / n;
      a.y += (a.vy * dt) / n;
      let t = (a.ally ? s.actors : [s.p]).find(
        (t) =>
          t.role !== "npc" &&
          t.hp &&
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
    if (
      a.cool <= 0 &&
      Math.abs(s.p.x - a.x) < 50 &&
      Math.abs(s.p.y - a.y) < 65
    ) {
      hurt(s, s.p, a.damage, 0);
      a.cool = 0.65;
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
  if (i.tap("jump") && (p.ground || p.jumps < (p.extraJump ? 2 : 1))) {
    p.vy = -cfg.jump;
    p.jumps++;
    p.ground = false;
  }
  if (i.tap("dash") && !p.dashCool && (p.ground || p.airDash)) {
    p.dash = 0.16;
    p.dashCool = cfg.dashDelay;
    p.immune = 0.2;
  }
  if (i.tap("mask")) p.mask = !p.mask;
  if (i.tap("pray") && !p.bless && p.mana >= cfg.prayerCost) {
    p.mana -= cfg.prayerCost;
    p.bless = 1;
    for (let t of s.actors)
      if (t.spirit && Math.abs(p.x - t.x) < cfg.prayerRange + (p.aura || 0)) {
        t.reveal = 6;
        if (p.mask) t.bound = 5;
      }
  }
  p.mana = Math.min(100, p.mana + dt * cfg.regen);
  if (!p.cool) {
    if (i.tap("shoot") && p.mana >= cfg.shotCost) {
      fire(s, p, data.wind);
      p.mana -= cfg.shotCost;
      p.cool = 0.35;
    } else if (i.tap("whip") || i.tap("sword")) {
      p.whip = i.tap("whip");
      p.combo = p.chain ? (p.combo % 3) + 1 : 1;
      p.chain = 0.7;
      play(p, data.clips.attack);
      p.cool = duration(p.clip);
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
        let [l, b] = p.hit;
        if (
          t.role !== "npc" &&
          t.x + t.w / 2 >= l &&
          t.x - t.w / 2 <= l + w &&
          t.y >= b &&
          t.y - t.h <= b + h
        )
          hurt(
            s,
            t,
            Math.round(
              (cfg.damage + (p.bonus || 0)) *
                (p.whip ? 0.75 : 1) *
                (p.ground ? 1 : 1.3) *
                (1 + 0.2 * (p.combo - 1)),
            ),
            p.face,
          );
      }
    } else if (e.kind === "projectile") fire(s, p, e.target);
    else if (e.kind === "impulse") p.vy = e.value;
    else if (e.kind === "invulnerability") p.immune = e.value;
    else if (e.kind === "cameraShake") s.camera.shake = e.value;
    else s.events.push(e);
  });
  if (p.clip && p.time >= duration(p.clip)) {
    p.clip = null;
    p.hit = null;
  }
}
