// Boss fights with their own controller. A map names it in "encounter.controller"; the game
// layer registers each controller once (game/bosses/index.js).
// A controller factory takes (state, mapId, options), enters the map and returns
// { boss, update(dt), stop(), draw(c, actor, media), drawOverlay(c), visible(actor), captor }.
const controllers = new Map();

export function register(id, factory) {
  if (controllers.has(id)) throw Error("Boss denetleyicisi iki kez kayıtlı: " + id);
  controllers.set(id, factory);
}
export const registered = (id) => controllers.has(id);
export function startEncounter(s, map, options) {
  const id = s.data.maps[map]?.encounter?.controller,
    factory = controllers.get(id);
  if (!factory) throw Error("Bu boss savaşı bu motorda yok: " + map + " (" + id + ")");
  return factory(s, map, options);
}
// What the story language and the catalog need to know, read from the arena maps.
export function encounterInfo(maps) {
  const encounters = {},
    encounterRigs = {};
  for (const [map, m] of Object.entries(maps)) {
    if (!m.encounter) continue;
    if (m.encounter.boss) encounters[m.encounter.boss] = map;
    encounterRigs[map] = m.encounter.rigs ?? [];
  }
  return { encounters, encounterRigs };
}
