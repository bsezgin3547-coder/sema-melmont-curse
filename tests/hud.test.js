import test from "node:test";
import assert from "node:assert/strict";
import { ease } from "../game/bar.js";
import { barLength, clock, count, slots } from "../game/hud.js";

test("bar fill follows the value and leaves a draining trail", () => {
  const bar = ease({}, 1, 0.016);
  ease(bar, 0.5, 0.016);
  assert(bar.shown < 1 && bar.shown > 0.5);
  assert.equal(bar.trail, 1);
  for (let i = 0; i < 180; i++) ease(bar, 0.5, 1 / 60);
  assert.equal(bar.shown, 0.5);
  assert.equal(bar.trail, 0.5);
  ease(bar, 0.9, 1 / 60);
  assert.equal(bar.trail, bar.shown);
});
test("bar length grows with the maximum and stays on screen", () => {
  assert.equal(barLength(200, 150, 150), 200);
  assert.equal(barLength(200, 225, 150), 300);
  assert.equal(barLength(200, 900, 150), 400);
});
test("slot counts and timer text", () => {
  assert.equal(count({ water5: 1, water20: 2 }, slots[1].items), 3);
  assert.equal(count({}, slots[2].items), 0);
  assert.equal(clock(299.2), "5:00");
  assert.equal(clock(61), "1:01");
});
