import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { world, step } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import { encode, decode } from "../engine/save.js";
import { Input } from "../engine/input.js";
import "../game/bosses/index.js";
import { startEncounter } from "../game/plague-doctor-combat.js";

const input = { dir: 0, tap: () => false };
// Stand-in for the model: every anchor sits in front of the doctor at chest height.
const anchor = (_, a, name) => [a.x + a.face * 30, name === "staff_butt" ? a.y : a.y - 30];
function arena({ god = true } = {}) {
  const s = world(structuredClone(data));
  const f = startEncounter(s, "plague_doctor.test", { anchor });
  f.ai = false;
  s.god = god;
  return { s, f, p: s.p, b: f.boss };
}
const run = (s, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(s, input, 1 / 60);
};

test("nothing starts before the model can give anchors", () => {
  const s = world(structuredClone(data));
  const f = startEncounter(s, "plague_doctor.test", { anchor: () => null });
  run(s, 6);
  assert.equal(f.act, null);
  assert.equal(f.request("swipe"), false);
});

test("staff hits and the projectile land once, on their markers", () => {
  for (const [kind, gap, before, after] of [["swipe", 40, 0.6, 1], ["slam", 40, 0.9, 1.3], ["projectile", 150, 0.6, 2]]) {
    const { s, f, p, b } = arena({ god: false });
    p.x = b.x - gap;
    assert.ok(f.request(kind));
    run(s, before);
    assert.equal(p.hp, p.max, kind + " early");
    run(s, after);
    assert.equal(p.hp, p.max - f.cfg[kind].damage, kind);
    assert.equal(p.infection, f.cfg[kind].infection, kind);
  }
});

test("infection thresholds drain health, slow stamina and decay", () => {
  const { s, f, p } = arena({ god: false });
  p.infection = 24;
  run(s, 0.5);
  assert.equal(p.hp, p.max);
  f.infect(36);
  p.mana = 10;
  run(s, 1);
  assert.ok(p.hp < p.max);
  assert.ok(Math.abs(p.mana - 10 - s.cfg.regen * f.cfg.infection.regenFactor) < 0.3);
  f.infect(100);
  const hp = p.hp;
  run(s, 1);
  assert.ok(hp - p.hp > f.cfg.infection.fullDps * 0.9);
  run(s, 3);
  assert.ok(p.infection < 100);
});

test("only different chemicals react, and the blast is delayed", () => {
  const { s, f, p } = arena({ god: false });
  p.x = 100;
  f.spill(400, 0);
  f.spill(420, 0);
  assert.equal(f.reactions.length, 0);
  p.x = 380;
  f.spill(380, 1);
  assert.equal(f.reactions.length, 1);
  p.hp = p.max;
  f.pools = [];
  run(s, f.cfg.reaction.warn - 0.2);
  assert.equal(p.hp, p.max);
  run(s, 0.4);
  assert.equal(p.hp, p.max - f.cfg.reaction.damage);
});

test("vial, swarm and fog: the doctor hides, reappears away and pays nothing twice", () => {
  const { s, f, p, b } = arena();
  p.x = 400;
  assert.ok(f.request("vial"));
  run(s, 3);
  assert.equal(f.pools.length, 1);
  assert.ok(f.request("swarm") || (run(s, 1), f.request("swarm")));
  run(s, 1.1);
  assert.equal(f.swarms.length, 1);
  run(s, 3);
  assert.ok(p.infection > 0);
  assert.ok(f.request("cloud"));
  const seen = [];
  for (let i = 0; i < 600 && f.act; i++) {
    step(s, input, 1 / 60);
    const now = f.hidden ? "hidden" : f.clip;
    if (seen.at(-1) !== now) seen.push(now);
  }
  assert.deepEqual(seen, ["poison_cloud", "vanish", "hidden", "emerge", "idle"]);
  assert.ok(!b.untargetable);
  assert.ok(Math.abs(b.x - p.x) >= f.cfg.fog.distance - 1);
  run(s, 3);
  assert.equal(f.act, null);
  assert.ok(!f.hidden);
});

test("absorb heals only from real infection and a hit interrupts it", () => {
  const { s, f, p, b } = arena();
  b.hp = f.seen = 400;
  assert.equal(f.request("absorb"), false);
  p.infection = 80;
  assert.ok(f.request("absorb"));
  run(s, 2);
  assert.ok(b.hp > 400 && p.infection < 80);
  b.hp -= 10;
  run(s, 0.1);
  const hp = b.hp;
  run(s, 1);
  assert.equal(b.hp, hp);
  run(s, 3);
  assert.equal(f.act, null);
});

test("death, reset, respawn and leaving remove every hazard and debuff", () => {
  const dirty = () => {
    const world = arena();
    const { f, p } = world;
    f.spill(400, 0);
    f.fogs.push({ x: 400, life: 5, radius: 90 });
    f.swarms.push({ x: 0, y: 0, life: 5 });
    f.shots.push({ x: 500, y: 300, vx: 0, vy: 0, life: 5 });
    p.infection = 80;
    run(world.s, 0.1);
    return world;
  };
  const clean = (f, p) => {
    assert.equal(f.pools.length + f.fogs.length + f.swarms.length + f.shots.length + f.vials.length, 0);
    assert.equal(p.infection, 0);
    assert.equal(p.regenFactor, undefined);
  };
  let { s, f, p, b } = dirty();
  b.hp = 0;
  run(s, 6);
  clean(f, p);
  assert.equal(f.clip, "death");
  ({ s, f, p } = dirty());
  const next = startEncounter(s, "plague_doctor.test", { anchor });
  clean(f, p);
  assert.equal(s.actors.filter((t) => t.rig3d).length, 1);
  assert.notEqual(next, f);
  ({ s, f, p } = dirty());
  s.god = false;
  p.hp = 0;
  run(s, 0.1);
  clean(f, p);
  assert.equal(s.encounter, null);
  assert.equal(s.camera.zoom, 2.1);
});

test("Sema's sword reaches the hovering doctor", () => {
  const { s, p, b } = arena();
  p.x = b.x - 35;
  p.face = 1;
  let press = true;
  const swing = { dir: 0, tap: (k) => k === "sword" && press };
  for (let i = 0; i < 40; i++) {
    step(s, swing, 1 / 60);
    press = false;
  }
  assert.ok(b.hp < b.max);
});

function phase2(options) {
  const all = arena(options);
  all.f.setPhase(2);
  return all;
}

test("one huge blow stops at the threshold; the transition plays once and clears hazards", () => {
  const { s, f, p, b } = arena();
  f.spill(400, 0);
  f.swarms.push({ x: 0, y: 0, life: 9 });
  p.infection = 60;
  hurt(s, b, 9999, 1);
  assert.equal(b.hp, f.threshold);
  run(s, 0.1);
  assert.equal(f.clip, "phase2_transition");
  assert.ok(b.untargetable > 0);
  assert.equal(f.pools.length + f.swarms.length, 0);
  assert.ok(p.infection > 55);
  assert.equal(f.request("swipe"), false);
  run(s, 4);
  assert.ok(b.untargetable > 0);
  run(s, 3.2);
  assert.equal(f.phase, 2);
  assert.equal(f.clip, "phase2_idle");
  assert.equal(f.act, null);
  assert.equal(f.request("vial"), false);
});

test("phase II attacks: lunge closes in, the double swipe hits twice, the burst infects", () => {
  for (const [kind, gap, hits] of [["lunge", 160, 1], ["double", 45, 2], ["burst", 80, 1]]) {
    const { s, f, p, b } = phase2({ god: false });
    f.cfg.phase2.self.dps = 0;
    p.x = b.x - gap;
    const x = b.x;
    assert.ok(f.request(kind));
    run(s, 0.3);
    assert.equal(p.hp, p.max, kind + " early");
    run(s, 2.2);
    // Infection drain may take a sliver on top of the listed blows.
    const lost = p.max - p.hp,
      listed = hits * f.cfg.phase2[kind].damage;
    assert.ok(lost >= listed && lost < listed + 3, kind + " " + lost);
    assert.ok(p.infection > 0);
    if (kind === "lunge") assert.ok(x - b.x > 80);
  }
});

test("the serum drains him without killing, and coughing opens a window", () => {
  const { s, f, b } = phase2();
  const hp = b.hp;
  run(s, 2);
  assert.ok(hp - b.hp > 3.5);
  b.hp = f.seen = 2;
  run(s, 3);
  assert.equal(b.hp, 1);
  b.hp = f.seen = 200;
  assert.ok(f.request("cough"));
  run(s, 1);
  assert.equal(b.damageScale, f.cfg.phase2.cough.damageScale);
  const before = b.hp;
  b.immune = 0;
  hurt(s, b, 10, 1);
  assert.equal(before - b.hp, 10 * f.cfg.phase2.cough.damageScale);
  run(s, 5);
  assert.equal(b.damageScale, 1);
  assert.equal(f.act, null);
  f.cfg.phase2.self.canKill = true;
  b.hp = f.seen = 0.5;
  run(s, 1);
  assert.equal(b.hp, 0);
});

test("the story waits for the death clip, pays once and cannot double the boss", () => {
  const s = world(structuredClone(data));
  initStory(s);
  initRpg(s);
  s.name = "Sema";
  start(s, "s01.clinic", 4);
  // An old save may still hold the placeholder that stood here.
  s.story.live["s01.clinic"] = [["boss.plague_doctor", 820, 460, "plague_doctor"]];
  runStory(s);
  const f = s.encounter;
  assert.equal(s.id, "s01.clinic");
  assert.equal(s.actors.filter((a) => a.type === "boss.plague_doctor").length, 1);
  assert.equal(current(s).do, "encounter");
  const loaded = decode(s.data, encode(s, new Input(), { levels: { main: 1, music: 1, sfx: 1, ambient: 1, dialogue: 1 } })).s;
  runStory(loaded);
  assert.equal(loaded.encounter.boss.hp, loaded.encounter.boss.max);
  const souls = s.p.souls;
  f.setPhase(2);
  f.boss.hp = 0;
  run(s, 3);
  runStory(s);
  assert.equal(current(s).do, "encounter");
  run(s, 2);
  runStory(s);
  assert.ok(s.flags["boss.plague_doctor.down"]);
  assert.equal(s.p.souls - souls, s.data.types["boss.plague_doctor"].loot);
  assert.equal(s.p.infection, 0);
  run(s, 1);
  runStory(s);
  assert.equal(s.p.souls - souls, s.data.types["boss.plague_doctor"].loot);
});

test("the AI keeps attacking after clips that hold their last pose (cloud, transition)", () => {
  const { s, f, p, b } = arena();
  // Alternate near and far, land a blow every few seconds, keep him inside the phase.
  const fight = (seconds) => {
    const started = [];
    let last;
    for (let i = 0; i < seconds * 60; i++) {
      if (i % 600 === 0) p.x = b.x - ((i / 600) % 2 ? 200 : 45);
      if (i % 240 === 120) b.hp -= 3;
      if (f.phase === 1 && b.hp < f.threshold + 40) b.hp = f.seen = b.max;
      if (f.phase === 2 && b.hp < 40) b.hp = f.seen = f.threshold;
      step(s, input, 1 / 60);
      if (f.act && f.act !== last) started.push({ kind: f.act.kind, at: i / 60 });
      last = f.act;
    }
    assert.ok(started.at(-1)?.at > seconds - 15, "phase " + f.phase + " stopped at " + started.at(-1)?.at);
    return new Set(started.map((a) => a.kind));
  };
  f.ai = true;
  const first = fight(120);
  for (const kind of ["swipe", "slam", "cloud", "projectile", "vial", "swarm", "absorb"]) assert.ok(first.has(kind), kind);
  // Reach phase II the way the game does, through the transition clip.
  b.hp = f.threshold;
  run(s, 12);
  assert.equal(f.phase, 2);
  const second = fight(90);
  for (const kind of ["lunge", "double", "burst", "cough"]) assert.ok(second.has(kind), kind);
});
