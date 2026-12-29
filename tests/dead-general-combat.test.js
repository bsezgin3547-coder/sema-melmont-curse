import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { world, step, enter } from "../engine/world.js";
import { hurt } from "../engine/combat.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import { encode, decode } from "../engine/save.js";
import { Input } from "../engine/input.js";
import { bossIn } from "../game/overlay.js";
import "../game/bosses/index.js";
import { startEncounter, DeadGeneral } from "../game/dead-general-combat.js";

// Stand-in for the models: every anchor sits in front of the actor at chest height.
const anchor = (_, a, name) => [a.x + a.face * (name.endsWith("_tip") ? 60 : 30), a.y - (a.kind === "axe" || a.rig3d.includes("axe") ? 0 : 60)];
const walk = (dir = 0) => ({ dir, tap: () => false });
function arena({ phase, god = false } = {}) {
  const s = world(structuredClone(data));
  const f = startEncounter(s, "dead_general.test", { anchor });
  f.ai = false;
  s.god = god;
  if (phase) f.setPhase(phase);
  else run(s, 3);
  return { s, f, p: s.p, b: f.boss };
}
const run = (s, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    step(s, walk(), 1 / 60);
    each?.();
  }
};
const until = (s, done, limit = 30, each) => {
  for (let i = 0; i < limit * 60; i++) {
    if (done()) return;
    step(s, walk(), 1 / 60);
    each?.();
  }
  assert.fail("koşul gerçekleşmedi");
};
const strike = (s, f, damage) => {
  f.boss.immune = 0;
  hurt(s, f.boss, damage, f.boss.x > s.p.x ? 1 : -1);
};
const kills = (s) => s.events.filter((e) => e.kind === "kill" && e.target === "boss.radanan").length;

test("every clip and marker the fight waits for exists", () => {
  const cfg = data.maps["dead_general.test"].encounter,
    clips = data.rig3d.dead_general.clips;
  for (const [id, m] of Object.entries(cfg.moves))
    for (const st of m.stages) {
      assert.ok(clips[st.clip], id + " " + st.clip);
      const events = clips[st.clip].events.map((e) => e.id);
      for (const e of [...Object.keys(st.hits ?? {}), ...(st.grab ? ["grab_contact"] : []), ...(st.throwAt ? [st.throwAt] : [])])
        assert.ok(events.includes(e), id + " " + st.clip + " " + e);
      assert.ok(!clips[st.clip].loop || st.seconds, id + " döngü klibi süre ister");
    }
  for (const g of cfg.gait) for (const name of [g.idle, ...g.tiers.map((t) => t.clip)]) assert.ok(clips[name], name);
});

test("no blow skips a phase; the axes leave his hands once, on the release marker", () => {
  const { s, f, b } = arena();
  strike(s, f, 99999);
  assert.equal(b.hp, b.max / 2);
  run(s, 0.1);
  assert.equal(f.act.kind, "transition");
  strike(s, f, 500);
  assert.equal(b.hp, b.max / 2, "geçişte hasar almaz");
  run(s, 1.5);
  assert.equal(f.axes.list.length, 0, "olaydan önce balta yok");
  run(s, 0.5);
  assert.deepEqual(f.axes.list.map((a) => a.side).sort(), ["left", "right"]);
  assert.deepEqual([...b.hidden3d].sort(), ["weapon_left", "weapon_right"]);
  assert.deepEqual(f.axes.list.map((a) => a.rig3d).sort(), ["dead_general_axe_left", "dead_general_axe_right"]);
  until(s, () => !f.act);
  assert.equal(f.phase, 2);
  assert.equal(s.actors.filter((a) => a.kind === "axe").length, 2);
  for (const a of f.axes.list) {
    hurt(s, a, 9999, 1);
    assert.equal(a.role, "npc", "oyuncu saldırıları baltayı hedeflemez");
  }
});

test("an axe locks its line at the warning, hurts on contact and can be stepped out of", () => {
  for (const pattern of ["horizontal", "vertical", "diagonal"])
    for (const dodge of [false, true]) {
      const { s, f, p, b } = arena({ phase: 2 });
      p.x = 450;
      b.x = 1000;
      run(s, 1.5);
      assert.ok(f.axes.strike("left", pattern), pattern);
      const a = f.axes.list.find((x) => x.side === "left"),
        line = structuredClone(a.line);
      if (dodge) p.x = 900;
      run(s, 0.3);
      assert.deepEqual(a.line, line, "çizgi oyuncuyu izlemez");
      until(s, () => a.state === "retreat" || a.state === "hover", 5);
      if (dodge) assert.equal(p.hp, p.max, pattern + " kaçılabilir");
      else assert.ok(p.hp < p.max, pattern + " temas eder");
    }
});

test("the two axes never start their warnings together", () => {
  for (const phase of [2, 3]) {
    const { s, f } = arena({ phase, god: true });
    f.ai = true;
    const starts = [];
    const was = new Map();
    run(s, 16, () => {
      for (const a of f.axes.list) {
        if (a.state === "warn" && was.get(a) !== "warn") starts.push([f.clock, a.side]);
        was.set(a, a.state);
      }
    });
    const gap = f.cfg.axes.phases[phase].gap;
    for (let i = 1; i < starts.length; i++) assert.ok(starts[i][0] - starts[i - 1][0] >= gap - 0.02, "faz " + phase);
    assert.deepEqual(new Set(starts.map((x) => x[1])), new Set(["left", "right"]));
  }
});

test("the guard answers a blow that reaches it, and only that", () => {
  const { s, f, p, b } = arena({ phase: 1 });
  p.x = b.x - 70;
  b.face = -1;
  assert.ok(f.request("block"));
  run(s, 0.4);
  assert.equal(f.act.id, "block", "dokunulmadan karşılık yok");
  strike(s, f, 100);
  assert.equal(b.hp, b.max);
  run(s, 0.05);
  assert.equal(f.act.id, "counter");
  until(s, () => !f.act);
  assert.ok(p.hp < p.max);
});

test("the leap slam reaches a platform and he comes back down", () => {
  const { s, f, p, b } = arena({ phase: 1 });
  b.x = 800;
  Object.assign(p, { x: 500, y: 350, ground: true });
  assert.ok(f.request("leap"));
  until(s, () => !f.act);
  assert.ok(p.hp < p.max);
  run(s, 0.5);
  assert.equal(b.y, 460);
});

const catches = [
  [2, "grab", 120],
  [3, "rage_grab", 150],
];
for (const [phase, id, distance] of catches) {
  test(id + ": real contact catches, crushes and lets go; a dash or distance does not", () => {
    for (const mode of ["caught", "dash", "away", "god"]) {
      const { s, f, p, b } = arena({ phase, god: mode === "god" });
      if (phase === 3) until(s, () => !f.act);
      f.axes.remove();
      p.x = b.x - distance;
      assert.ok(f.request(id), id);
      let held = false;
      until(s, () => !f.act || f.phase !== phase, 20, () => {
        held ||= !!f.held;
        if (mode === "dash") p.immune = 0.2;
        if (mode === "away" && f.boss.anim3d.name.includes("leap")) p.x = 1150;
      });
      assert.equal(held, mode === "caught", id + " " + mode);
      assert.equal(f.held, null);
      assert.equal(p.y, 460, id + " " + mode);
      assert.ok(p.x >= 0 && p.x <= s.map.width);
      assert.equal(p.hp < p.max, mode === "caught", id + " " + mode);
    }
  });
}

test("a held player is released by death, reset and every phase change", () => {
  for (const [label, action] of [
    ["ölüm", (s) => (s.p.hp = 0)],
    ["faz", (s, f) => f.enrage()],
    ["sıfırlama", (s, f) => f.setPhase(2)],
    ["çıkış", (s) => enter(s, "village")],
  ]) {
    const { s, f, p, b } = arena({ phase: 2 });
    f.axes.remove();
    p.x = b.x - 120;
    f.request("grab");
    until(s, () => f.held);
    action(s, f);
    step(s, walk(), 1 / 60);
    assert.ok(!f.held && !s.encounter?.captor, label);
    assert.ok(p.x >= 0 && p.x <= s.map.width && p.y <= 460, label);
  }
});

test("zero health starts the rage without death or reward; 15 simulated seconds end it once", () => {
  const { s, f, b } = arena({ phase: 2, god: true });
  const souls = s.p.souls;
  f.ai = true;
  strike(s, f, 99999);
  assert.equal(b.hp, 1);
  run(s, 0.05);
  assert.equal(b.hp, 0);
  assert.equal(f.phase, 3);
  assert.equal(f.act.kind, "enrage");
  assert.equal(f.rage, 15);
  assert.equal(bossIn(s, new WeakSet()), b, "boş can çubuğu ekranda kalır");
  until(s, () => f.act?.kind !== "enrage");
  assert.ok(f.rage > 14.9, "sayaç dönüşümden sonra başlar");
  run(s, 14, () => {
    strike(s, f, 500);
    assert.notEqual(f.act?.kind, "stagger");
  });
  assert.ok(f.rage > 0 && !f.won);
  assert.equal(kills(s), 0);
  assert.equal(s.p.souls, souls);
  assert.equal(f.defeated, false);
  until(s, () => f.act?.kind === "fall", 2);
  assert.ok(f.axes.list.every((a) => a.state === "fall"));
  const hp = ((s.god = false), s.p.hp);
  until(s, () => f.won, 12);
  assert.equal(s.p.hp, hp, "düşüşte hasar yok");
  assert.equal(f.clip, "death_collapse");
  run(s, 3);
  assert.equal(kills(s), 1);
  assert.equal(s.p.souls - souls, s.data.types["boss.radanan"].loot);
  assert.ok(f.axes.list.every((a) => a.y === 448));
  assert.equal(bossIn(s, new WeakSet()), undefined);
});

test("dying during the rage is a defeat and the arena restarts clean", () => {
  const { s, f, p } = arena({ phase: 3 });
  run(s, 3);
  p.hp = 0;
  step(s, walk(), 1 / 60);
  assert.equal(s.encounter, null);
  assert.equal(f.defeated, false);
  assert.ok(!s.actors.some((a) => a.kind === "axe" || a.type === "boss.radanan"));
  assert.equal(kills(s), 0);
  assert.equal(p.hp, p.max);
});

test("every move of every phase runs to its end without stranding him", () => {
  for (const [id, m] of Object.entries(data.maps["dead_general.test"].encounter.moves)) {
    const { s, f, p, b } = arena({ phase: m.phases[0], god: true });
    if (f.phase === 3) until(s, () => !f.act);
    p.x = b.x - 150;
    assert.ok(f.request(id), id);
    until(s, () => !f.act, 20);
    run(s, 0.5);
    assert.equal(b.y, 460, id);
    assert.ok(b.x >= 70 && b.x <= s.map.width - 70, id);
  }
});

test("the AI fights through all phases to victory", () => {
  const { s, f } = arena({ god: true });
  f.ai = true;
  const used = new Set();
  until(s, () => f.won, 120, () => {
    if (f.act?.id) used.add(f.phase + ":" + f.act.id);
    if (f.phase < 3 && !f.boss.untargetable && Math.round(f.clock * 60) % 30 === 0) strike(s, f, 40);
  });
  for (const phase of [1, 2, 3]) assert.ok([...used].filter((x) => x.startsWith(phase + ":")).length >= 3, "faz " + phase + " " + [...used]);
});

function story() {
  const s = world(structuredClone(data));
  initStory(s);
  initRpg(s);
  start(s, "s03.arena");
  enter(s, "s03.arena");
  return s;
}
function toFight(s) {
  for (let i = 0; i < 60 && !(s.encounter instanceof DeadGeneral); i++) {
    runStory(s);
    s.movie = s.title = s.node = null;
  }
  const f = s.encounter;
  assert.ok(f instanceof DeadGeneral);
  assert.equal(current(s).do, "encounter");
  f.loading = false;
  f.anchorAt = anchor;
  return f;
}

test("story: s03.arena fights him once, through death and reload, and pays once", () => {
  let s = story();
  // A save from before this change still lists the placeholder enemy.
  s.story.live["s03.arena"] = [["boss.radanan", 820, 460, "radanan"]];
  let f = toFight(s);
  assert.equal(s.actors.filter((a) => a.type === "boss.radanan").length, 1);
  assert.equal(s.music, "music.boss.radanan");
  f.setPhase(3);
  run(s, 1);
  s.p.hp = 0;
  step(s, walk(), 1 / 60);
  runStory(s);
  assert.ok(!s.flags["boss.radanan.down"]);
  f = toFight(s);
  assert.equal(f.phase, 1);
  assert.equal(f.boss.hp, f.boss.max);
  f.setPhase(3);
  run(s, 1);
  const mixer = { levels: { main: 1, sfx: 1, music: 1, ambient: 1, dialogue: 1 } };
  s = decode(s.data, encode(s, new Input(), mixer)).s;
  f = toFight(s);
  assert.equal(f.phase, 1, "yüklemede savaş baştan başlar");
  assert.ok(!s.flags["boss.radanan.down"]);
  f.setPhase(3);
  s.god = true;
  const souls = s.p.souls;
  until(s, () => f.won, 40, () => runStory(s));
  runStory(s);
  assert.ok(s.flags["boss.radanan.down"]);
  assert.ok(s.flags["hidden.soul.radanan"]);
  assert.equal(s.story.scene, "s03.night");
  assert.equal(s.p.souls - souls, s.data.types["boss.radanan"].loot);
  run(s, 2);
  assert.equal(s.p.souls - souls, s.data.types["boss.radanan"].loot);
});
