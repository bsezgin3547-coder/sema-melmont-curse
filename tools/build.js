import fs from "node:fs";
import { dirname } from "node:path";
import { manifest } from "./manifest.js";
import { validate } from "../engine/validate.js";
import { merge } from "../engine/packs.js";
const files = manifest();
const json = (path) => JSON.parse(fs.readFileSync(path));
validate(
  merge(
    json("game/project.json"),
    files.filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
  ),
);
const scripts = ["game", "engine"].flatMap((dir) =>
  fs
    .readdirSync(dir, { recursive: true })
    .filter((n) => n.endsWith(".js"))
    .map((n) => dir + "/" + n),
);
const dest = "dist";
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
const code = src.replace(
  /await import\(["']\.\/editor\/panel.js["']\)\.then\([^;]+;/,
  "",
);
if (src === code || code.includes("editor/"))
  throw Error("Geliştirme girişi kaldı");
fs.writeFileSync(dest + "/main.js", code);
fs.writeFileSync(dest + "/manifest.json", JSON.stringify(files));
console.log("dist · " + files.length + " manifest entries");
