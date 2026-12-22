import test from "node:test";
import assert from "node:assert/strict";
import { advance, play, pose, visual } from "../engine/animation.js";
import d from "../game/project.json" with { type: "json" };
import { manifest } from "../tools/manifest.js";
test("event wrap", () => {
  let p = {},
    log = [];
  play(p, {
    frames: [{}],
    fps: 1,
    loop: true,
    events: [{ time: 0 }, { time: 0.5 }],
  });
  advance(p, 2.25, (e) => log.push(e.time));
  advance(p, 0, (e) => log.push(e.time));
  assert.deepEqual(log, [0, 0.5, 0, 0.5, 0]);
});
test("fixture and fallback", () => {
  assert.equal(pose(d.rig.bones, {}).arm.y, -38);
  assert.throws(() => pose([{ id: "a", parent: "a" }], {}));
  assert.equal(visual({}, { age: 0 }, d, {}, "sprite"), false);
  assert(manifest().some((a) => a.id === "dummy"));
});
