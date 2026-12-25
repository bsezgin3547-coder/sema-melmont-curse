import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { play, advance } from "../engine/animation.js";
import { sampleKeys } from "../engine/pivot-rig.js";

test("Lacrimosa rig parts and clip markers remain independently addressable", () => {
  const groups = {
    "boss.lacrimosa": [11, 11], "lacrimosa.attack_hand": [10, 6],
    "lacrimosa.shield_hand": [2, 6], "lacrimosa.grab_arm": [14, 23],
    "lacrimosa.avatar": [15, 13],
  };
  for (const [id, [parts, count]] of Object.entries(groups)) {
    const rig = data.rigs[id];
    assert.equal(rig.parts.length, parts);
    assert.deepEqual(rig.parts.map(p => p.id), rig.drawOrder);
    const clips = Object.values(data.clips).filter(c => c.rig === id);
    assert.equal(clips.length, count);
    for (const clip of clips) {
      const player = {}, fired = [];
      play(player, {...clip, loop: false});
      for (const dt of [clip.duration / 2, clip.duration, 1]) advance(player, dt, e => fired.push(e));
      assert.deepEqual(fired, clip.events);
      assert.equal(player.time, clip.duration);
    }
  }
  const arm = data.rigs["lacrimosa.grab_arm"];
  assert.deepEqual(arm.anchors.chain_root, {bone:"fore",point:[262,482]});
  const cast = data.clips["lacrimosa.grab_arm.chain_cast"];
  assert.equal(cast.events.find(e => e.id === "rage_spawn").time, .85);
  assert.deepEqual(arm.bones.find(b => b.id === "fore").pivot, [262,482]);
});

test("pivot channels wrap, hold and ease from the outgoing key", () => {
  const keys = [{t:.25,v:0,ease:"inCubic"},{t:.75,v:8,ease:"linear"}];
  const clip = {duration:1,loop:true};
  assert.equal(sampleKeys(keys,.5,clip),1);
  assert.equal(sampleKeys(keys,0,clip),4);
  assert.equal(sampleKeys(keys,1,{...clip,loop:false}),8);
});
