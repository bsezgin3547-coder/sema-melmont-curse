import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import data from "./data.js";
import { validate } from "../engine/validate.js";
import { play3d, advance3d } from "../engine/rig3d.js";

const rig = data.rig3d.petyr_daelish;
const file = fs.readFileSync(rig.model);
const json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)));

const wanted = `idle combat_idle walk run backstep sidestep turn hurt stagger knockdown get_up death
weapon_slash_horizontal weapon_slash_reverse weapon_overhead_slam weapon_double_combo weapon_triple_combo weapon_spin
weapon_thrust weapon_dash_attack weapon_uppercut weapon_ground_slam weapon_drag_attack weapon_leap_attack weapon_leap_impact
kick gauntlet_punch grab_start grab_hold grab_crush grab_throw
dark_projectile_cast dark_projectile_barrage dark_wave_cast dark_ground_eruption dark_explosion soul_drain_start
soul_drain_loop soul_drain_end soul_absorb summon_cast teleport_out teleport_in levitate_start levitate_idle levitate_cast levitate_land
intro helmet_equip phase_transition enrage enraged_idle enraged_run enraged_combo ultimate_charge ultimate_release
ultimate_recovery exhausted defeated_kneel`.split(/\s+/);

test("Daelish: the GLB holds every requested clip, anchor and texture", () => {
  validate(structuredClone(data));
  assert.equal(wanted.length, 59);
  assert.deepEqual(json.animations.map((a) => a.name).sort(), [...wanted].sort());
  assert.deepEqual(Object.keys(rig.clips).sort(), [...wanted].sort());
  const nodes = new Set(json.nodes.map((n) => n.name));
  for (const name of [...Object.values(rig.anchors), "weapon_R", "weapon_L", "b_helmet"]) assert.ok(nodes.has(name), name);
  assert.ok(json.images.length > 0 && json.images.every((i) => i.bufferView !== undefined));
  assert.ok(file.length < 25 * 1024 * 1024);
});

test("Daelish: no two clips share the same motion", () => {
  const binary = file.subarray(28 + file.readUInt32LE(12));
  const bytes = (i) => {
    const a = json.accessors[i],
      v = json.bufferViews[a.bufferView];
    return binary.subarray(v.byteOffset, v.byteOffset + v.byteLength).toString("base64");
  };
  const seen = new Set(
    json.animations.map((a) => a.channels.map((c) => c.target.node + c.target.path + bytes(a.samplers[c.sampler].output)).join()),
  );
  assert.equal(seen.size, json.animations.length);
});

test("Daelish: attack events arrive in order and every clip plays to its end", () => {
  const run = (name) => {
    const actor = { rig3d: "petyr_daelish", x: 0, y: 0, vx: 0, face: 1 };
    const events = [];
    play3d(data, actor, name);
    actor.anim3d.next = false;
    for (let t = 0; t < rig.clips[name].duration + 0.1; t += 1 / 60) advance3d(data, actor, 1 / 60, (e) => events.push(e.id));
    return events;
  };
  for (const name of wanted.filter((n) => !rig.clips[n].loop))
    assert.deepEqual(run(name), rig.clips[name].events.map((e) => e.id), name);
  assert.deepEqual(run("weapon_slash_horizontal"), ["windup", "slash_start", "impact", "slash_end", "recovery"]);
  assert.ok(data.maps["rig3d.petyr_daelish"].entities.some(([type]) => data.types[type].rig3d === "petyr_daelish"));
});
