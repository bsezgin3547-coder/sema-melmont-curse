import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { world, step } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory, cinema } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import "../game/bosses/index.js";
import { startEncounter, Daelish } from "../game/daelish-combat.js";

// Stand-in for the model: every anchor sits in front of him at chest height.
const anchor = (_, a) => [a.x + a.face * 40, a.y - 60];
const walk = (dir = 0) => ({ dir, tap: () => false });
function arena({ map = "daelish.test", phase, god = false } = {}) {
  const s = world(structuredClone(data));
  const f = startEncounter(s, map, { anchor });
  if (phase) f.setPhase(phase);
  else run(s, 4);
  f.ai = false;
  s.god = god;
  return { s, f, p: s.p, b: f.boss };
}
const run = (s, seconds, dir = 0) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) step(s, walk(dir), 1 / 60);
};
const until = (s, done, limit = 30) => {
  for (let i = 0; i < limit * 60; i++) {
    if (done()) return;
    step(s, walk(), 1 / 60);
  }
  assert.fail("koşul gerçekleşmedi");
};
const strike = (s, f, damage) => {
  f.boss.immune = 0;
  hurt(s, f.boss, damage, 1);
};

test("every marker a move waits for exists in its clip", () => {
  const cfg = data.maps["daelish.test"].encounter,
    clips = data.rig3d.petyr_daelish.clips;
  for (const [id, m] of Object.entries(cfg.moves))
    for (const st of m.stages) {
      assert.ok(clips[st.clip], id + " " + st.clip);
      const events = clips[st.clip].events.map((e) => e.id);
      const wanted = [...Object.keys(st.hits ?? {}), ...Object.keys(st.cast ?? {}), ...(st.grab ? ["grab"] : []), ...(st.throwAt ? [st.throwAt] : [])];
      for (const e of wanted) assert.ok(events.includes(e), id + " " + st.clip + " " + e);
      assert.ok(!clips[st.clip].loop || st.seconds, id + " döngü klibi süre ister");
    }
  for (const e of [cfg.entry, ...Object.values(cfg.transitions)]) assert.ok(clips[e.clip], e.clip);
});

test("no blow skips a phase and each transition plays once", () => {
  const { s, f, b } = arena();
  strike(s, f, 99999);
  assert.equal(b.hp, Math.round(b.max * 0.6));
  run(s, 0.1);
  assert.equal(f.act.kind, "transition");
  strike(s, f, 500);
  assert.equal(b.hp, Math.round(b.max * 0.6), "geçişte hasar almaz");
  until(s, () => !f.act);
  assert.equal(f.phase, 2);
  strike(s, f, 99999);
  assert.equal(b.hp, Math.round(b.max * 0.2));
  until(s, () => f.phase === 3 && !f.act);
  strike(s, f, 99999);
  assert.equal(b.hp, 0);
});

test("the first meeting stays in phases I and II with only the souls eaten by then", () => {
  const { f } = arena({ map: "daelish.test.first", phase: 2 });
  const allowed = Object.keys(f.cfg.moves).filter((id) => f.allowed(id));
  for (const id of ["fog", "needles", "axes", "hands"]) assert.ok(allowed.includes(id), id);
  for (const id of ["sky", "wolves", "crescents", "ultimate", "frenzy"]) assert.ok(!allowed.includes(id), id);
  assert.equal(f.setPhase(3), false);
});

test("sword, flail and shock wave hurt on their markers; a dodge avoids them", () => {
  for (const [id, x, total] of [
    ["triple", 70, 48],
    ["flail", 180, 26],
    ["kick", 45, 14],
  ]) {
    const { s, f, p, b } = arena({ phase: 1 });
    const stay = () => (p.x = b.x - x);
    stay();
    assert.ok(f.request(id), id);
    run(s, 0.2);
    assert.equal(p.hp, p.max, id + " erken");
    until(s, () => (stay(), !f.act));
    assert.equal(p.max - p.hp, total, id);
  }
  const { s, f, p, b } = arena({ phase: 1 });
  f.request("triple");
  until(s, () => ((p.x = b.x - 70), (p.immune = 1), !f.act));
  assert.equal(p.hp, p.max);
});

test("only a real touch grabs; the throw and a reset both free the player", () => {
  let { s, f, p, b } = arena({ phase: 1 });
  p.x = b.x - 400;
  f.request("grab");
  until(s, () => !f.act);
  assert.equal(p.hp, p.max);
  p.x = b.x - 55;
  p.immune = 0;
  f.request("grab");
  until(s, () => f.captor);
  until(s, () => !f.act);
  assert.equal(f.captor, null);
  assert.equal(p.max - p.hp, 30);
  assert.equal(p.y, f.floor);
  p.x = b.x - 55;
  p.immune = 0;
  f.request("grab");
  until(s, () => f.captor);
  f.stop();
  assert.equal(f.captor, null);
  assert.ok(!s.actors.includes(b));
});

test("soul drain pulls, heals within the phase and breaks on enough damage", () => {
  const { s, f, p, b } = arena({ phase: 2 });
  p.x = b.x - 150;
  f.request("drain");
  until(s, () => f.act.st.drain);
  const from = p.x;
  run(s, 0.3);
  assert.ok(p.x > from, "çeker");
  b.hp = f.seen = b.max * 0.6 - 30;
  until(s, () => ((p.x = b.x - 40), p.hp < p.max));
  run(s, 1);
  assert.equal(b.hp, Math.round(b.max * 0.6), "önceki faza dönmez");
  strike(s, f, 200);
  run(s, 0.1);
  assert.equal(f.act.kind, "stagger");
  assert.ok(b.damageScale > 1);
  until(s, () => !f.act);
});

test("every soul power hurts a player who stands still", () => {
  for (const id of ["fog", "needles", "axes", "hands", "sky", "wolves", "crescents", "orbs", "columns", "wave", "slam", "burst"]) {
    const { s, f, p, b } = arena({ phase: 2 });
    p.x = b.x - (id === "burst" || id === "slam" ? 90 : 320);
    assert.ok(f.request(id), id);
    for (let i = 0; i < 12 * 60 && p.hp === p.max; i++) step(s, walk(), 1 / 60);
    assert.ok(p.hp < p.max, id);
  }
});

test("Endless Hunger lasts about fourteen seconds, kills nobody who flees and ends open", () => {
  const stand = arena({ phase: 3 });
  stand.f.request("ultimate");
  stand.p.x = stand.s.map.width / 2;
  stand.p.hp = stand.p.max = 1000;
  run(stand.s, 10.5);
  assert.ok(stand.p.hp <= 1000 - 70, "patlama vurur");

  const { s, f, p, b } = arena({ phase: 3 });
  p.x = 200;
  f.request("ultimate");
  let t = 0;
  // Runs out of each marked area: away from the nearest armed hazard's centre.
  for (; f.act; t += 1 / 60) {
    const nova = f.hazards.find((h) => h.type === "nova" && h.armed);
    let dir = 0;
    if (nova) dir = p.x < nova.x ? -1 : 1;
    else {
      const near = f.hazards.find((h) => h.armed && Math.abs(h.x - p.x) < h.w / 2 + p.w);
      if (near) dir = p.x < near.x ? -1 : 1;
      if ((p.x < 90 && dir < 0) || (p.x > s.map.width - 90 && dir > 0)) dir = -dir;
    }
    step(s, walk(dir), 1 / 60);
    if (nova) assert.ok(p.hp > 0);
    if (t > 11 && f.act?.st.open) assert.ok(b.damageScale > 1);
    assert.ok(t < 20);
  }
  assert.ok(t > 13 && t < 15.5, "süre " + t);
  assert.ok(p.max - p.hp < 70, "patlamadan kaçıldı");
  assert.equal(b.damageScale, 1);
});

test("each line is spoken once", () => {
  const { s, f, p, b } = arena({ phase: 2 });
  p.x = b.x - 320;
  f.request("needles");
  assert.equal(f.voice, "vo.daelish.power");
  f.line = f.voice = null;
  f.finish();
  f.request("axes");
  assert.equal(f.line, null);
});

// Plays the story up to the running fight.
function story(scene) {
  const s = world(structuredClone(data));
  initStory(s);
  initRpg(s);
  start(s, scene);
  for (let i = 0; i < 40 && !(s.encounter instanceof Daelish); i++) {
    runStory(s);
    s.movie = s.title = s.node = null;
  }
  assert.ok(s.encounter instanceof Daelish);
  assert.equal(current(s).do, "encounter");
  s.encounter.loading = false;
  s.encounter.anchorAt = anchor;
  return s;
}

for (const [label, lose] of [
  ["can eşiği", false],
  ["yenilgi", true],
]) {
  test("story: the first meeting ends by " + label + " with no kill and no reward", () => {
    const s = story("s05.fight"),
      f = s.encounter;
    run(s, 4.5);
    const souls = s.p.souls;
    if (lose) s.p.hp = 0;
    else {
      strike(s, f, 99999);
      until(s, () => f.phase === 2 && !f.act);
      f.ai = false;
      strike(s, f, 99999);
      assert.equal(f.boss.hp, Math.round(f.boss.max * 0.5));
    }
    step(s, walk(), 1 / 60);
    runStory(s);
    assert.equal(s.movie?.id, "cine.ch05.fall");
    assert.ok(s.p.hp > 0);
    assert.equal(s.p.souls, souls);
    assert.ok(!s.events.some((e) => e.kind === "kill"));
    assert.ok(!s.actors.some((a) => a.type === "boss.daelish_first"));
  });
}

test("story: the final fight restarts after death, rewards once and leads to the choice", () => {
  const s = story("s09.fight");
  s.p.hp = 0;
  step(s, walk(), 1 / 60);
  runStory(s);
  const f = s.encounter;
  assert.equal(f.boss.hp, f.boss.max);
  assert.equal(s.actors.filter((a) => a.type === "boss.daelish_final").length, 1);
  f.loading = false;
  f.anchorAt = anchor;
  const souls = s.p.souls;
  f.setPhase(3);
  strike(s, f, 99999);
  run(s, 1);
  runStory(s);
  assert.equal(current(s).do, "encounter", "yenilgi klibi beklenir");
  assert.equal(f.line.textTr, "Onee-san...?");
  run(s, 4);
  assert.equal(s.p.souls - souls, s.data.types["boss.daelish_final"].loot);
  runStory(s);
  assert.equal(s.story.scene, "s09.choice");
  assert.ok(s.movie, "Arnin dönüşümü oynar");
  run(s, 1);
  assert.equal(s.p.souls - souls, s.data.types["boss.daelish_final"].loot);
  cinema(s, 0, true);
});
