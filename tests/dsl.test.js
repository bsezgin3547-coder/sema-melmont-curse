import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import data from "./data.js";
import { compile, formatIssue } from "../engine/dsl/compile.js";
import { exportStory } from "../engine/dsl/export.js";
import { parseCondition, formatCondition } from "../engine/dsl/syntax.js";

const library = { ...data, scenes: {}, nodes: {}, quests: {} };
const head = "@format 1\n@hikaye deneme\n@baslik Deneme\n@baslangic a\n";
const run = (body, files) => compile(files ?? [{ name: "h.txt", text: head + body }], library);

test("TXT aynı girdiden aynı paketi üretir ve dosyalar arası bağlanır", () => {
  const files = [
    { name: "1.txt", text: head + "== a\nsema: Merhaba.\n> Git | git: b\n> Kal | etki: @sayi cesaret +1\nsema: Kaldım.\ndevam: b" },
    { name: "2.txt", text: "== b\n@son bitti" },
  ];
  const first = run("", files);
  assert.deepEqual(first.errors, []);
  assert.deepEqual(run("", files).pack, first.pack);
  const line = first.pack.nodes["a.d1"];
  assert.equal(line.choices[0].goto, "b");
  assert.equal(line.choices[1].next, "a.d2");
});

test("hatalar dosya, satır ve nedenle bildirilir", () => {
  const { errors } = run("== a\n@boss boss.unknown\n@git yok\n@ucur\n@bekle (\n== a");
  const text = errors.map(formatIssue).join("\n\n");
  assert.match(text, /HATA\nDosya: h\.txt\nSatır: 6\nKomut: @boss\nNeden: .*boss\.unknown/);
  for (const reason of [/sahne bulunamadı: yok/, /Bilinmeyen komut: @ucur/, /Yinelenen kimlik: a/, /Geçersiz koşul/])
    assert.match(text, reason);
});

test("başlangıç, ulaşılamayan sahne ve beklemesiz döngü denetlenir", () => {
  assert.match(compile([{ name: "x.txt", text: "== a\n@son s" }], library).errors[0].reason, /@format/);
  assert.match(run("== a\n@son s\n== b\n@son t").warnings[0].reason, /ulaşılamıyor: b/);
  assert.match(run("== a\ndevam: b\n== b\ndevam: a").errors[0].reason, /döngü/);
});

test("metin hiçbir zaman kod olarak çalışmaz", () => {
  const { pack, errors } = run("== a\nsema: ${process.exit(1)} \\| düz metin\n@son s");
  assert.deepEqual(errors, []);
  assert.equal(pack.nodes["a.d1"].textTr, "${process.exit(1)} | düz metin");
  assert.match(run('== a\n@son s | veri: {"__proto__": {}}\n').pack.scenes.a.steps[0].do, /ending/);
  assert.equal(Object.prototype.polluted, undefined);
});

test("koşullar iki yönde de aynı ağacı verir", () => {
  for (const c of [
    "a", { not: "a" }, { all: ["a", { any: ["b", { gold: "$room" }] }] }, { any: ["a"] },
    { at: "village" }, { var: ["cesaret", ">=", 2] },
  ])
    assert.deepEqual(parseCondition(formatCondition(c)), c);
});

test("mevcut hikâyenin tamamı TXT'ye aktarılıp kayıpsız geri derlenir", () => {
  const story = { scenes: {}, nodes: {}, quests: {}, movies: {}, speakers: {}, values: {} };
  for (const f of fs.readdirSync("game/packs").filter((f) => f.startsWith("story."))) {
    const pack = JSON.parse(fs.readFileSync("game/packs/" + f));
    for (const k in story) Object.assign(story[k], pack[k]);
  }
  const text = exportStory(story, { id: "melmont-curse", title: "Melmont", start: "s00.cave" });
  const result = compile([{ name: "m.txt", text }], { ...library, movies: {}, speakers: {}, values: {} });
  assert.deepEqual(result.errors, []);
  for (const k in story) assert.deepEqual(result.pack[k], { ...story[k] }, k);
});
