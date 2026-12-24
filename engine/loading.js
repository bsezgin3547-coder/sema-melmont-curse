// Loading screen configuration: validation and image choice. No DOM here.
export const loadingDefaults = { schemaVersion: 1, seconds: 1.5, pool: [], areas: {} };

const names = (v) => Array.isArray(v) && v.every((n) => typeof n === "string");

export function parseLoading(data) {
  const l = { ...loadingDefaults, ...data };
  if (
    l.schemaVersion !== 1 ||
    !(Number.isFinite(l.seconds) && l.seconds >= 0 && l.seconds <= 30) ||
    !names(l.pool) ||
    !l.areas ||
    typeof l.areas !== "object" ||
    Array.isArray(l.areas) ||
    !Object.values(l.areas).every(names)
  )
    throw Error("Geçersiz loading.json");
  return structuredClone(l);
}

// The first key with an existing image wins, then the pool, then every image.
export function pickImage(config, library, keys, random = Math.random) {
  const present = (list) => (list ?? []).filter((n) => library.includes(n));
  const list =
    [...keys.map((k) => config.areas[k]), config.pool].map(present).find((l) => l.length) ?? library;
  return list.length ? list[Math.floor(random() * list.length)] : null;
}
