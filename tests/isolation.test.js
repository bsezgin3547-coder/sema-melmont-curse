import test from "node:test";
import assert from "node:assert/strict";
import { game } from "./games.js";

test("yeni oyun eski hikâyenin kapı koşullarını ve NPC sözlerini almaz; Melmont aynı kalır", () => {
  const melmont = game("melmont-curse").data,
    other = game("kuzey-nobeti").data;
  const door = (data, map, target) => data.maps[map].doors.find((d) => d.target === target);
  assert.ok(door(melmont, "s01.village", "s01.quarter").requires);
  assert.equal(door(other, "s01.village", "s01.quarter").requires, undefined);
  for (const type of Object.values(other.types).filter((t) => t.role === "npc"))
    assert.match(type.dialogue, /^kutuphane\./);
  assert.equal(melmont.types["npc.queen"].dialogue, "l358");

  const text =
    "@format 1\n@hikaye k\n@baslik K\n@baslangic a\n@npc-diyalog npc.queen selam\n" +
    "@kapi s01.village s01.quarter | kosul: acik\n@harita-bos s00.cave1\n== a\n@son iyi\n:: selam\nsema: Selam.";
  const own = game("kuzey-nobeti", {}, [{ name: "k.txt", text }]);
  assert.deepEqual(own.errors, []);
  assert.ok(own.data.nodes[own.data.types["npc.queen"].dialogue]);
  assert.equal(own.data.types["npc.queen"].dialogue.startsWith("kutuphane."), false);
  assert.ok(door(own.data, "s01.village", "s01.quarter").requires);
  assert.deepEqual(own.data.maps["s00.cave1"].entities, []);
});
