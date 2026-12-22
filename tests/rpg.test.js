import test from "node:test";
import assert from "node:assert/strict";
import d from "../game/project.json" with { type: "json" };
import { world } from "../engine/world.js";
import { initStory } from "../engine/story.js";
import { Input } from "../engine/input.js";
import { Mixer } from "../engine/audio.js";
import { initRpg, spin, cost, useItem, learn, elapse } from "../engine/rpg.js";
import { encode, decode, save } from "../engine/save.js";
function setup() {
  let s = world(d);
  initRpg(s);
  initStory(s);
  return s;
}
test("locks, thresholds, water and insufficient funds", () => {
  let s = setup(),
    w = s.rpg.wheel;
  s.cfg.spin = 100;
  s.p.souls = 5000;
  for (let i = 0; i < 4; i++) spin(s);
  assert.equal(w.negative.length, 2);
  w.positive[0].lock = w.positive[1].lock = true;
  let first = w.positive[0];
  assert.equal(cost(s), 120);
  for (let i = 0; i < 10; i++) spin(s);
  assert.equal(w.positive.length, 5);
  assert.equal(first, w.positive[0]);
  for (let m of [5, 10, 20]) {
    useItem(s, "water" + m);
    assert.equal(w.seconds, 60 * m);
    elapse(s, m * 60);
    assert(!w.seconds);
  }
  s.p.souls = 0;
  assert(!spin(s));
});
test("version, gear, perks and recovery", () => {
  let s = setup();
  useItem(s, "blade");
  assert(!learn(s, "wind"));
  learn(s, "air");
  assert(learn(s, "wind"));
  let storage = new Map();
  storage.getItem = storage.get;
  storage.setItem = storage.set;
  let args = [s, new Input(), new Mixer([])];
  save(storage, ...args);
  save(storage, ...args);
  assert.deepEqual(decode(d, storage.get("ghost.backup")).s.rpg, s.rpg);
  for (let v of [
    "{",
    '{"saveVersion":2}',
    encode(...args).replace("bonus", "invalid"),
  ])
    assert.throws(() => decode(d, v));
});
