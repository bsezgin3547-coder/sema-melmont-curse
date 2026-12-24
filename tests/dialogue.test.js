import test from "node:test";
import assert from "node:assert/strict";
import { portraits } from "../game/dialogue.js";

test("hero bust follows the mask and is mirrored on the right", () => {
  const s = { p: { mask: false }, data: { player: "hero", types: { hero: { name: "Sema" } } } },
    media = { "ui-sema": 1, "ui-sema-mask": 2, dummy: 3 },
    mine = { speaker: "Sema", right: { normal: "dummy" } };
  assert.deepEqual(portraits(s, mine, media), [{ side: "right", image: 1, mirror: true }]);
  s.p.mask = true;
  assert.equal(portraits(s, mine, media)[0].image, 2);
  assert.deepEqual(portraits(s, { speaker: "Muhtar", left: { normal: "dummy" } }, media), [{ side: "left", image: 3 }]);
  assert.deepEqual(portraits(s, { speaker: "Hancı" }, media), []);
});
