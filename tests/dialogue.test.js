import test from "node:test";
import assert from "node:assert/strict";
import { portraits } from "../game/dialogue.js";

const s = { name: "Sera", p: { mask: false }, data: { player: "hero", types: { hero: { name: "Sema", hud: { portrait: "ui-sema", mask: "ui-sema-mask" } } } } },
  media = { "ui-sema": 1, "ui-sema-mask": 2, dummy: 3, "portrait.arnin.normal": 4 };

test("hero bust follows the mask and faces as the node says", () => {
  const mine = { speaker: "{name}", portrait: "portrait.sema.normal", side: "right", facing: "left" };
  s.p.mask = false;
  assert.equal(portraits(s, mine, media)[0].image, 1);
  assert.equal(portraits(s, mine, media)[0].mirror, true);
  s.p.mask = true;
  assert.equal(portraits(s, mine, media)[0].image, 2);
});
test("other speakers use their own art, a placeholder or the legacy images", () => {
  const arnin = { speaker: "Arnin", portrait: "portrait.arnin.normal", side: "left", facing: "right" };
  assert.deepEqual(portraits(s, arnin, media), [{ side: "left", image: 4, label: undefined, mirror: false }]);
  assert.equal(portraits(s, { ...arnin, portrait: "portrait.usta.normal" }, media)[0].label, "portrait.usta.normal");
  assert.deepEqual(portraits(s, { speaker: "Muhtar", left: { normal: "dummy" } }, media), [{ side: "left", image: 3 }]);
  assert.deepEqual(portraits(s, { speaker: "" }, media), []);
});
