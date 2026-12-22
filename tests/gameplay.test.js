import test from "node:test";
import assert from "node:assert/strict";
import d from "../game/project.json" with { type: "json" };
import { world, step, enter } from "../engine/world.js";
import { initStory, processEvents } from "../engine/story.js";
import { initRpg, learn } from "../engine/rpg.js";
import { entity } from "../engine/animation.js";
import { Input } from "../engine/input.js";
function fixture() {
  let s = world(d),
    i = new Input();
  initStory(s);
  initRpg(s);
  function frames(n) {
    for (let j = 0; j < n; j++) {
      step(s, i, 1 / 60);
      processEvents(s);
      i.end();
    }
  }
  function hit(action) {
    let key = i.bindings[i.profile][action];
    i.key(key, true);
    frames(1);
    i.key(key, false);
  }
  frames(10);
  return { s, i, frames, hit };
}
test("three control profiles, double jump, aerial dash", () => {
  for (let profile of [0, 1, 2]) {
    let { s, i, hit, frames } = fixture();
    i.switchTo(profile);
    learn(s, "air");
    learn(s, "dash");
    hit("jump");
    frames(10);
    hit("jump");
    assert.equal(s.p.jumps, 2);
    hit("dash");
    assert(s.p.dash > 0);
  }
});
test("melee event once, combo, whip, spirit and wind", () => {
  let { s, hit, frames } = fixture(),
    p = s.p;
  let ghost = entity(d, "ghost", 210, 460);
  s.actors = [ghost];
  hit("mask");
  hit("pray");
  assert(ghost.bound);
  hit("sword");
  frames(10);
  assert.equal(ghost.hp, ghost.max - d.settings.damage);
  frames(16);
  hit("whip");
  frames(6);
  assert.equal(p.combo, 2);
  assert(ghost.hp < ghost.max - d.settings.damage);
  frames(23);
  hit("shoot");
  frames(10);
  assert(!s.actors.length);
});
test("soak with room changes and projectiles", () => {
  let { s, frames, hit } = fixture();
  for (let j = 0; j < 30; j++) {
    enter(s, j % 2 ? "boss" : "field");
    hit("shoot");
    frames(300);
    assert(
      s.areas.length < 20 &&
        s.shots.length < 20 &&
        Number.isFinite(s.p.x) &&
        !s.events.length,
    );
  }
});
