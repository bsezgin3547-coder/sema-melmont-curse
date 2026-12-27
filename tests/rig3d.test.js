import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { play3d, advance3d, poses, hidden3d } from "../engine/rig3d.js";
import { world, step } from "../engine/world.js";
import { validate } from "../engine/validate.js";
import data from "./data.js";

const rig = data.rig3d.plague_doctor;
const glb = fs.readFileSync(rig.model);
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
const actor = () => ({ rig3d: "plague_doctor", x: 0, y: 0, vx: 0, face: 1 });
function run(a, seconds) {
  const seen = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) advance3d(data, a, 1 / 60, (e) => seen.push(e.id));
  return seen;
}

test("GLB holds every clip and anchor the rig names", () => {
  const clips = gltf.animations.map((a) => a.name).sort();
  assert.equal(clips.length, 25);
  assert.deepEqual(Object.keys(rig.clips).sort(), clips);
  const nodes = new Set(gltf.nodes.map((n) => n.name));
  for (const name of Object.values(rig.anchors)) assert.ok(nodes.has(name), name);
  assert.ok(glb.length < 25 * 1024 * 1024);
});

test("one-shot events fire once, also at the clip end, then the next clip starts", () => {
  const a = actor();
  play3d(data, a, "poison_absorb_start");
  assert.deepEqual(run(a, 1.5), ["absorb_start"]);
  assert.equal(a.anim3d.name, "poison_absorb_loop");
  play3d(data, a, "phase2_double_swipe");
  assert.deepEqual(run(a, 3), ["impact_1", "impact_2"]);
  assert.equal(a.anim3d.name, "phase2_idle");
});

test("changing or restarting a clip does not replay old events; death holds", () => {
  const a = actor();
  play3d(data, a, "poison_projectile");
  assert.deepEqual(run(a, 0.5), []);
  play3d(data, a, "hurt");
  assert.deepEqual(run(a, 1), []);
  assert.equal(a.anim3d.name, "idle");
  play3d(data, a, "death");
  assert.deepEqual(run(a, 6), ["death_complete"]);
  assert.equal(a.anim3d.name, "death");
});

test("crossfade weights add up and end; speed scales the clock", () => {
  const a = actor();
  play3d(data, a, "idle");
  run(a, 0.5);
  play3d(data, a, "move");
  run(a, 0.05);
  const blend = poses(rig, a.anim3d);
  assert.equal(blend.length, 2);
  assert.equal(blend[0].weight + blend[1].weight, 1);
  run(a, 0.2);
  assert.equal(poses(rig, a.anim3d).length, 1);
  a.anim3d.speed = 2;
  const before = a.anim3d.time;
  run(a, 0.5);
  assert.ok(Math.abs(a.anim3d.time - before - 1) < 1e-6);
});

test("the test map runs without AI or dialogue, and movement picks the move clip", () => {
  validate(structuredClone(data));
  const map = structuredClone(data.maps["rig3d.test"]);
  assert.ok(map.entities.some(([type]) => data.types[type].rig3d));
  const local = { ...data, start: "rig3d.test" };
  const w = world(local);
  const doctor = w.actors.find((t) => t.rig3d);
  const input = { tap: () => false, down: () => false, held: () => false, axis: () => 0 };
  doctor.speed = 30;
  for (let i = 0; i < 5; i++) step(w, input, 1 / 60);
  assert.equal(doctor.anim3d.name, "move");
});

test("Snough: GLB holds the 23 clips and anchors; repeated events stay unique; death holds", () => {
  const snough = data.rig3d.snough;
  const file = fs.readFileSync(snough.model);
  const json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));
  const names = json.animations.map((a) => a.name).sort();
  assert.equal(names.length, 23);
  assert.deepEqual(Object.keys(snough.clips).sort(), names);
  const nodes = new Set(json.nodes.map((n) => n.name));
  for (const name of Object.values(snough.anchors)) assert.ok(nodes.has(name), name);
  assert.ok(file.length < 25 * 1024 * 1024);
  const a = { rig3d: "snough", x: 0, y: 0, vx: 0, face: 1 };
  play3d(data, a, "axe_stuck");
  assert.deepEqual(run(a, 1.5), ["vulnerable_start", "tug", "tug.2"]);
  play3d(data, a, "death");
  assert.deepEqual(run(a, 5), ["weapon_drop", "knee_impact", "body_impact", "death_complete"]);
  assert.equal(poses(snough, a.anim3d).at(0).time, snough.clips.death.duration);
  assert.ok(data.maps["rig3d.snough"].entities.some(([type]) => data.types[type].rig3d === "snough"));
});

const glbJson = (path) => {
  const file = fs.readFileSync(path);
  return { size: file.length, json: JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12))) };
};

test("Dead General: GLBs match the rig, stay under 25 MiB and keep both axes separate", () => {
  for (const id of ["dead_general", "dead_general_axe_left", "dead_general_axe_right"]) {
    const r = data.rig3d[id],
      { size, json } = glbJson(r.model);
    assert.ok(size < 25 * 1024 * 1024, id);
    assert.deepEqual(json.animations.map((a) => a.name).sort(), Object.keys(r.clips).sort(), id);
    const nodes = new Set(json.nodes.map((n) => n.name));
    for (const name of Object.values(r.anchors)) assert.ok(nodes.has(name), id + " " + name);
    for (const a of json.animations) {
      const end = Math.max(...a.samplers.map((s) => json.accessors[s.input].max[0]));
      assert.ok(Math.abs(end - r.clips[a.name].duration) < 0.001, id + " " + a.name);
    }
  }
  const { json } = glbJson(data.rig3d.dead_general.model);
  for (const name of data.rig3d.dead_general.parts) {
    const node = json.nodes.find((n) => n.name === name);
    assert.ok(node.mesh !== undefined && node.skin === undefined, name);
  }
});

test("Dead General: release and impact events fire once; bare-hand clips hide the axes", () => {
  const r = data.rig3d.dead_general,
    a = { rig3d: "dead_general", x: 0, y: 0, vx: 0, face: 1 };
  play3d(data, a, "phase2_transition");
  const seen = run(a, 4);
  assert.deepEqual(seen.filter((e) => e.startsWith("release_")), ["release_left", "release_right"]);
  assert.equal(a.anim3d.name, "unarmed_idle");
  assert.deepEqual(hidden3d(r, a, a.anim3d.name), r.parts);
  play3d(data, a, "axe_four_hit_combo");
  assert.deepEqual(run(a, 4), ["impact_1", "impact_2", "impact_3", "impact_4"]);
  assert.deepEqual(hidden3d(r, { hidden3d: ["weapon_left"] }, "idle"), ["weapon_left"]);
});
