import test from "node:test";
import assert from "node:assert/strict";
import "../game/bosses/index.js";
import { startEncounter } from "../engine/encounters.js";
import { world, step, enter } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import data from "./data.js";

const idle = { dir: 0, tap: () => false };
const run = (s, seconds) => {
  for (let i = 0; i < seconds * 60; i++) step(s, idle, 1 / 60);
};
const kill = (s, a) => {
  a.immune = 0;
  hurt(s, a, 1e4, 1);
};
function begin(options) {
  const s = world(data);
  s.god = true;
  return [s, startEncounter(s, "three_witches.arena", options)];
}

test("kuklalar sınırlı sayıda iner, kör cadı kardeşler ölmeden hasar almaz", () => {
  const [s, f] = begin();
  kill(s, f.boss);
  assert.equal(f.boss.hp, f.boss.max);
  run(s, 20);
  assert(f.puppets.length > 0 && f.puppets.length + f.flying.length <= f.cfg.puppet.max);
  assert(f.puppets.every((a) => a.x >= 0 && a.x < f.boss.x));
});
test("iğne hasar verir", () => {
  const [s, f] = begin();
  s.god = false;
  f.ai = false;
  assert(f.stab());
  run(s, 1);
  assert.equal(s.p.hp, s.p.max - f.cfg.needle.damage);
});
test("iki kardeş ölünce ritüel, sonra kopya; diriltme yok, kopya girişten bağımsız", () => {
  const [s, f] = begin();
  f.sisters.forEach((a) => kill(s, a));
  run(s, 0.1);
  assert.equal(f.phase, "ritual");
  run(s, f.cfg.ritualSeconds + 0.1);
  assert.equal(f.phase, "copy");
  assert(f.sisters.every((a) => !a.hp));
  assert.equal(f.puppets.length, 0);
  const x = f.boss.x;
  run(s, 1);
  assert(f.boss.x < x && s.p.x === 180);
  kill(s, f.boss);
  run(s, 0.1);
  assert.equal(f.boss.hp, 0);
});
test("kopya kılıcı ve rüzgârı oyuncuya hasar verir", () => {
  for (const [attack, key, gap] of [["slash", "damage", 40], ["shoot", "shotDamage", 250]]) {
    const [s, f] = begin({ phase: "copy" });
    s.god = false;
    f.ai = false;
    f.boss.x = s.p.x + gap;
    assert(f[attack]());
    run(s, 1.5);
    assert.equal(s.p.hp, s.p.max - f.cfg.copy[key], attack);
  }
});
test("sahneden çıkış ve ölüm geçici varlıkları temizler", () => {
  const [s, f] = begin();
  run(s, 6);
  const zoom = f.zoom;
  enter(s, "s02.village");
  assert.equal(s.encounter, null);
  assert.equal(s.camera.zoom, zoom);
  assert(!s.actors.some((a) => a.encounterPart));
});
test("hikâye karşılaşması boss kaydından açılır ve ödül sahnesine devam eder", () => {
  const s = world(data);
  initStory(s);
  initRpg(s);
  start(s, "s02.temple");
  enter(s, "s02.temple");
  for (let i = 0; i < 20 && !s.encounter; i++) {
    s.node = s.movie = s.title = null;
    runStory(s);
  }
  assert.equal(s.encounter?.boss.type, "boss.witch_old");
  s.encounter.boss.hp = 0;
  runStory(s);
  assert.equal(s.flags["boss.witches.down"], true);
  assert.equal(s.flags["hidden.soul.witches"], true);
  s.node = null;
  runStory(s);
  assert.equal(s.story.scene, "s02.return");
});
