// The shipped library and games, composed the way the browser does it.
import fs from "node:fs";
import { manifest } from "../tools/manifest.js";
import { compose } from "../engine/game.js";

const json = (p) => JSON.parse(fs.readFileSync(p));
export const library = {
  project: json("game/project.json"),
  packs: manifest().filter((f) => f.path.startsWith("game/packs/")).map((f) => json(f.path)),
  meta: json("game/library.json"),
};
export function game(id, patch = {}, files) {
  const dir = "game/games/" + id + "/",
    own = { ...json(dir + "game.json"), ...patch };
  files ??= (own.story.files ?? []).map((name) => ({ name, text: fs.readFileSync(dir + name, "utf8") }));
  return compose({ ...library, manifest: own, files });
}
