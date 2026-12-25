import test from "node:test";
import assert from "node:assert/strict";
import data from "./data.js";
import { game, library } from "./games.js";
import { world, step } from "../engine/world.js";
import { initStory } from "../engine/story.js";
import { initRpg } from "../engine/rpg.js";
import { runStory, start } from "../engine/script.js";
import { save, decode } from "../engine/save.js";
import { advanceStory } from "../editor/driver.js";
import { startEncounter } from "../game/lacrimosa-combat.js";

function session(d, scene = d.story.start) {
  const s = world(d);
  initStory(s);
  initRpg(s);
  s.startEncounter = (state, map) => startEncounter(state, map, { testing: false });
  start(s, scene);
  return s;
}
function finish(s, pick) {
  for (let n = 0; !s.ending; n++) {
    assert(n < 5000, "hikâye bitmedi: " + JSON.stringify(s.story));
    advanceStory(s, pick);
  }
  return s;
}
const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), map };
};
const settings = async () => {
  const { bindings } = await import("../engine/input.js").then((m) => new m.Input());
  return [{ profile: 0, zone: 0.2, bindings }, { levels: { main: 1, music: 1, sfx: 1, ambient: 1, dialogue: 1 } }];
};

test("Melmont oyun paketi eski birleşik veriyi aynen verir", () => {
  const { data: composed, errors } = game("melmont-curse");
  assert.deepEqual(errors, []);
  for (const key of Object.keys(data)) assert.deepEqual(composed[key], data[key], key);
  assert.equal(composed.game.saveKey, "ghost");
});

test("TXT örnek oyunu iki sonuna kadar oynanır", () => {
  const { data: d, errors } = game("kuzey-nobeti");
  assert.deepEqual(errors, []);
  const good = finish(session(d));
  assert.equal(good.ending.id, "nobet_bitti");
  assert.equal(good.quests.magara_temizligi.paid, true);
  assert.equal(good.p.gold, 20 + 100 + 50);
  const other = finish(session(d), (s, list) => list.length - 1);
  assert.equal(other.ending.id, "yol_ayrimi");
});

test("oyun ayarları ortak kütüphaneyi ve diğer oyunu değiştirmez", () => {
  const before = JSON.stringify(library);
  const other = game("kuzey-nobeti").data,
    main = game("melmont-curse").data;
  assert.equal(other.types.hero.hp, 220);
  assert.equal(main.types.hero.hp, data.types.hero.hp);
  assert.notEqual(other.settings.speed, main.settings.speed);
  assert.equal(JSON.stringify(library), before);
  assert.equal(other.features.mask, false);
  const s = session(other);
  step(s, { dir: 0, tap: (a) => a === "mask" }, 1 / 60);
  assert.equal(s.p.mask, undefined);
});

test("kayıtlar oyun kimliğine göre ayrılır ve güncellenen hikâye fark edilir", async () => {
  const store = memory(),
    [keys, mixer] = await settings(),
    main = game("melmont-curse").data,
    other = game("kuzey-nobeti").data;
  const a = session(main),
    b = session(other);
  runStory(a);
  runStory(b);
  save(store, a, keys, mixer);
  const first = store.getItem("ghost");
  save(store, b, keys, mixer);
  assert.equal(store.getItem("ghost"), first);
  assert(store.getItem("ghost:kuzey-nobeti"));
  assert.throws(() => decode(main, store.getItem("ghost:kuzey-nobeti")));
  assert.equal(decode(other, store.getItem("ghost:kuzey-nobeti")).changed, false);
  const edited = structuredClone(other);
  edited.scenes.giris.steps.push({ do: "heal" });
  assert.equal(decode(edited, store.getItem("ghost:kuzey-nobeti")).changed, true);
});

test("boss savaşı TXT'den çağrılır; yenilgi zafer sayılmaz", () => {
  const text =
    "@format 1\n@hikaye b\n@baslik B\n@baslangic a\n== a\n@boss boss.lacrimosa\n@bekle boss_olduruldu\n@son zafer";
  const { data: d, errors } = game("kuzey-nobeti", {}, [{ name: "b.txt", text }]);
  assert.deepEqual(errors, []);
  const s = session(d);
  runStory(s);
  assert.equal(s.id, "lacrimosa.test");
  const idle = { dir: 0, tap: () => false };
  s.p.hp = 0;
  for (let i = 0; i < 3; i++) step(s, idle, 1 / 60), runStory(s);
  assert.equal(s.ending, null);
  assert(s.encounter && s.p.hp === s.p.max);
  s.encounter.boss.hp = 0;
  step(s, idle, 1 / 60);
  runStory(s);
  assert.equal(s.ending.id, "zafer");
});

test("yenilgi dalı ve hatalı oyun tanımı", () => {
  const text =
    "@format 1\n@hikaye b\n@baslik B\n@baslangic a\n== a\n@dusman wolf\n@bekle-oldur dusman | yenilirsen: kotu\n@son iyi\n== kotu\n@son kotu";
  const s = session(game("kuzey-nobeti", {}, [{ name: "b.txt", text }]).data);
  runStory(s);
  s.p.hp = 0;
  runStory(s);
  assert.equal(s.ending.id, "kotu");
  assert.throws(() => game("kuzey-nobeti", { engine: "9.0" }), /motor/);
  assert.match(game("kuzey-nobeti", { mechanics: { uçma: true } }).errors[0].reason, /Bilinmeyen mekanik/);
});

test("yerleşik oyun TXT'ye çoğaltılabilir ve yeni karakter veriyle eklenir", async () => {
  const { exportStory } = await import("../engine/dsl/export.js");
  const source = game("melmont-curse"),
    story = { scenes: {}, nodes: {}, quests: {}, movies: {}, speakers: {}, values: {} };
  for (const pack of source.packs.filter((p) => p.id.startsWith("story.")))
    for (const k in story) Object.assign(story[k], pack[k]);
  const text = exportStory(story, { id: "kopya", title: "Kopya", start: source.data.story.start, speakers: source.data.speakers });
  const copy = game("melmont-curse", { id: "kopya", story: { source: "txt" }, saveKey: undefined }, [{ name: "h.txt", text }]);
  assert.deepEqual(copy.errors, []);
  assert.deepEqual(copy.data.scenes, source.data.scenes);
  assert.equal(copy.data.game.saveKey, "ghost:kopya");
  finish(session(copy.data));

  const scout = { ...structuredClone(source.data.types.hero), name: "İz", hp: 90, settings: { speed: 340 } };
  const other = game("kuzey-nobeti", { content: { types: { scout } }, player: "scout", names: ["İz"], overrides: {}, settings: {} }).data;
  assert.equal(world(other).p.hp, 90);
  assert.equal(other.settings.speed, 340);
});
