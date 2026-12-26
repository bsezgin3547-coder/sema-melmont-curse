import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { world, step } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import "../game/bosses/index.js";
import { startEncounter, Snough } from "../game/snough-combat.js";

const input = { dir: 0, tap: () => false };
// Stand-in for the model: every anchor sits in front of Snough at chest height.
const anchor = (_, a) => [a.x + a.face * 47, a.y - 45];
function arena({ phase = 1, god = false } = {}) {
  const s = world(structuredClone(data));
  const f = startEncounter(s, "snough.test", { anchor });
  if (phase === 2) f.setPhase(2);
  f.ai = false;
  s.god = god;
  return { s, f, p: s.p, b: f.boss };
}
const run = (s, seconds) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(s, input, 1 / 60);
};
const until = (s, done, limit = 30) => {
  for (let i = 0; i < limit * 60; i++) {
    if (done()) return;
    step(s, input, 1 / 60);
  }
  assert.fail("koşul gerçekleşmedi");
};

test("phase II starts once at half health and one big blow cannot skip it", () => {
  const { s, f, b } = arena();
  hurt(s, b, 99999, 1);
  assert.equal(b.hp, f.threshold);
  run(s, 0.1);
  assert.equal(f.act.kind, "transition");
  b.immune = 0;
  hurt(s, b, 50, 1);
  assert.equal(b.hp, f.threshold);
  run(s, 4);
  assert.equal(f.phase, 2);
  assert.equal(f.act, null);
  b.immune = 0;
  hurt(s, b, 50, 1);
  run(s, 0.5);
  assert.equal(f.act, null);
});

test("phase I and II axe attacks damage on their markers, and a dodge avoids them", () => {
  for (const [kind, phase, before, total] of [
    ["swing", 1, 0.8, (c) => c.swing.damage],
    ["slam", 1, 1.15, (c) => c.slam.damage],
    ["drag", 1, 1.8, (c) => c.drag.damage],
    ["combo", 2, 0.35, (c) => 2 * c.phase2.combo.damage + c.phase2.combo.lastDamage],
    ["spin", 2, 0.5, (c) => 3 * c.phase2.spin.damage],
  ]) {
    const { s, f, p, b } = arena({ phase });
    // Stay in reach while knockback would push the player away.
    const stay = () => (p.x = b.x - 45);
    stay();
    assert.ok(f.request(kind), kind);
    for (let i = 0; i < before * 60; i++) (stay(), step(s, input, 1 / 60));
    assert.equal(p.hp, p.max, kind + " early");
    until(s, () => (stay(), !f.act));
    assert.equal(p.max - p.hp, total(f.cfg), kind);
  }
  const { s, f, p, b } = arena();
  p.x = b.x - 45;
  f.request("swing");
  until(s, () => ((p.immune = 1), !f.act));
  assert.equal(p.hp, p.max);
});

test("only a real touch grabs; the throw releases safely and reset frees the player", () => {
  let { s, f, p, b } = arena({ phase: 2 });
  p.x = b.x - 300;
  f.request("grab");
  until(s, () => !f.act);
  assert.equal(f.captor, null);
  assert.equal(p.hp, p.max);
  p.x = b.x - 45;
  f.request("grab");
  until(s, () => f.captor);
  run(s, 0.3);
  assert.equal(p.y, Math.min(f.floor, b.y - 45 + p.h * 0.5));
  until(s, () => !f.captor);
  assert.equal(p.max - p.hp, f.cfg.phase2.grab.damage);
  assert.equal(p.y, f.floor);
  assert.ok(p.x > 0 && p.x < s.map.width);
  until(s, () => !f.act);
  p.x = b.x - b.face * -45;
  p.immune = 0;
  f.request("grab");
  until(s, () => f.captor);
  f.stop();
  assert.equal(f.captor, null);
  assert.equal(p.y, f.floor);
  assert.ok(!s.actors.includes(b));
});

test("a missed combo finisher sticks the axe and leaves him open", () => {
  const { s, f, p, b } = arena({ phase: 2 });
  p.x = b.x - 400;
  f.request("combo");
  until(s, () => f.act?.kind === "stuck");
  run(s, 0.2);
  assert.equal(b.damageScale, f.cfg.phase2.vulnerable);
  until(s, () => !f.act);
  assert.equal(b.damageScale, 1);
});

const drop = (setup) => {
  const w = arena({ phase: 2 });
  w.p.x = 500;
  w.f.request("execution");
  until(w.s, () => w.f.act.stage === "lock");
  setup(w);
  until(w.s, () => w.f.act?.stage === "recover" || !w.p.hp || w.p.hp === w.p.max && w.f.act === null);
  return w;
};
test("execution: leaves the screen, locks, kills directly, shocks around and can be escaped", () => {
  const { s, f, p, b } = arena({ phase: 2 });
  p.x = 200;
  f.request("execution");
  until(s, () => f.act.stage === "track");
  assert.ok(b.y < s.camera.y);
  assert.equal(b.untargetable, 1);
  p.x = 600;
  until(s, () => f.act.stage === "lock");
  assert.equal(f.act.target, 600);
  p.x = 700;
  run(s, 0.3);
  assert.equal(f.act.target, 600);
  p.x = 600;
  const events = [];
  until(s, () => (events.push(...s.events.splice(0)), s.encounter !== f));
  assert.ok(events.some((e) => e.kind === "kill" && e.target === p.type));
  assert.equal(p.hp, p.max); // the world respawned him and removed the fight
  assert.equal(f.captor, null);

  const near = drop((w) => (w.p.x = w.f.act.target + 70));
  assert.equal(near.p.max - near.p.hp, near.f.cfg.phase2.execution.shock.damage);
  const jumping = drop((w) => {
    w.p.x = w.f.act.target + 70;
    until(w.s, () => w.f.act.stage === "dive");
    Object.assign(w.p, { y: w.f.floor - 60, vy: -250, ground: false });
  });
  assert.equal(jumping.p.hp, jumping.p.max);
  const away = drop((w) => (w.p.x = w.f.act.target + 250));
  assert.equal(away.p.hp, away.p.max);
  const god = drop((w) => (w.s.god = true));
  assert.equal(god.p.hp, god.p.max);
});

test("execution repeats 3-5 times, stays in the arena and ends vulnerable", () => {
  for (const edge of [20, 1080]) {
    const { s, f, p, b } = arena({ phase: 2, god: true });
    p.x = edge;
    f.request("execution");
    const drops = f.act.left;
    assert.ok(drops >= 3 && drops <= 5);
    const targets = new Set();
    let lands = 0,
      was;
    until(s, () => {
      if (f.act?.stage === "impact" && was !== "impact") lands++;
      was = f.act?.stage;
      if (f.act?.target !== undefined) targets.add(f.act.target);
      assert.ok(b.x >= f.cfg.margin && b.x <= s.map.width - f.cfg.margin);
      return f.act?.stage === "final";
    });
    assert.equal(lands, drops);
    assert.ok([...targets].every((x) => Math.abs(x - edge) < 1));
    run(s, 1);
    assert.equal(b.damageScale, f.cfg.phase2.vulnerable);
    assert.equal(b.y, f.floor);
    until(s, () => !f.act);
    assert.equal(b.damageScale, 1);
  }
});

test("story: one Snough at the last gate, victory after the death clip, one reward", () => {
  const s = world(structuredClone(data));
  initStory(s);
  initRpg(s);
  start(s, "s06.snough");
  for (let i = 0; i < 40 && !(s.encounter instanceof Snough); i++) {
    runStory(s);
    s.movie = s.title = s.node = null;
  }
  const f = s.encounter;
  assert.ok(f instanceof Snough);
  assert.equal(s.id, "s06.gate");
  assert.equal(current(s).do, "encounter");
  assert.equal(s.actors.filter((t) => t.type === "boss.snough").length, 1);
  f.anchorAt = anchor;
  s.p.x = 70;
  step(s, { dir: 0, tap: (k) => k === "use" }, 1 / 60);
  assert.equal(s.id, "s06.gate", "the door is shut during the fight");
  const souls = s.p.souls;
  f.setPhase(2);
  f.boss.immune = 0;
  hurt(s, f.boss, 99999, 1);
  run(s, 1);
  runStory(s);
  assert.equal(current(s).do, "encounter");
  run(s, 3);
  assert.equal(s.p.souls - souls, s.data.types["boss.snough"].loot);
  runStory(s);
  assert.equal(s.flags["boss.snough.down"], true);
  run(s, 1);
  assert.equal(s.p.souls - souls, s.data.types["boss.snough"].loot);
});
