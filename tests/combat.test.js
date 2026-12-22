import test from "node:test";
import assert from "node:assert/strict";
import d from "../game/project.json" with { type: "json" };
import { entity } from "../engine/animation.js";
import { hurt, fire, projectiles, tick } from "../engine/combat.js";
import { think } from "../engine/ai.js";
function setup() {
  return {
    data: d,
    cfg: d.settings,
    events: [],
    camera: {},
    p: { ...entity(d, "hero", 100, 460), souls: 0 },
    actors: [],
    shots: [],
    areas: [],
    effects: [],
    map: d.maps.village,
  };
}
test("spirit and single kill", () => {
  let s = setup(),
    t = entity(d, "ghost", 120, 460);
  hurt(s, t, 500, 1);
  assert(t.hp);
  t.bound = 1;
  hurt(s, t, 500, 1);
  hurt(s, t, 500, 1);
  assert.equal(s.events.length, 1);
});
test("fast acid, expiry", () => {
  let s = setup();
  fire(s, entity(d, "ghoul", 20, 460), "acid");
  s.shots[0].vx = 10000;
  projectiles(s, 0.02);
  assert.equal(s.areas.length, 1);
  assert(s.p.hp < s.p.max);
  projectiles(s, 5);
  assert(!s.areas.length);
});
test("boss phases", () => {
  let s = setup(),
    b = entity(d, "boss", 140, 460);
  b.hp = 10;
  think(s, b, 0.016);
  assert.equal(b.phase, 3);
  assert.equal(s.shots.length, 1);
});
