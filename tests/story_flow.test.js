import "../game/bosses/index.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { merge } from "../engine/packs.js";
import { validate } from "../engine/validate.js";
import { world, step, enter } from "../engine/world.js";
import { initStory, processEvents, choose, choices, show, cinema } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { start, runStory, current } from "../engine/script.js";
import { fill } from "../engine/condition.js";
import { encode, decode } from "../engine/save.js";
import { Input } from "../engine/input.js";
import { advanceStory, skipTo, satisfy, answer } from "../editor/driver.js";

const json = (p) => JSON.parse(fs.readFileSync(p));
const packs = fs.readdirSync("game/packs").map((f) => json("game/packs/" + f));
const data = validate(merge(json("game/project.json"), packs));
const mixer = { levels: { main: 1, sfx: 1, music: 1, ambient: 1, dialogue: 1 } };
function game(name = "Sema") {
  const s = world(data);
  initStory(s);
  initRpg(s);
  s.name = name;
  start(s, data.story.start);
  return s;
}
// Choose option `n` wherever it exists, except at the final question.
const picker = (n, last) => (s, list) => (s.node === "l724" ? last : Math.min(n, list.length - 1));
function play(s, pick, each) {
  const scenes = [];
  for (let n = 0; !s.ending; n++) {
    assert(n < 5000, "akış döngüde · " + s.story.scene);
    each?.(s);
    if (scenes.at(-1) !== s.story.scene) scenes.push(s.story.scene);
    advanceStory(s, pick);
  }
  return scenes;
}
const order = Object.keys(data.scenes).filter((id) => id !== "s09.good" && id !== "s09.bad");

for (let [label, first, last, ending] of [
  ["normal, iyi son 1", 0, 0, "good"],
  ["agresif, iyi son 2", 1, 1, "good"],
  ["alaycı, kötü son", 2, 2, "bad"],
]) {
  test("baştan sona: " + label, () => {
    const s = game();
    const scenes = play(s, picker(first, last));
    assert.equal(s.ending.id, ending);
    assert.deepEqual(scenes.filter((id) => !/s09\.(good|bad)/.test(id)), order);
    for (let q of Object.keys(data.quests).filter((id) => id.startsWith("q."))) assert(s.quests[q]?.paid, q);
    assert(s.p.gold > 0);
  });
}
test("her kayıt noktasından yükleyip bitirme", () => {
  let s = game("Sera"),
    saves = 0,
    last = "";
  for (let n = 0; !s.ending; n++) {
    assert(n < 8000);
    const at = s.story.scene + ":" + s.story.step;
    if (!s.node && !s.movie && !s.title) {
      runStory(s);
      if (!s.node && !s.movie && !s.title && !s.ending && at !== last && current(s)) {
        last = s.story.scene + ":" + s.story.step;
        const gold = s.p.gold,
          quests = JSON.stringify(s.quests);
        s = decode(data, encode(s, new Input(), mixer)).s;
        assert.equal(s.name, "Sera");
        assert.equal(s.p.gold, gold);
        assert.equal(JSON.stringify(s.quests), quests);
        assert.equal(s.story.scene + ":" + s.story.step, last);
        saves++;
      }
    }
    advanceStory(s, picker(0, 0));
  }
  assert(saves > 25, "kayıt noktası " + saves);
});
test("sinematikler bir kez oynar", () => {
  const seen = [];
  let open = null;
  play(game(), picker(0, 0), (s) => {
    if (s.movie && s.movie !== open) seen.push(s.movie.id);
    open = s.movie;
  });
  assert.equal(seen.length, new Set(seen).size, seen.join());
  assert(seen.includes("cine.dojo"));
  assert.equal(data.movies["cine.dojo"].frames.length, 8);
});
test("dünya döngüsü: yürü, kapı, ölüm ve canlanan boss", () => {
  const s = game(),
    i = new Input();
  const frame = () => {
    runStory(s);
    if (s.title) s.title = null;
    if (s.movie) return cinema(s, 0, true);
    if (s.node) return answer(s);
    step(s, i, 1 / 60);
    processEvents(s);
    i.end();
  };
  const key = i.bindings[0];
  frame();
  frame();
  i.key(key.right, true);
  for (let n = 0; n < 900 && s.p.x < 1220; n++) frame();
  i.key(key.right, false);
  i.key(key.use, true);
  frame();
  i.key(key.use, false);
  assert.equal(s.id, "s00.cave2");
  enter(s, "s00.cave3");
  for (let n = 0; n < 8; n++) frame();
  const boss = () => s.actors.filter((a) => a.type === "boss.spriggan");
  assert.equal(boss().length, 1);
  boss()[0].hp = 1;
  s.p.hp = 0;
  frame();
  assert.equal(s.p.hp, s.p.max);
  assert.equal(boss().length, 1);
  assert.equal(boss()[0].hp, boss()[0].max);
});
for (let [label, act] of [
  ["can eşiği", (s) => (s.encounter.setPhase(2), (s.encounter.boss.hp = 100))],
  ["oyuncu yenilgisi", (s) => (s.p.hp = 0)],
]) {
  test("ilk Daelish savaşı biter: " + label, () => {
    const s = game(),
      i = new Input();
    skipTo(s, "s05.fight");
    runStory(s);
    s.title = null;
    runStory(s);
    s.encounter.loading = false;
    s.encounter.anchorAt = (_, a) => [a.x + a.face * 40, a.y - 60];
    act(s);
    step(s, i, 1 / 60);
    processEvents(s);
    runStory(s);
    assert.equal(s.movie?.id, "cine.ch05.fall");
    assert(s.p.hp > 0);
    assert(!s.actors.some((a) => a.type === "boss.daelish_first"));
  });
}
test("sahne atlama her sahneye ulaşır", () => {
  for (let id of Object.keys(data.scenes)) {
    const s = game();
    skipTo(s, id);
    assert.equal(s.story.scene, id);
    assert.equal(s.story.step, 0);
  }
});
test("oda ücreti bir kez alınır, altın yetmezse kilitlenmez", () => {
  const s = game();
  s.flags["arnin.with"] = true;
  const pick = (text) => choose(s, choices(s).find((c) => c.text === text));
  s.p.gold = 40;
  show(s, "inn.plague.menu");
  pick("Oda kiralamak istiyorum.");
  while (!choices(s).length) show(s, data.nodes[s.node].next);
  pick("Odayı kirala");
  assert.equal(s.p.gold, 25);
  pick("Daha sonra");
  show(s, "inn.plague.menu");
  pick("Oda kiralamak istiyorum.");
  assert.equal(s.node, "inn.already");
  pick("Odama git");
  pick("Sabaha kadar dinlen");
  assert.equal(s.p.gold, 25);
  assert(s.flags["inn.slept"]);
  s.p.gold = 0;
  s.flags["inn.slept"] = false;
  show(s, "inn.plague.menu");
  pick("Oda kiralamak istiyorum.");
  pick("Odayı kirala");
  while (!choices(s).length) show(s, data.nodes[s.node].next);
  pick("Arabada uyu");
  assert(s.flags["inn.slept"]);
});
test("isim değişkeni ve eski kayıt", () => {
  const s = game("Sera");
  assert.equal(fill(s, "{name} {nameId} {nameJa}"), "Sera sera セラ");
  for (let n of Object.values(data.nodes))
    assert(!/\bSema\b/.test(n.textTr), n.textTr);
  const old = JSON.parse(encode(s, new Input(), mixer));
  old.saveVersion = 1;
  for (let k of ["name", "story", "choices", "music"]) delete old[k];
  delete old.player.gold;
  const loaded = decode(data, JSON.stringify(old)).s;
  assert.equal(loaded.p.gold, 0);
  assert.equal(loaded.story, null);
});
test("Arnin'in sırrı taht salonundan önce görünmez", () => {
  const s = game();
  let revealed = false;
  play(s, picker(0, 0), (s) => {
    revealed ||= s.story.scene === "s05.betrayal";
    if (revealed) return;
    const shown = [
      s.node && data.nodes[s.node].speaker + data.nodes[s.node].textTr,
      s.title && s.title.text + s.title.sub,
      s.map.name,
      current(s)?.label,
      ...Object.keys(s.quests).map((q) => data.quests[q].name),
    ].join(" ");
    assert(!/Daelish|Gluttony/i.test(shown), shown);
  });
});
// Runs until a fight is waiting, without resolving it.
function toFight(s) {
  for (let n = 0; ; n++) {
    assert(n < 200);
    if (s.title) s.title = null;
    else if (s.movie) cinema(s, 0, true);
    else if (s.node) answer(s);
    else {
      runStory(s);
      if (s.node || s.movie || s.title) continue;
      if (current(s).do === "waitKill") return;
      satisfy(s);
    }
  }
}
test("F2 ile yenilen boss da karşılaşmayı bitirir", () => {
  const s = game();
  toFight(s);
  satisfy(s);
  runStory(s);
  assert.equal(s.story.scene, "s00.roadside");
  assert(!s.actors.some((a) => a.tag === "spriggan"));
});
test("oyun döngüsünde ölen boss karşılaşmayı bitirir", () => {
  for (let id of ["s00.cave"]) {
    const s = game(),
      i = new Input();
    skipTo(s, id);
    toFight(s);
    const tag = current(s).tag;
    for (let a of s.actors.filter((a) => a.tag === tag)) {
      a.hp = 0;
      s.events.push({ kind: "kill", target: a.type });
    }
    step(s, i, 1 / 60);
    processEvents(s);
    runStory(s);
    assert(current(s)?.do !== "waitKill" || s.story.scene !== id, id);
  }
});

// PR 8 denetim bulguları
test("bozuk koşul ağacı doğrulamada reddedilir", () => {
  for (const bad of [null, "", 5, [], {}, { not: null }, { all: "a" }, { any: [null] }, { at: "yok" }, { gold: "$yok" }, { x: 1, at: "field" }, { flag: "a" }]) {
    const d = structuredClone(data);
    d.scenes["s00.cave"].steps.unshift({ do: "wait", if: bad });
    assert.throws(() => validate(d), /Geçersiz alan/, JSON.stringify(bad));
    const e = structuredClone(data);
    Object.values(e.nodes).find((n) => n.choices).choices[0].requires = bad;
    assert.throws(() => validate(e), /Geçersiz alan/, "choice " + JSON.stringify(bad));
  }
});
test("kayıttaki düşman satırı bozuksa reddedilir", () => {
  const s = game();
  toFight(s);
  const good = encode(s, new Input(), mixer);
  decode(data, good);
  for (const [at, bad] of [[1, "bad"], [2, null], [3, 7], [4, "x"], [4, -5]]) {
    const v = JSON.parse(good);
    v.story.live[v.id][0][at] = bad;
    assert.throws(() => decode(data, JSON.stringify(v)), /Geçersiz/, at + " " + bad);
  }
});
test("boss canı kayıtta korunur, ölünce karşılaşma tam canla başlar", () => {
  const s = game();
  toFight(s);
  const tag = current(s).tag,
    boss = () => (a) => a.tag === tag;
  s.actors.find(boss()).hp = 7;
  let loaded = decode(data, encode(s, new Input(), mixer)).s;
  assert.equal(loaded.actors.find(boss()).hp, 7);
  loaded = decode(data, encode(loaded, new Input(), mixer)).s;
  assert.equal(loaded.actors.find(boss()).hp, 7);
  loaded.p.hp = 0;
  step(loaded, new Input(), 1 / 60);
  const fresh = loaded.actors.find(boss());
  assert.equal(fresh.hp, fresh.max);
});
