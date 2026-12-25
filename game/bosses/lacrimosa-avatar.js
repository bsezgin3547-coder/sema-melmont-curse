// Phase III uses the same actors, rig renderer, fixed timestep and damage path as the hands.
import { advance } from "../../engine/animation.js";
import { move, rect, overlap } from "../../engine/core.js";
import { hurt, tick } from "../../engine/combat.js";

export const attacks = ["stomp", "double_swipe", "crawl_start", "body_slam"];

export function avatarAttack(f, a, attack) {
  if (
    a.kind !== "avatar" ||
    !a.hp ||
    !attacks.includes(attack) ||
    !["idle", "walk"].includes(a.state)
  )
    return false;
  a.face = Math.sign(f.s.p.x - a.x) || a.face;
  a.chargeHit = false;
  f.clip(a, attack);
  return true;
}

function marker(f, a, id) {
  const s = f.s;
  if (id === "vulnerable") a.damageScale = f.cfg.fallenDamageScale;
  // Single impulses at the clip markers. The charge can connect only once per run.
  const charge = a.state === "crawl_run" && id.startsWith("hand_impact");
  if (charge && a.chargeHit) return;
  if (!charge && !["impact", "impact_1", "impact_2"].includes(id)) return;
  const slam = a.state === "body_slam";
  const reach = slam ? 100 : a.state === "stomp" ? 64 : 92;
  const height = slam || charge ? 75 : 95;
  const hit = [
    slam ? a.x - reach : a.x + (a.face > 0 ? -20 : 20 - reach),
    a.y - height,
    slam ? reach * 2 : reach,
    height,
  ];
  if (!overlap(hit, rect(s.p))) return;
  hurt(s, s.p, f.cfg.avatarDamage, a.face);
  if (charge) a.chargeHit = true;
}

function updateAvatar(f, a, dt) {
  const { s, cfg } = f;
  tick(a, dt);
  if (!a.hp && a.state !== "death") f.clip(a, "death");
  const locomotion = a.state === "walk" || a.state === "idle";
  const dx = s.p.x - a.x;
  if (locomotion && f.ai) {
    a.face = Math.sign(dx) || a.face;
    a.rest -= dt;
    if (a.rest <= 0 && Math.abs(dx) < 110)
      avatarAttack(f, a, attacks[a.turn++ % attacks.length]);
    else if (a.rest <= 0 && Math.abs(dx) > 220)
      avatarAttack(f, a, "crawl_start");
    else if (a.state === "idle" && Math.abs(dx) > 65) f.clip(a, "walk");
    else if (a.state === "walk" && Math.abs(dx) <= 65) f.clip(a, "idle");
  }
  a.vx =
    a.face *
    (a.state === "crawl_run"
      ? cfg.avatarCharge
      : a.state === "walk" && f.ai
        ? cfg.avatarWalk
        : 0);
  move(a, s.map, dt, s.cfg.gravity);
  a.clock += dt;
  advance(a, dt, (e) => marker(f, a, e.id));
  if (a.state === "crawl_run" && a.clock >= cfg.chargeSeconds)
    f.clip(a, "crawl_end");
  if (a.state === "fallen_idle" && a.clock >= cfg.fallenSeconds) {
    a.damageScale = 1;
    f.clip(a, "get_up");
  }
  if (a.clip.loop || a.time < a.clip.duration) return;
  if (a.state === "death") {
    a.gone = true;
    return;
  }
  if (a.state === "body_slam") {
    a.damageScale = cfg.fallenDamageScale;
    f.clip(a, "fallen_idle");
  } else if (a.state === "crawl_start") f.clip(a, "crawl_run");
  else {
    a.rest = cfg.avatarCooldown;
    f.clip(a, "idle");
  }
}

export function updateFinalPhase(f, dt) {
  const { boss, cfg } = f;
  advance(boss, dt, () => {});
  if (!f.finalSpawned) {
    if (boss.time < boss.clip.duration) return;
    f.clip(boss, "phase3_idle");
    f.finalSpawned = true;
    for (let i = 0; i < cfg.avatarCount; i++) {
      const a = f.actor(
        "avatar",
        Math.max(40, boss.x - 100 - 75 * i),
        cfg.avatarHP,
      );
      a.turn = i;
      a.rest = cfg.avatarCooldown;
      f.clip(a, "spawn");
    }
  }
  for (const a of f.hands) updateAvatar(f, a, dt);
  f.hands = f.hands.filter((a) => !a.gone);
  if (f.hands.length) return;
  boss.minHP = 0;
  if (cfg.finish === "avatars") {
    boss.hp = 0;
    f.s.events.push({ kind: "kill", target: boss.type });
    f.stop();
  }
}
