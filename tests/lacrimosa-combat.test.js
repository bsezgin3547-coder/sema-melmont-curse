import assert from "node:assert/strict";
import test from "node:test";
import data from "./data.js";
import { world, step, enter } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { startEncounter } from "../game/lacrimosa-combat.js";

const idle = { dir: 0, tap: () => false };
function arena() {
  const s = world(data),
    encounter = startEncounter(s);
  encounter.ai = false;
  return { s, encounter };
}
function until(s, condition) {
  for (let i = 0; i < 900; i++) {
    if (condition()) return;
    step(s, idle, 1 / 60);
  }
  assert.fail("Geçiş süresi aşıldı");
}
test("koruma kapalıyken hasarı keser, bağımsız el kırılınca boss açılır", () => {
  const { s, encounter: f } = arena();
  assert(f.request("shield"));
  assert(!f.request("arm"));
  until(s, () => f.boss.damageBlocked());
  hurt(s, f.boss, 25, 1);
  assert.equal(f.boss.hp, f.boss.max);
  const [left, right] = f.hands;
  hurt(s, left, left.hp, 1);
  assert.equal(right.hp, right.max);
  hurt(s, f.boss, 25, 1);
  assert.equal(f.boss.hp, f.boss.max - 25);
  until(s, () => f.hands.length === 0);
  assert.equal(s.actors.length, 1);
});

test("koruma süreli; faz eşiği, el sınırı ve sahne çıkışı", () => {
  const { s, encounter: f } = arena();
  assert(!f.request("rage"));
  f.request("shield");
  until(s, () => f.boss.damageBlocked());
  until(s, () => !f.boss.damageBlocked());
  until(s, () => !f.hands.length);
  f.boss.hp = f.boss.max * f.cfg.phaseRatio;
  step(s, idle, 1 / 60);
  assert.equal(f.boss.phase, 2);
  f.cfg.maxHands = 1;
  assert(!f.request("rage"));
  assert(f.request("attack"));
  enter(s, "village");
  assert(!s.encounter);
  assert(!s.actors.some((t) => t.encounterPart));
});
