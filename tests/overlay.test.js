import test from "node:test";
import assert from "node:assert/strict";
import { bossIn, effects, questNews } from "../game/overlay.js";
import { keyName } from "../game/keys.js";

test("boss bar only during that boss fight", () => {
  const boss = { role: "enemy", type: "boss", hp: 5, x: 900, sight: 300 },
    wolf = { role: "enemy", type: "wolf", hp: 5, x: 100 },
    s = { actors: [wolf, boss], p: { x: 0 } },
    engaged = new WeakSet();
  assert.equal(bossIn(s, engaged), undefined);
  s.p.x = 700;
  assert.equal(bossIn(s, engaged), boss);
  s.p.x = 0;
  assert.equal(bossIn(s, engaged), boss);
  boss.hp = 0;
  assert.equal(bossIn(s, engaged), undefined);
});
test("quest notices report each change once", () => {
  const s = { quests: {}, data: { quests: { q: { name: "İz", stages: [{ label: "A" }, { label: "B" }] } } } },
    seen = new Map();
  s.quests.q = { stage: 0 };
  assert.deepEqual(questNews(s, seen), ["Yeni görev · İz"]);
  assert.deepEqual(questNews(s, seen), []);
  s.quests.q.stage = 1;
  assert.deepEqual(questNews(s, seen), ["İz · B"]);
  s.quests.q = { stage: 2, paid: true };
  assert.deepEqual(questNews(s, seen), ["Görev tamamlandı · İz"]);
});
test("negative effects pause under purify without being removed", () => {
  const wheel = { positive: [{ stat: "bonus", value: 2 }, { stat: "bonus", value: 3 }], negative: [{ stat: "aura", value: -1 }], seconds: 5 };
  assert.deepEqual(effects(wheel)[0], { stat: "bonus", value: 5, good: true });
  assert.equal(effects(wheel)[1].paused, true);
  assert.equal(wheel.negative.length, 1);
});
test("binding names for keyboard and gamepad", () => {
  assert.deepEqual(["KeyE", "Mouse0", "B12", "B0"].map(keyName), ["E", "Sol tık", "↑", "A"]);
});
