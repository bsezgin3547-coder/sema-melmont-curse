import fs from "node:fs";
import { dirname } from "node:path";
import { manifest } from "./manifest.js";
import { validate } from "../engine/validate.js";
import { mockVoice } from "./voice.js";
const development = process.argv.includes("--dev");
import { merge } from "../engine/packs.js";
const files = manifest();
const json = (path) => JSON.parse(fs.readFileSync(path));
validate(
  merge(
    json("game/project.json"),
    files.filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
  ),
);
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
for (let path of [
  "index.html",
  "style.css",
  ...scripts,
  ...files.map((f) => f.path),
]) {
  fs.mkdirSync(dirname(dest + "/" + path), { recursive: true });
  fs.copyFileSync(path, dest + "/" + path);
}
const src = fs.readFileSync("main.js", "utf8");
let code = src;
if (development) {
  // Reuse the local mock's WAV bytes without shipping its Node backend.
  const tone = await mockVoice();
  fs.writeFileSync(dest + "/editor/mock.wav", Buffer.from(tone.split(",")[1], "base64"));
  fs.copyFileSync("tools/static-voice.js", dest + "/editor/voice.js");
} else {
  code = src.replace(
    /await import\(["']\.\/editor\/panel.js["']\)\.then\([^;]+;/,
    "",
  );
  if (src === code || code.includes("editor/"))
    throw Error("Geliştirme girişi kaldı");
}
fs.writeFileSync(dest + "/main.js", code);
fs.writeFileSync(dest + "/manifest.json", JSON.stringify(files));
console.log(dest + " · " + files.length + " manifest entries");
