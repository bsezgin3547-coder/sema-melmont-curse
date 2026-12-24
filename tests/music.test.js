import test from "node:test";
import assert from "node:assert/strict";
import { MusicPlayer, parseMusic } from "../engine/music.js";
import { areaKeys } from "../game/soundtrack.js";

test("priority: cinematic, boss, combat, region, idle; menu stands alone", () => {
  const s = { id: "field", movie: { id: "intro" } };
  assert.deepEqual(areaKeys(s, { boss: "boss.x", combat: true }), [
    "cinematic:intro", "cinematic", "boss:boss.x", "boss", "combat", "region:field", "idle",
  ]);
  assert.deepEqual(areaKeys(s, { menu: true, combat: true }), ["menu"]);
});

test("same track keeps playing, changes crossfade, missing files are skipped", () => {
  const made = [];
  const player = new MusicPlayer((src) => {
    const audio = { src, played: 0, play() { this.played++; }, pause() {} };
    made.push(audio);
    return audio;
  });
  player.update(2, ["a b.mp3"]);
  player.update(1, ["a b.mp3", "c.ogg"]);
  assert.equal(made.length, 1);
  assert.equal(made[0].src, "/a%20b.mp3");
  player.update(1, ["d.wav"]);
  assert.deepEqual([made[0].volume, made[1].volume], [0.5, 0.5]);
  made[1].onerror();
  player.update(2, ["d.wav"]);
  assert.equal(player.voices.length, 0);
  assert.throws(() => parseMusic({ areas: { idle: "a.mp3" } }));
});
