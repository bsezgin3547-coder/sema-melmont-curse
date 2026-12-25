import test from "node:test";
import assert from "node:assert/strict";
import "../game/bosses/index.js";
import { startEncounter } from "../engine/encounters.js";
import { world, step } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { Input } from "../engine/input.js";
import { start, runStory, current } from "../engine/script.js";
import { encode, decode } from "../engine/save.js";
import data from "./data.js";

const idle = { dir: 0, tap: () => false };
function until(s, condition) {
  for (let i = 0; i < 1200; i++) {
    if (condition()) return;
    step(s, idle, 1 / 60);
  }
  assert.fail("Beklenen karşılaşma durumuna ulaşılamadı");
}
function final(s, f) {
  hurt(s, f.boss, 1e4, 1);
  until(s, () => f.boss.state === "phase3_transition");
  assert.equal(f.pending, null);
  assert(!f.request("attack"));
  until(s, () => f.hands[0]?.state === "idle");
  assert.equal(f.boss.state, "phase3_idle");
  return f.hands[0];
}
test("üçüncü faz bir kez çalışır, yakalamayı bırakır, Avatar saldırı ve düşüş pencereleri", () => {
  const s = world(data),
    f = startEncounter(s, "lacrimosa.test");
  f.ai = false;
  f.phase(2);
  const hand = f.actor("arm", s.p.x, 30);
  f.captor = hand;
  s.p.y = 240;
  const a = final(s, f);
  assert(!f.captor && s.p.ground && !s.actors.includes(hand));
  f.phase(3);
  assert.deepEqual(f.hands, [a]);
  for (const name of ["stomp", "double_swipe", "crawl_start", "body_slam"]) {
    s.p.x = a.x + 22;
    s.p.hp = s.p.max;
    s.p.immune = 0;
    const x = a.x;
    assert(f.avatarAttack(name));
    until(s, () => s.p.hp < s.p.max);
    if (name === "body_slam") {
      until(s, () => a.state === "fallen_idle");
      const hp = a.hp;
      hurt(s, a, 10, 1);
      assert.equal(a.hp, hp - 10 * f.cfg.fallenDamageScale);
      until(s, () => a.state === "get_up");
    }
    until(s, () => a.state === "idle");
    if (name === "crawl_start") assert(a.x > x + 100);
  }
});
test("katedral kayıt noktası, kilitli kapı, son Avatar ölümü ve rahibe dönüş", () => {
  let s = world(data);
  initStory(s);
  initRpg(s);
  s.name = "Sema";
  start(s, "s04.nave", 4);
  runStory(s);
  assert.equal(current(s).do, "encounter");
  assert.equal(s.id, "s04.nave");
  const initial = s.encounter;
  initial.ai = false;
  final(s, initial);
  s.p.x = 60;
  step(s, { dir: 0, tap: (k) => k === "use" }, 1 / 60);
  assert.equal(s.id, "s04.nave");
  const mixer = {
    levels: { main: 1, sfx: 1, music: 1, ambient: 1, dialogue: 1 },
  };
  s = decode(data, encode(s, new Input(), mixer)).s;
  runStory(s);
  const f = s.encounter;
  f.ai = false;
  assert.equal(f.boss.phase, 1);
  assert(!s.flags["boss.lacrimosa.down"]);
  f.cfg.avatarCount = 2;
  final(s, f);
  for (const a of [...f.hands]) {
    hurt(s, a, a.hp, 1);
    runStory(s);
    assert.equal(current(s).do, "encounter");
    until(s, () => a.gone);
    runStory(s);
    if (f.hands.length) assert(!s.flags["boss.lacrimosa.down"]);
  }
  assert(!s.encounter && !s.actors.some((t) => t.encounterPart));
  assert(s.flags["boss.lacrimosa.down"] && s.flags["hidden.soul.lacrimosa"]);
  assert.equal(current(s).actor, "npc.priest");
});
