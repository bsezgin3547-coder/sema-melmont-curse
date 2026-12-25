// A game = the shared content library + one manifest + its story. Composing always works on
// copies, so one game's changes never reach the library or another game.
import { merge, sections } from "./packs.js";
import { validate } from "./validate.js";
import { resolveMechanics } from "./features.js";
import { compile, issue } from "./dsl/compile.js";

export const ENGINE_VERSION = "1.1";
export const gameId = /^[a-z][a-z0-9-]{1,40}$/;
const overridable = ["types", "maps", "items", "perks", "shots", "speakers", "values", "settings"];
const storyOnly = ["scenes", "nodes", "quests"];
const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => String(v).split(".").map(Number));
  return x[0] > y[0] || (x[0] === y[0] && (x[1] || 0) > (y[1] || 0));
};

export function checkManifest(m) {
  const fail = (what) => {
    throw Error("Oyun tanımı geçersiz · " + what);
  };
  if (!m || m.schemaVersion !== 1 || m.type !== "game") fail("tür");
  if (!gameId.test(m.id)) fail("id: küçük harf, rakam ve tire (" + m.id + ")");
  if (typeof m.title !== "string" || !m.title.trim()) fail("title");
  if (m.engine && newer(m.engine, ENGINE_VERSION)) fail("motor " + m.engine + " gerekli, bu motor " + ENGINE_VERSION);
  if (!["packs", "txt"].includes(m.story?.source)) fail("story.source");
  if (m.names && !(Array.isArray(m.names) && m.names.length && m.names.every((n) => typeof n === "string" && n)))
    fail("names");
  return m;
}

// Removes the library's own story. Lines that library NPCs need to stay talkable are kept.
function stripStory(project, packs) {
  const all = merge(project, packs),
    keep = new Set();
  const follow = (id) => {
    const n = id && all.nodes[id];
    if (!n || keep.has(id)) return;
    keep.add(id);
    [n.next, n.else, ...(n.choices || []).map((c) => c.next)].forEach(follow);
  };
  Object.values(all.types).forEach((t) => follow(t.dialogue));
  const clean = (list) => list?.filter((c) => c.do !== "quest");
  // A library condition on one of the removed quests can never become true here.
  const unquest = (v) => {
    if (!v || typeof v !== "object") return v;
    if (v.quest !== undefined && Object.keys(v).length === 1) return "kutuphane.gorev";
    for (const k of Object.keys(v)) v[k] = unquest(v[k]);
    return v;
  };
  for (const holder of [project, ...packs]) {
    delete holder.story;
    delete holder.scenes;
    holder.quests = {};
    unquest(holder.maps);
    unquest(holder.nodes);
    if (!holder.nodes) continue;
    holder.nodes = Object.fromEntries(Object.entries(holder.nodes).filter(([id]) => keep.has(id)));
    for (const n of Object.values(holder.nodes)) {
      if (n.do) n.do = clean(n.do);
      for (const c of n.choices || []) {
        delete c.accept;
        if (c.do) c.do = clean(c.do);
      }
    }
  }
}

const find = (project, packs, section, id) =>
  project[section]?.[id] ?? packs.find((p) => p[section] && Object.hasOwn(p[section], id))?.[section][id];

// Returns { project, packs, data, errors, warnings }. merge(project, packs) === data.
export function compose({ project, packs, meta = {}, manifest, files = [] }) {
  checkManifest(manifest);
  project = structuredClone(project);
  packs = structuredClone(packs);
  const errors = [],
    warnings = [],
    fail = (reason, file = manifest.id + "/game.json") => errors.push(issue("error", file, 0, "", reason)),
    warn = (reason) => warnings.push(issue("warning", manifest.id + "/game.json", 0, "", reason));

  if (manifest.story.source === "txt") stripStory(project, packs);

  // Private content adds records; changing a library record needs "overrides".
  if (manifest.content) {
    const base = merge(project, packs);
    for (const [section, records] of Object.entries(manifest.content)) {
      if (!sections.includes(section)) fail("content." + section + " bilinmiyor");
      for (const id of Object.keys(records))
        if (Object.hasOwn(base[section] ?? {}, id))
          fail("content." + section + "." + id + " kütüphanede var; değiştirmek için overrides kullan.");
    }
    packs.push({ schemaVersion: 1, type: "pack", id: "game." + manifest.id, ...structuredClone(manifest.content) });
  }

  if (manifest.story.source === "txt") {
    const library = merge(project, packs);
    const result = compile(files, library, meta);
    errors.push(...result.errors);
    warnings.push(...result.warnings);
    result.pack.id = "story." + manifest.id;
    if (manifest.story.start) result.pack.story = { start: manifest.story.start };
    for (const section of ["nodes", "quests", "movies", "speakers", "values"])
      for (const id of Object.keys(result.pack[section])) {
        const holder = packs.find((p) => p[section] && Object.hasOwn(p[section], id));
        const inProject = Object.hasOwn(project[section] ?? {}, id);
        // A story may redefine a speaker or value for itself; nodes and quests must be new.
        if ((holder || inProject) && storyOnly.includes(section))
          fail("Kimlik kütüphanede de var: " + id, files[0]?.name);
        if (holder) delete holder[section][id];
        if (inProject) delete project[section][id];
      }
    packs.push(result.pack);
    if (result.head.oyuncu && !manifest.player) manifest = { ...manifest, player: result.head.oyuncu };
  } else if (manifest.story.start) project.story = { start: manifest.story.start };

  for (const [section, patches] of Object.entries(manifest.overrides ?? {})) {
    if (!overridable.includes(section)) {
      fail("overrides." + section + " değiştirilemez");
      continue;
    }
    for (const [id, patch] of Object.entries(patches)) {
      if (section === "settings") project.settings[id] = patch;
      else if (section === "values") {
        const holder = packs.find((p) => p.values && Object.hasOwn(p.values, id));
        (holder ?? project).values = { ...(holder ?? project).values, [id]: patch };
      } else {
        const record = find(project, packs, section, id);
        if (record) Object.assign(record, structuredClone(patch));
        else fail("overrides." + section + "." + id + " bulunamadı");
      }
    }
  }

  const short = (id) => String(id).replace(/^(character|map|item)\./, "");
  const alias = (id) => (id === undefined ? id : meta.aliases?.[id] ?? meta.aliases?.[short(id)] ?? short(id));
  if (manifest.player) project.player = alias(manifest.player);
  if (manifest.startMap) project.start = alias(manifest.startMap);
  if (manifest.inventory)
    project.inventory = Array.isArray(manifest.inventory)
      ? Object.fromEntries(manifest.inventory.map((k) => [short(k), 1]))
      : { ...manifest.inventory };

  const player = find(project, packs, "types", project.player);
  if (player?.role !== "player") fail("Oynanabilir karakter yok: " + project.player);
  // Movement rules: library defaults, then the character, then the game.
  project.settings = { ...project.settings, ...player?.settings, ...manifest.settings };

  try {
    const resolved = resolveMechanics(manifest.mechanics);
    project.features = resolved.features;
    resolved.warnings.forEach(warn);
  } catch (e) {
    fail(e.message);
  }
  project.game = {
    id: manifest.id,
    title: manifest.title,
    version: manifest.version ?? "1",
    saveKey: manifest.saveKey ?? "ghost:" + manifest.id,
    names: manifest.names ?? [player?.name ?? "Sema"],
    startGold: manifest.startGold ?? 0,
    ui: { endTitle: manifest.title, sandbox: false, ...manifest.ui },
  };

  let data = null;
  if (!errors.length)
    try {
      data = merge(project, packs);
      validate(data);
    } catch (e) {
      data = null;
      fail(e.message);
    }
  if (data) {
    const used = JSON.stringify([data.scenes, data.story]);
    if (!data.features.quests && /"do":"quest"/.test(used)) warn("Hikâye görev kullanıyor ama görevler kapalı.");
    if (!data.features.gold && /"do":"(give|take|purse)","gold"/.test(used)) warn("Hikâye altın kullanıyor ama altın kapalı.");
  }
  return { project, packs, data, errors, warnings };
}

// Image ids a game can actually reach, so other games' art is not loaded.
export function reachableImages(data, images, meta = {}) {
  const seen = new Set(),
    strings = new Set();
  const records = ["maps", "types", "rigs", "clips", "shots", "movies", "nodes", "speakers"];
  const queue = [data.player, data.start, data.wind, "idle", "attack", data.scenes, data.quests, data.items, data.perks, data.rig];
  while (queue.length) {
    const v = queue.pop();
    if (typeof v === "string") {
      if (seen.has(v)) continue;
      seen.add(v);
      strings.add(v);
      for (const section of records)
        if (data[section] && Object.hasOwn(data[section], v)) queue.push(data[section][v]);
      if (data.rigs?.[v])
        queue.push(...Object.entries(data.clips).filter(([, c]) => c.rig === v).map(([id]) => id));
      const map = data.maps[v];
      if (map?.encounter) queue.push(...(meta.encounterRigs?.[v] ?? []));
    } else if (v && typeof v === "object") queue.push(...Object.values(v), ...Object.keys(v));
  }
  const prefixes = [...strings].filter((s) => s.startsWith("portrait."));
  return images.filter(
    (id) => strings.has(id) || /^ui[-.]/.test(id) || prefixes.some((p) => id.startsWith(p + ".")),
  );
}
