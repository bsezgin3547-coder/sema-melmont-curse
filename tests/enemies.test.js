import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { manifest } from "../tools/manifest.js";
import { merge } from "../engine/packs.js";
import { validate } from "../engine/validate.js";
import { entity, channel, play, advance, duration, sampleTracks } from "../engine/animation.js";
import { world, step, enter } from "../engine/world.js";
import { equip, sever } from "../engine/actor.js";
import { hurt } from "../engine/combat.js";
import { reduce, convert } from "../tools/convert-rig.js";

const json = (p) => JSON.parse(fs.readFileSync(p));
const files = manifest();
const data = validate(
  merge(
    json("game/project.json"),
    files.filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
  ),
);
const types = Object.keys(data.types).filter((k) => data.types[k].brain);
const input = { dir: 0, tap: () => false };
function arena(type, distance = 40) {
  const s = world(data);
  enter(s, "field");
  let seed = 7;
  s.random = () => ((seed = (seed * 48271) % 2147483647) % 1000) / 1000;
  s.p.x = 200;
  s.p.y = 460;
  s.p.hp = s.p.max = 100000;
  s.actors = type ? [entity(data, type, 200 + distance, 460)] : [];
  return s;
}
const run = (s, seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) {
    step(s, input, 1 / 60);
    each?.();
  }
};

test("conversion keeps transforms and hidden markers", () => {
  assert.equal(reduce([[0, 1], [1, 2], [2, 3]]).join(), "0,1,2,3");
  assert.equal(channel([0, 0, 1, 10], 0.25), 2.5);
  assert.equal(channel([0, null, 1, 10], 0.5), null);
  const source = {
    feetCenter: [10, 20],
    parts: [{ id: "a", img: "a.png", pivot: [14, 22], rest: { x: 3, y: 5, rot: 7, scale: 1 }, z: 2 }],
    animations: { idle: { dur: 1, loop: true, tracks: { a: { x: [[0, 0], [0.5, 9000]] } } } },
  };
  const out = convert(source, "r", 0.5, () => ({ image: "i", size: [8, 8] }));
  assert.deepEqual(out.rig.bones[0].transform, [2, 1, 7]);
  assert.deepEqual(out.rig.parts[0].pivot, [11, 17]);
  assert.equal(sampleTracks(out.rig, out.clips["r.idle"], 0.5).a, undefined);
});
test("every rig clip samples finite poses and every image exists", () => {
  const images = new Set(files.filter((f) => f.type === "image").map((f) => f.id));
  for (const rig of Object.values(data.rigs))
    for (const part of rig.parts)
      for (const v of [part, ...Object.values(part.variants || {})]) assert(images.has(v.image), v.image);
  for (const [id, clip] of Object.entries(data.clips)) {
    if (!clip.tracks) continue;
    for (let i = 0; i <= 10; i++)
      for (const b of Object.values(sampleTracks(data.rigs[clip.rig], clip, (clip.duration * i) / 10)))
        assert([b.x, b.y, b.a].every(Number.isFinite), id);
    const seen = [],
      p = {};
    play(p, { ...clip, loop: false });
    advance(p, duration(clip) + 0.1, (e) => seen.push(e.id));
    assert.equal(seen.length, clip.events.filter((e) => !/Part$/.test(e.kind)).length, id);
  }
});
for (const type of types)
  test("attacks, hurts, dies and leaves · " + type, () => {
    const s = arena(type, type.includes("crossbow") ? 120 : 30);
    const t = s.actors[0];
    run(s, 8);
    assert(s.p.hp < s.p.max, "no damage from " + type);
    assert(Number.isFinite(t.x) && Number.isFinite(t.y));
    for (let i = 0; i < 30 && s.actors.includes(t); i++) {
      t.immune = t.guard = t.untargetable = 0;
      hurt(s, t, 500, t.face);
      run(s, 0.5);
    }
    run(s, 8);
    assert(!s.actors.includes(t));
    assert.equal(s.events.filter((e) => e.kind === "kill" && e.target === type).length, 1);
  });
test("melee damage waits for the hit event", () => {
  const s = arena("skeleton", 28),
    t = s.actors[0];
  t.brain.guard = null;
  t.armed = true;
  run(s, 0.3);
  assert.equal(t.state, "attack");
  assert.equal(s.p.hp, s.p.max);
  run(s, 0.4);
  assert(s.p.hp < s.p.max);
});
test("equipment variants share one rig and set reach", () => {
  for (const weapon of data.types.skeleton.brain.equipment.silah) {
    const s = arena("skeleton", 30),
      t = s.actors[0];
    equip(t, "silah", weapon);
    equip(t, "kalkan", null);
    const clips = new Set();
    run(s, 6, () => t.action?.kind === "attack" && clips.add(t.clip));
    const allowed = data.types.skeleton.brain.weapons[weapon].attacks.map((a) => data.clips[a.clip]);
    assert(clips.size && [...clips].every((c) => allowed.some((a) => a.events[0].id === c.events[0].id && a.duration === c.duration)), weapon);
    assert(t.off.includes("kalkan") && t.off.includes("arbalet"));
    assert.equal(t.rig, "skeleton");
  }
});
test("severed limb stays gone, split yields two halves, burrow surfaces", () => {
  let s = arena("ghoul.standard", 200),
    t = s.actors[0];
  run(s, 0.1);
  assert(sever(s, t, "on_kol"));
  assert(!sever(s, t, "on_kol"));
  run(s, 3);
  assert(t.off.includes("on_kol_alt") && t.parts.on_kol_ust === "k_on_kol_ust");

  s = arena("ghoul.grave", 40);
  t = s.actors[0];
  t.hp = 20;
  run(s, 2);
  assert.deepEqual(s.actors.map((a) => a.type).sort(), ["ghoul.grave-back", "ghoul.grave-front"]);

  s = arena("ghoul.grave", 200);
  t = s.actors[0];
  const states = new Set();
  run(s, 16, () => states.add(t.state));
  assert(["burrow", "burrowed", "emerge"].every((k) => states.has(k)), [...states].join());
});
test("acid and arrows are real projectiles; all types run together", () => {
  let s = arena("ghoul.acid", 110);
  const colors = new Set();
  run(s, 14, () => s.shots.forEach((a) => colors.add(a.radius)));
  assert(colors.has(5) && colors.has(2), "ball and rain");
  s = arena(null);
  s.actors = types.map((k, i) => entity(data, k, 260 + i * 70, 460));
  run(s, 20);
  assert(s.actors.every((a) => Number.isFinite(a.x) && a.y <= 460));
});
