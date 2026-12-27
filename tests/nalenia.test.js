import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import data from "./data.js";
import { world, step } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import "../game/bosses/index.js";
import { Input } from "../engine/input.js";
import { encode, decode } from "../engine/save.js";
import { startEncounter, Nalenia } from "../game/nalenia-combat.js";

const input = { dir: 0, tap: () => false };
const anchor = (_, a) => [a.x + a.face * 40, a.y - 50];
function arena({ phase = 1, god = false, ai = false } = {}) {
  const s = world(structuredClone(data));
  const f = startEncounter(s, "nalenia.test", { anchor });
  if (phase === 2) f.setPhase(2);
  f.ai = ai;
  s.god = god;
  return { s, f, p: s.p, b: f.boss };
}
const until = (s, done, limit = 40, each) => {
  for (let i = 0; i < limit * 60; i++) {
    if (done()) return;
    each?.();
    step(s, input, 1 / 60);
  }
  assert.fail("koşul gerçekleşmedi");
};

test("every clip and hit event the attacks name exists in the rigs", () => {
  const cfg = data.maps["nalenia.test"].encounter;
  for (const form of [cfg.phase1, cfg.phase2])
    for (const [id, a] of Object.entries(form.attacks))
      for (const st of a.stages) {
        const clip = data.rig3d[form.rig3d].clips[st.clip];
        assert.ok(clip, id + " " + st.clip);
        const ids = clip.events.map((e) => e.id);
        for (const name of Object.keys(st.hits ?? {})) assert.ok(ids.includes(name), id + " " + name);
        if (st.hit) assert.ok(ids.some((e) => e.startsWith("hit")), id + " " + st.clip);
      }
});

test("every attack connects, heals her, finishes and leaves a valid state", () => {
  for (const phase of [1, 2]) {
    const ids = Object.keys(data.maps["nalenia.test"].encounter["phase" + phase].attacks);
    for (const id of ids) {
      const { s, f, p, b } = arena({ phase });
      p.hp = p.max = 2000;
      b.hp = f.seen = 500;
      p.x = b.x - 60;
      let healed = 0;
      assert.ok(f.request(id), id);
      until(s, () => !f.act && !f.phantoms.length, 25, () => {
        if (!f.held) p.x = b.x + b.face * 45;
        healed = Math.max(healed, b.hp - 500);
      });
      assert.ok(p.hp < 2000, id + " hasar vermedi");
      assert.ok(healed > 0, id + " can yenilemedi");
      assert.equal(f.held, null);
      assert.equal(b.y, f.floor);
      assert.ok(b.x >= f.cfg.margin && b.x <= s.map.width - f.cfg.margin);
      assert.ok(p.x >= 0 && p.x <= s.map.width);
    }
  }
});

test("God mode or a dodge takes no damage and gives no health", () => {
  for (const [id, god] of [["combo", true], ["grab", true], ["combo", false]]) {
    const { s, f, p, b } = arena({ god });
    b.hp = f.seen = 500;
    p.x = b.x - 50;
    f.request(id);
    until(s, () => !f.act, 20, () => god || (p.immune = 0.2));
    assert.equal(p.hp, p.max);
    assert.equal(b.hp, 500);
  }
});

test("the first bar ends in one transition with a full second bar", () => {
  const { s, f, p, b } = arena();
  f.request("waterfowl");
  hurt(s, b, 1e6, 1);
  assert.equal(b.hp, 1);
  step(s, input, 1 / 60);
  assert.equal(f.act.kind, "transition");
  const hp = p.hp;
  b.immune = 0;
  hurt(s, b, 1e6, 1);
  assert.equal(b.hp, 1);
  until(s, () => !f.act);
  assert.equal(f.phase, 2);
  assert.equal(b.hp, f.cfg.phase2.hp);
  assert.equal(b.rig3d, f.cfg.phase2.rig3d);
  assert.equal(p.hp, hp);
  assert.equal(f.defeated, false);
  f.transition();
  assert.equal(f.act, null);
});

test("the AI keeps fighting in both phases against a moving and a still player", () => {
  for (const phase of [1, 2])
    for (const moving of [false, true]) {
      const { s, f, p, b } = arena({ phase, ai: true });
      const used = new Set();
      let idle = 0,
        longest = 0;
      for (let i = 0; i < 150 * 60; i++) {
        p.hp = p.max;
        if (moving && !f.held) p.x = 550 + Math.sin(i / 140) * 420;
        step(s, input, 1 / 60);
        if (f.act?.kind === "attack") (used.add(f.act.id), (idle = 0));
        else longest = Math.max(longest, ++idle / 60);
        assert.ok(b.x >= f.cfg.margin && b.x <= s.map.width - f.cfg.margin);
      }
      assert.ok(longest < 4, "faz " + phase + " bekleme " + longest.toFixed(1));
      assert.ok(used.size >= (phase === 1 ? 6 : 7), "faz " + phase + ": " + [...used]);
    }
});

test("story fight: locked exit, one win after the second death clip, one reward", () => {
  const s = world(structuredClone(data));
  initStory(s);
  initRpg(s);
  start(s, "s08.nalenia");
  for (let i = 0; i < 40 && current(s)?.do !== "encounter"; i++) {
    runStory(s);
    s.movie = s.title = s.node = null;
  }
  assert.equal(current(s).do, "encounter");
  runStory(s);
  let f = s.encounter;
  assert.ok(f instanceof Nalenia);
  f.loading = false;
  f.anchorAt = anchor;
  f.ai = false;
  s.p.x = 60;
  step(s, { dir: 0, tap: (k) => k === "use" }, 1 / 60);
  assert.equal(s.id, "s08.duel");
  // Player death rebuilds the fight from the first phase, with a single boss.
  s.p.hp = 0;
  s.p.hp = s.p.max;
  f.stop();
  runStory(s);
  f = s.encounter;
  f.loading = false;
  f.anchorAt = anchor;
  f.ai = false;
  assert.equal(s.actors.filter((t) => t.type === "boss.nalenia").length, 1);
  hurt(s, f.boss, 1e6, 1);
  until(s, () => f.phase === 2 && !f.act);
  runStory(s);
  assert.equal(current(s).do, "encounter");
  const souls = s.p.souls;
  f.boss.immune = 0;
  hurt(s, f.boss, 1e6, 1);
  step(s, input, 1 / 60);
  runStory(s);
  assert.equal(current(s).do, "encounter");
  until(s, () => f.won);
  const after = s.p.souls;
  assert.ok(after > souls);
  step(s, input, 1);
  assert.equal(s.p.souls, after);
  runStory(s);
  assert.notEqual(current(s)?.do, "encounter");
});

// The models stay out of the repository until their redistribution is cleared.
test("local model files match the rigs and fit the hosting limit", { skip: !fs.existsSync("assets/models/nalenia_phase1.glb") }, () => {
  for (const id of ["nalenia_phase1", "nalenia_phase2"]) {
    const rig = data.rig3d[id],
      file = fs.readFileSync(rig.model),
      gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
    assert.ok(file.length < 25 * 1024 * 1024);
    assert.deepEqual(gltf.animations.map((a) => a.name).sort(), Object.keys(rig.clips).sort());
    const nodes = new Set(gltf.nodes.map((n) => n.name));
    for (const name of Object.values(rig.anchors)) assert.ok(nodes.has(name), id + " " + name);
  }
});

test("saves taken mid-fight or before this fight existed load into exactly one boss", () => {
  const keys = { profile: 0, zone: 0.2, bindings: new Input().bindings },
    mixer = { levels: { main: 1, music: 1, sfx: 1, ambient: 1, dialogue: 1 } };
  const boot = () => {
    const s = world(structuredClone(data));
    initStory(s);
    initRpg(s);
    return s;
  };
  for (const old of [false, true]) {
    const s = boot();
    start(s, "s08.nalenia");
    for (let i = 0; i < 40 && current(s)?.do !== "encounter"; i++) {
      runStory(s);
      s.movie = s.title = s.node = null;
    }
    assert.equal(s.story.step, 5); // same index as the old waitKill step
    if (old) s.story.live["s08.duel"] = [["boss.nalenia", 820, 460, "nalenia"]];
    else runStory(s);
    const loaded = decode(s.data, encode(s, keys, mixer)).s;
    loaded.movie = loaded.title = loaded.node = null;
    runStory(loaded);
    assert.equal(loaded.actors.filter((t) => t.type === "boss.nalenia").length, 1);
    assert.equal(loaded.encounter.phase, 1);
    assert.equal(loaded.encounter.boss.hp, loaded.encounter.cfg.phase1.hp);
  }
});
