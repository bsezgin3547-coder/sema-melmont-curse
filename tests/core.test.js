import test from "node:test";
import assert from "node:assert/strict";
import { Clock, Camera, move, body } from "../engine/core.js";
import { Input } from "../engine/input.js";
test("fixed clock and pause", () => {
  for (let rate of [30, 144]) {
    let n = 0,
      c = new Clock();
    for (let i = 0; i < rate; i++) c.advance(1 / rate, () => n++);
    c.advance(8, () => n++, true);
    assert.equal(n, 60);
  }
});
test("wall ceiling one way slope and fall", () => {
  let m = {
    width: 900,
    solid: [
      [100, 0, 2, 300],
      [0, 40, 60, 5],
    ],
    oneWay: [[0, 180, 80]],
    slopes: [[200, 300, 300, 200]],
  };
  let p = body(50, 200);
  p.vx = 5000;
  move(p, m, 0.1, 0);
  assert.equal(p.x, 84);
  p = body(40, 220);
  p.vy = -5000;
  move(p, m, 0.1, 0);
  assert.equal(p.y, 105);
  p.vy = 4000;
  move(p, m, 0.1, 0);
  assert.equal(p.y, 180);
  p = body(200, 300);
  p.vx = 500;
  move(p, m, 0.1, 10);
  assert.equal(p.y, 250);
  p.vx = 800;
  move(p, m, 0.1, 10);
  assert(!p.ground);
});
test("input edges and disconnect", () => {
  let i = new Input();
  i.profile = 2;
  i.poll({ axes: [0.1], buttons: [{ pressed: true }] });
  assert(i.tap("jump"));
  i.end();
  assert(!i.tap("jump"));
  assert.equal(i.dir, 0);
  i.poll(null);
  assert(!i.has("jump"));
});
test("camera bound", () => {
  let c = new Camera();
  c.zoom = 1;
  c.follow({ x: 1200, y: 460 }, { width: 1400 }, 0);
  assert.deepEqual(c.world(0, 0), [440, 0]);
});
test("automatic pad switch, disconnect and keyboard fallback", () => {
  let i = new Input();
  i.switchTo(1);
  i.poll({ axes: [0.8], buttons: [] });
  assert.equal(i.profile, 2);
  assert(i.dir > 0.5);
  i.poll(null);
  assert.equal(i.profile, 1);
  assert.equal(i.dir, 0);
});

test("resized camera maps a shaken, zoomed point back to world coordinates", () => {
  const camera = new Camera();
  camera.width = 720;
  camera.shake = 2;
  camera.follow({ x: 1390, y: 450 }, { width: 1400 }, 0);
  assert.equal(camera.x + camera.width / camera.zoom, 1400);
  const x = (1390 - camera.x) * camera.zoom + camera.offset;
  const y = (450 - camera.y) * camera.zoom;
  assert.deepEqual(camera.world(x, y), [1390, 450]);
});
