// Finds the games (built in or made in the browser) and composes the one to run.
import { compose } from "../engine/game.js";
import { merge } from "../engine/packs.js";
import { assetId } from "../engine/assets.js";

const json = async (path) => {
  const r = await fetch("/" + path);
  if (!r.ok) throw Error(path + " okunamadı");
  return r.json();
};

export async function library(list) {
  const packs = await Promise.all(list.filter((a) => a.path.startsWith("game/packs/")).map((a) => json(a.path)));
  return { project: await json("game/project.json"), packs, meta: await json("game/library.json") };
}

export async function builtinGames() {
  const index = await json("game/games/index.json");
  const games = [];
  for (const id of index.games) {
    const dir = "game/games/" + id + "/";
    const manifest = await json(dir + "game.json");
    const files = await Promise.all(
      (manifest.story.files ?? []).map(async (name) => ({ name, text: await (await fetch("/" + dir + name)).text() })),
    );
    games.push({ id, manifest, files, builtin: true });
  }
  return { games, fallback: index.default };
}

// extra = browser-made games, offered by the developer build only.
export async function openGame(list, id, extra = []) {
  const lib = await library(list),
    { games, fallback } = await builtinGames();
  games.push(...extra.filter((e) => !games.some((g) => g.id === e.id)));
  const wanted = games.find((g) => g.id === (id ?? fallback)),
    record = wanted ?? games.find((g) => g.id === fallback) ?? games[0];
  const audio = list.filter((a) => a.type === "music").map((a) => a.id);
  const build = (game) => {
    const own = Array.isArray(game.manifest.assets) ? game.manifest.assets.filter((a) => a.type === "music") : [];
    const meta = { ...lib.meta, music: [...audio, ...own.map(assetId)] };
    return compose({ ...lib, meta, manifest: game.manifest, files: game.files });
  };
  let current = record,
    result = build(current);
  // A broken browser game never blocks the default one.
  if (!result.data && !current.builtin) result = build((current = games.find((g) => g.id === fallback) ?? games[0]));
  if (!result.data) throw Error(current.id + " · " + result.errors.map((e) => e.reason).join(" · "));
  lib.data = merge(lib.project, lib.packs);
  return { lib, games, record: current, result, build };
}
