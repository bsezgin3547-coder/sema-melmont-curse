// The project as the game loads it: project.json merged with the content packs.
import fs from "node:fs";
import { manifest } from "../tools/manifest.js";
import { merge } from "../engine/packs.js";

const json = (p) => JSON.parse(fs.readFileSync(p));
export default merge(
  json("game/project.json"),
  manifest().filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
);
