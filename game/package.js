// The package format shared by the browser manager and tools/add-game.js. Data only.
// "Light" holds the manifest and story and refers to the shared library by id; "full" also
// carries the game's private files ("assets": { file name: data URL }).
import { checkManifest, ENGINE_VERSION } from "../engine/game.js";
import { checkData, MAX_TOTAL } from "../engine/assets.js";

export function packageOf(record, data, assets) {
  const manifest = structuredClone(record.manifest);
  const maps = new Set(), types = new Set();
  for (const scene of Object.values(data?.scenes ?? {}))
    for (const c of scene.steps) {
      if (c.do === "map" || c.do === "encounter") maps.add(c.id ?? c.map);
      if (c.do === "spawn" || c.do === "interact") types.add(c.type ?? c.actor);
    }
  return {
    schemaVersion: 1,
    type: "ghost-game-package",
    engine: ENGINE_VERSION,
    manifest,
    files: record.files,
    ...(assets && Object.keys(assets).length ? { assets } : {}),
    dependencies: { player: data?.player, maps: [...maps], types: [...types] },
  };
}

// "known" holds private files already on this device, for a light package of the same game.
export function readPackage(text, known = () => ({})) {
  const v = JSON.parse(text);
  if (v.type !== "ghost-game-package" || v.schemaVersion !== 1) throw Error("Bu dosya bir oyun paketi değil.");
  checkManifest(v.manifest);
  if (!Array.isArray(v.files) || !v.files.every((f) => typeof f.name === "string" && typeof f.text === "string"))
    throw Error("Paketteki hikâye dosyaları bozuk.");
  const manifest = structuredClone(v.manifest);
  delete manifest.saveKey; // every browser game keeps its own save area
  const have = v.assets ?? known(manifest.id) ?? {},
    assets = {};
  let total = 0;
  for (const { file } of manifest.assets ?? []) {
    if (!Object.hasOwn(have, file)) throw Error("Özel dosya eksik: " + file + ". Tam paket gerekli.");
    total += checkData(file, have[file]);
    assets[file] = have[file];
  }
  if (total > MAX_TOTAL) throw Error("Özel dosyalar toplam 80 MB sınırını aşıyor.");
  return { id: manifest.id, manifest, files: v.files.map(({ name, text }) => ({ name, text })), assets };
}
