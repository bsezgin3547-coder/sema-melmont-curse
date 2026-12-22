import test from "node:test";
import assert from "node:assert/strict";
import { validate } from "../engine/validate.js";
import { mockVoice, voiceService } from "../tools/voice.js";
import d from "../game/project.json" with { type: "json" };
test("editor roundtrip and invalid references", () => {
  assert.deepEqual(validate(JSON.parse(JSON.stringify(d))), d);
  for (let change of [
    (a) => (a.maps.village.doors[0].target = "?"),
    (a) => (a.nodes.chief.choices[0].next = "?"),
    (a) => (a.clips.attack.events[0].time = 40),
    (a) => (a.rig.bones[0].parent = "arm"),
    (a) => (a.quests.hunt.stages[0].target = "?"),
  ]) {
    let a = structuredClone(d);
    change(a);
    assert.throws(() => validate(a));
  }
});
test("offline voice cache and explicit regeneration", async () => {
  let count = 0,
    f = voiceService((x) => {
      count++;
      return mockVoice(x);
    }),
    a = { voiceId: "npc", textJa: "音", model: "one", generate: true };
  let out = await f([a, a, { ...a, model: "two" }, { ...a, force: true }, {}]);
  assert.equal(count, 3);
  assert(out[1].cached);
  assert(out[4].skipped);
  assert.match(out[0].audio, /audio\/wav/);
});
import { elevenLabs } from "../tools/voice.js";
test("provider contract through injected offline transport", async () => {
  let call = elevenLabs(
    async (url, req) => {
      assert(url.endsWith("/abc"));
      assert.equal(JSON.parse(req.body).language_code, "ja");
      return new Response(new Uint8Array([1, 2]));
    },
    () => String(Math.random()),
  );
  assert.match(
    await call({ voiceId: "abc", model: "test", textJa: "音" }),
    /^data:audio\/mpeg/,
  );
  await assert.rejects(elevenLabs(null, () => null)({}));
});
