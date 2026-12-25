import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import { addGame } from "../tools/add-game.js";
import { packageOf, readPackage } from "../game/package.js";
import { game } from "./games.js";

const png = "data:image/png;base64," + Buffer.from("deneme").toString("base64");
const record = () => ({
  id: "paket-oyunu",
  manifest: {
    schemaVersion: 1, type: "game", id: "paket-oyunu", title: "Paket", story: { source: "txt" },
    assets: [{ type: "image", file: "ui-panel.png" }],
    theme: { accent: "#88aaff" },
  },
  files: [{ name: "Hikâye 1.txt", text: "@format 1\n@hikaye paket-oyunu\n@baslik P\n@baslangic a\n== a\n@son iyi" }],
  assets: { "ui-panel.png": png },
});

test("tam paket özel dosyaları taşır; eksik ve bozuk dosya alınmaz", () => {
  const full = JSON.stringify(packageOf(record(), null, record().assets));
  assert.equal(readPackage(full).assets["ui-panel.png"], png);
  const light = JSON.stringify(packageOf(record()));
  assert.throws(() => readPackage(light), /eksik/);
  assert.equal(readPackage(light, () => record().assets).assets["ui-panel.png"], png);
  assert.throws(() => readPackage(full.replace("data:image/png", "data:text/html")), /bozuk/);
  assert.throws(() => readPackage(full.replaceAll("ui-panel.png", "../x.png")), /dosya adı/);
});

test("araç paketi depoya ekler; hatalı paket hiçbir şey yazmaz", () => {
  const root = fs.mkdtempSync(os.tmpdir() + "/oyun-");
  fs.cpSync("game", root + "/game", { recursive: true });
  const bad = record();
  bad.files[0].text += "\n@sahne-yok";
  assert.throws(() => addGame(root, JSON.stringify(packageOf(bad, null, bad.assets))));
  assert.equal(fs.existsSync(root + "/game/games/paket-oyunu"), false);

  const text = JSON.stringify(packageOf(record(), null, record().assets));
  addGame(root, text);
  const added = JSON.parse(fs.readFileSync(root + "/game/games/paket-oyunu/game.json"));
  assert.deepEqual(added.story.files, ["hikaye1.txt"]);
  assert.equal(fs.readFileSync(root + "/game/games/paket-oyunu/assets/ui-panel.png", "utf8"), "deneme");
  assert.throws(() => addGame(root, text), /zaten depoda/);
  addGame(root, text, { replace: true });
  assert.ok(game("melmont-curse").data);
  fs.rmSync(root, { recursive: true });
});
