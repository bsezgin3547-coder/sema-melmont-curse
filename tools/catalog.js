// Writes docs/ICERIK_KATALOGU.txt from the library records: npm run catalog
import fs from "node:fs";
import { manifest } from "./manifest.js";
import { merge } from "../engine/packs.js";
import { catalog } from "../engine/catalog.js";

const json = (p) => JSON.parse(fs.readFileSync(p));
const files = manifest();
const data = merge(
  json("game/project.json"),
  files.filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
);
fs.writeFileSync("docs/ICERIK_KATALOGU.txt", catalog(data, json("game/library.json"), files) + "\n");
console.log("docs/ICERIK_KATALOGU.txt");
