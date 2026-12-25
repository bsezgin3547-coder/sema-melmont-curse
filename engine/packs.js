// Content packs add records next to the project file. Project records override pack records.
export const sections = [
  "rigs",
  "rig3d",
  "clips",
  "types",
  "shots",
  "maps",
  "nodes",
  "quests",
  "movies",
  "scenes",
  "speakers",
  "values",
];
export function merge(project, packs) {
  const added = Object.fromEntries(sections.map((k) => [k, {}]));
  for (let pack of packs) {
    if (pack.schemaVersion !== 1 || pack.type !== "pack") throw Error("Geçersiz paket · " + pack.id);
    for (let k of sections)
      for (let [id, value] of Object.entries(pack[k] || {})) {
        if (Object.hasOwn(added[k], id)) throw Error("Yinelenen paket kimliği · " + id);
        added[k][id] = value;
      }
  }
  const result = { ...project };
  for (let k of sections) result[k] = { ...project[k], ...added[k], ...project[k] };
  // The story entry point may come from a pack.
  for (let pack of packs) if (pack.story) result.story = pack.story;
  return result;
}
