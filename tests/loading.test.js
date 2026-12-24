import test from "node:test";
import assert from "node:assert/strict";
import { parseLoading, pickImage } from "../engine/loading.js";
import { bigChange } from "../game/loading.js";

test("image choice: map, region, pool, then every file; missing files are skipped", () => {
  const config = parseLoading({ pool: ["p.png"], areas: { "map:a.one": ["m.png"], "region:a": ["r.png"], "map:a.two": ["gone.png"] } });
  const library = ["m.png", "r.png", "p.png"];
  const pick = (id) => pickImage(config, library, ["map:" + id, "region:a"], () => 0);
  assert.equal(pick("a.one"), "m.png");
  assert.equal(pick("a.two"), "r.png");
  assert.equal(pickImage(config, library, ["map:b"], () => 0), "p.png");
  assert.equal(pickImage(parseLoading({}), ["x.jpg"], [], () => 0), "x.jpg");
  assert.equal(pickImage(config, [], ["map:a.one"]), null);
  assert.equal(config.seconds, 1.5);
  assert.throws(() => parseLoading({ areas: { "map:a": "m.png" } }));
});

test("only region changes and leaving a travel map are big transitions", () => {
  const maps = { cart: { travel: {} }, field: {}, side: {} };
  assert.equal(bigChange(maps, "s01.village", "s01.inn"), false);
  assert.equal(bigChange(maps, "s01.clinic", "s02.cart"), true);
  assert.equal(bigChange(maps, "cart", "field"), true);
});
