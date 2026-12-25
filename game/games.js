// Finds the games (built in or made in the browser) and composes the one to run.
import { compose } from "../engine/game.js";
import { loadGames } from "../engine/store.js";

const json = async (path) => {
  const r = await fetch("/" + path);
  if (!r.ok) throw Error(path + " okunamadı");
  return r.json();
};

export async function library(list) {
  const packs = await Promise.all(list.filter((a) => a.path.startsWith("game/packs/")).map((a) => json(a.path)));
  return { project: await json("game/project.json"), packs, meta: await json("game/library.json") };
}

export async function builtinGames(list) {
  const index = await json("game/games/index.json");
  const games = [];
  for (const id of index.games) {
    const dir = "game/games/" + id + "/";
    if (!list.some((a) => a.path === dir + "game.json")) continue; // not part of this build
    const manifest = await json(dir + "game.json");
    const files = await Promise.all(
      (manifest.story.files ?? []).map(async (name) => ({ name, text: await (await fetch("/" + dir + name)).text() })),
    );
    games.push({ id, manifest, files, builtin: true });
  }
  return { games, fallback: index.default };
}

// manage = the developer build, where browser-made games are playable too.
export async function openGame(list, id, manage) {
  const lib = await library(list),
    { games, fallback } = await builtinGames(list);
  if (manage) games.push(...(await loadGames().catch(() => [])));
  const wanted = games.find((g) => g.id === (id ?? fallback)),
    record = wanted ?? games.find((g) => g.id === fallback) ?? games[0];
  const audio = list.filter((a) => a.type === "music").map((a) => a.id);
  const build = (game) => compose({ ...lib, meta: { ...lib.meta, music: audio }, manifest: game.manifest, files: game.files });
  const result = build(record);
  if (!result.data) throw Error(record.id + " · " + result.errors.map((e) => e.reason).join(" · "));
  return { lib, games, record, result, build, missing: id && !wanted ? id : null };
}
