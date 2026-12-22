import test from "node:test";
import assert from "node:assert/strict";
import { world, step, enter } from "../engine/world.js";
import d from "../game/project.json" with { type: "json" };
import { Input } from "../engine/input.js";
test("atomic doors and travel", () => {
  let s = world(d),
    i = new Input();
  assert.throws(() => enter(s, "missing"));
  assert.equal(s.id, "village");
  s.p.x = s.map.doors[0].x;
  i.key("KeyE", true);
  step(s, i, 0.016);
  assert(s.map.travel);
  i.clear();
  for (let j = 0; j < 300; j++) step(s, i, 1 / 60);
  assert.equal(s.id, "field");
  assert(s.discovered.includes("field"));
});
test("all spawn references", () => {
  let s = world(d);
  for (let m of Object.values(d.maps))
    for (let door of m.doors) enter(s, door.target, door.spawn);
});
test("walk across connected slopes both ways", () => {
  let s = world(d),
    i = new Input();
  i.key("KeyD", true);
  for (let j = 0; j < 330; j++) step(s, i, 1 / 60);
  assert(s.p.x > 1580, "blocked at " + s.p.x);
  i.clear();
  i.key("KeyA", true);
  for (let j = 0; j < 330; j++) step(s, i, 1 / 60);
  assert(s.p.x < 160, "blocked at " + s.p.x);
});
