import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { world, step } from "../engine/world.js";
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
  b.hp = f.seen = 300;
  assert.equal(f.request("absorb"), false);
  p.infection = 80;
  assert.ok(f.request("absorb"));
  run(s, 2);
  assert.ok(b.hp > 300 && p.infection < 80);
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
