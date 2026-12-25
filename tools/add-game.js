// Adds a game package made in the browser to the repository, so it can be built and
// published on its own.  node tools/add-game.js <paket.oyun.json> [--replace]
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { compose } from "../engine/game.js";
import { readPackage } from "../game/package.js";
import { assetId, mime } from "../engine/assets.js";
import { manifest } from "./manifest.js";

// Nothing is written unless the whole package is valid.
export function addGame(root, text, { replace = false } = {}) {
  const path = (p) => root + "/" + p,
    json = (p) => JSON.parse(fs.readFileSync(path(p)));
  const index = json("game/games/index.json");
  const known = (id) => {
    const dir = path("game/games/" + id + "/assets/");
    if (!/^[a-z][a-z0-9-]+$/.test(id) || !fs.existsSync(dir)) return {};
    return Object.fromEntries(
      fs.readdirSync(dir).map((f) => [f, "data:" + mime[f.split(".").at(-1)] + ";base64," + fs.readFileSync(dir + f, "base64")]),
    );
  };
  const record = readPackage(text, known),
    { id } = record;
  if (index.games.includes(id)) {
    if (!replace) throw Error(id + " zaten depoda. Üzerine yazmak için --replace ekle.");
    if (json("game/games/" + id + "/game.json").story.source !== "txt")
      throw Error(id + " yerleşik hikâyeli oyun; paketle değiştirilemez.");
  }
  if (record.manifest.story.source !== "txt") throw Error("Paket TXT hikâyeli olmalı.");
  const used = new Set();
  const files = record.files.map((f, i) => {
    let name = /^[a-z0-9_-]+\.txt$/.test(f.name) ? f.name : "hikaye" + (i + 1) + ".txt";
    while (used.has(name)) name = "h-" + name;
    used.add(name);
    return { name, text: f.text };
  });
  const game = { ...record.manifest, story: { ...record.manifest.story, source: "txt", files: [...used] } };
  const shipped = manifest();
  const project = json("game/project.json"),
    packs = shipped.filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
    meta = json("game/library.json");
  meta.music = [
    ...shipped.filter((f) => f.type === "music").map((f) => f.id),
    ...(game.assets ?? []).filter((a) => a.type === "music").map(assetId),
  ];
  const result = compose({ project, packs, meta, manifest: game, files });
  if (result.errors.length) throw Error(result.errors.map((e) => e.file + ":" + e.line + " " + e.reason).join("\n"));

  const dir = path("game/games/" + id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir + "/assets", { recursive: true });
  for (const f of files) fs.writeFileSync(dir + "/" + f.name, f.text);
  for (const [file, url] of Object.entries(record.assets))
    fs.writeFileSync(dir + "/assets/" + file, Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
  fs.writeFileSync(dir + "/game.json", JSON.stringify(game, null, 2) + "\n");
  if (!index.games.includes(id)) index.games.push(id);
  fs.writeFileSync(path("game/games/index.json"), JSON.stringify(index, null, 2) + "\n");
  return { id, warnings: result.warnings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, ...flags] = process.argv.slice(2);
  try {
    if (!file) throw Error("Kullanım: npm run add-game -- <paket.oyun.json> [--replace]");
    const { id, warnings } = addGame(".", fs.readFileSync(file, "utf8"), { replace: flags.includes("--replace") });
    for (const w of warnings) console.warn("Uyarı: " + w.reason);
    console.log(
      "game/games/" + id + " eklendi.\n" +
        "Dene:     npm run dev  →  /?oyun=" + id + "\n" +
        "Yayınla:  npm run build -- --game=" + id + "  (dist/ yalnız bu oyunu içerir)",
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
