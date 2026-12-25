import fs from "node:fs";
import { dirname } from "node:path";
import { manifest } from "./manifest.js";
import { mockVoice } from "./voice.js";
const development = process.argv.includes("--dev");
import { compose } from "../engine/game.js";
import { assetId } from "../engine/assets.js";
let files = manifest();
const json = (path) => JSON.parse(fs.readFileSync(path));
// Every game in the build must compose cleanly. Production ships one game (--game=<id>).
const library = {
  project: json("game/project.json"),
  packs: files.filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
  meta: json("game/library.json"),
};
const index = json("game/games/index.json");
const chosen = process.argv.find((a) => a.startsWith("--game="))?.slice(7) ?? index.default;
if (!index.games.includes(chosen)) throw Error("Bilinmeyen oyun: " + chosen);
const shipped = development ? index.games : [chosen];
for (const id of shipped) {
  const dir = "game/games/" + id + "/";
  const game = json(dir + "game.json");
  const sources = (game.story.files ?? []).map((name) => ({ name, text: fs.readFileSync(dir + name, "utf8") }));
  for (const a of game.assets ?? [])
    if (!fs.existsSync(dir + "assets/" + a.file)) throw Error(id + " · özel dosya yok: " + a.file);
  const meta = { ...library.meta, music: files.filter((f) => f.type === "music").map((f) => f.id) };
  meta.music.push(...(game.assets ?? []).filter((a) => a.type === "music").map(assetId));
  const result = compose({ ...library, meta, manifest: game, files: sources });
  if (result.errors.length) throw Error(id + " · " + result.errors.map((e) => e.reason).join(" · "));
}
files = files.filter((f) => f.type !== "game" || f.id === "games/index.json" || shipped.includes(f.id.split("/")[1]));
const scripts = ["game", "engine", ...(development ? ["editor"] : [])].flatMap((dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .filter((n) => n.endsWith(".js"))
    .map((n) => dir + "/" + n),
);
const dest = development && !process.argv.includes("--cloudflare") ? "dist-dev" : "dist";
if (fs.existsSync(dest)) {
  if (
    !fs.existsSync(dest + "/manifest.json") ||
    fs.lstatSync(dest).isSymbolicLink()
  )
    throw Error("Çıktı dizinini kontrol edin");
  fs.rmSync(dest, { recursive: true });
}
// Cloudflare refuses single files above 25 MiB.
for (const f of files)
  if (f.type === "model" && fs.statSync(f.path).size > 25 * 1024 * 1024)
    throw Error("25 MiB sınırı aşıldı · " + f.path);
for (let path of [
  "index.html",
  "style.css",
  ...scripts,
  ...files.map((f) => f.path),
]) {
  fs.mkdirSync(dirname(dest + "/" + path), { recursive: true });
  fs.copyFileSync(path, dest + "/" + path);
}
if (!development)
  fs.writeFileSync(dest + "/game/games/index.json", JSON.stringify({ ...index, default: chosen, games: [chosen] }));
const src = fs.readFileSync("main.js", "utf8");
let code = src;
if (development) {
  // Reuse the local mock's WAV bytes without shipping its Node backend.
  const tone = await mockVoice();
  fs.writeFileSync(dest + "/editor/mock.wav", Buffer.from(tone.split(",")[1], "base64"));
  fs.copyFileSync("tools/static-voice.js", dest + "/editor/voice.js");
} else {
  code = src.replace(
    /await import\(["']\.\/editor\/[\w-]+\.js["']\)\.then\([^;]+;/g,
    "",
  );
  if (src === code || code.includes("editor/"))
    throw Error("Geliştirme girişi kaldı");
}
fs.writeFileSync(dest + "/main.js", code);
fs.writeFileSync(dest + "/manifest.json", JSON.stringify(files));
console.log(dest + " · " + files.length + " manifest entries");
