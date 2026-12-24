import test from "node:test";
import assert from "node:assert/strict";
import d from "../game/project.json" with { type: "json" };
import { world } from "../engine/world.js";
import { initStory } from "../engine/story.js";
import { initRpg, learn } from "../engine/rpg.js";
import { layout, perkState, describe, wheelSlots } from "../game/growth.js";

test("tree follows the perk data", () => {
  const { places, columns, rows } = layout(d.perks);
  assert.equal(columns, 3);
  assert.equal(rows, 2);
  assert.deepEqual(places.wind, { x: places.air.x, y: 1 });
  const fork = layout({ a: {}, b: { requires: "a" }, c: { requires: "a" } });
  assert.deepEqual(fork.places.a, { x: 0.5, y: 0 });
});
test("node states and generated description", () => {
  const s = world(d);
  initStory(s);
  initRpg(s);
  assert.equal(perkState(s, "wind"), "locked");
  s.p.souls = 0;
  assert.equal(perkState(s, "air"), "short");
  s.p.souls = 500;
  assert.equal(perkState(s, "air"), "open");
  learn(s, "air");
  assert.equal(perkState(s, "air"), "learned");
  assert.equal(perkState(s, "wind"), "open");
  assert.match(describe(d, "wind"), /Rüzgâr \+8 · önce/);
});
test("five positive and two negative wheel slots", () => {
  const slots = wheelSlots({ positive: [{ stat: "aura", value: 1 }], negative: [{ stat: "bonus", value: -1 }], seconds: 10 });
  assert.equal(slots.length, 7);
  assert.equal(slots.filter((a) => a.result).length, 2);
  assert.equal(slots[5].paused, true);
});
