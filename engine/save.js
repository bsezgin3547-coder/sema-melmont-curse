import { world, enter } from "./world.js";
import { derive } from "./rpg.js";
import { actions } from "./input.js";
import { heroNames } from "./condition.js";
// Live story enemies keep their damage in the save: the row gets a fifth value, hp.
// It is dropped again after loading, so dying still restarts the encounter at full health.
function wounds(s) {
  const live = structuredClone(s.story.live);
  for (const a of s.actors)
    if (a.tag && a.hp > 0 && a.hp < a.max && live[s.id]?.[a.liveId]) live[s.id][a.liveId][4] = a.hp;
  return live;
}
// Short fingerprint of one scene, to notice that a story was edited under a save.
export function sceneMark(data, scene) {
  const text = JSON.stringify(data.scenes?.[scene]?.steps ?? null);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
export const saveKey = (data) => data.game?.saveKey ?? "ghost";
export function encode(s, input, mixer) {
  let { x, y, hp, mana, souls, mask, gold } = s.p;
  return JSON.stringify({
    saveVersion: 2,
    game: s.data.game?.id,
    scene: s.story ? sceneMark(s.data, s.story.scene) : undefined,
    vars: s.vars,
    name: s.name,
    story: s.story && { ...s.story, live: wounds(s) },
    choices: s.choices,
    music: s.music,
    id: s.id,
    spawn: s.spawn,
    discovered: s.discovered,
    player: { x, y, hp, mana, souls, mask: !!mask, gold },
    rpg: s.rpg,
    quests: s.quests,
    flags: s.flags,
    settings: {
      profile: input.profile,
      bindings: input.bindings,
      zone: input.zone,
      levels: mixer.levels,
    },
  });
}
export function decode(data, text) {
  let v = JSON.parse(text),
    s = world(data);
  function check(ok) {
    if (!ok) throw Error("Geçersiz veya uyumsuz kayıt");
  }
  let number = (n, max = 1e9) => Number.isFinite(n) && n >= 0 && n <= max;
  check(
    typeof v.spawn === "string" &&
      [1, 2].includes(v.saveVersion) &&
      Object.hasOwn(data.maps, v.id),
  );
  // Saves made before games had ids carry none; they are told apart by their storage key.
  check(v.game === undefined || data.game === undefined || v.game === data.game.id);
  v.vars ??= {};
  check(typeof v.vars === "object" && Object.values(v.vars).every(Number.isFinite));
  // Version 1 predates the story: it has no name, gold, choices or script position.
  v.player.gold ??= 0;
  v.name ??= heroNames(data)[0];
  v.story ??= null;
  v.choices ??= {};
  check(
    heroNames(data).includes(v.name) &&
      Object.values(v.choices).every(Number.isInteger) &&
      [null, undefined].concat(typeof v.music === "string" ? v.music : []).includes(v.music),
  );
  if (v.story) {
    let { scene, step, live } = v.story;
    check(
      Object.hasOwn(data.scenes || {}, scene) &&
        Number.isInteger(step) &&
        step >= 0 &&
        step <= data.scenes[scene].steps.length &&
        live &&
        Object.entries(live).every(
          ([map, rows]) =>
            Object.hasOwn(data.maps, map) &&
            Array.isArray(rows) &&
            rows.every(
              (r) =>
                r === null ||
                (Array.isArray(r) &&
                  Object.hasOwn(data.types, r[0]) &&
                  Number.isFinite(r[1]) &&
                  Number.isFinite(r[2]) &&
                  typeof r[3] === "string" &&
                  (r[4] === undefined || number(r[4]))),
            ),
        ),
    );
  }
  Object.assign(s, { story: v.story, flags: v.flags, vars: v.vars });
  enter(s, v.id, v.spawn);
  for (const a of s.actors) {
    const row = a.tag && s.story.live[s.id]?.[a.liveId];
    if (row?.[4] > 0) a.hp = Math.min(a.max, row[4]);
  }
  for (const rows of Object.values(s.story?.live || {}))
    for (const row of rows) if (row?.length > 4) row.length = 4;
  s.events = [];
  for (let a of [v.flags, v.quests, v.rpg.inventory, v.rpg.equipment])
    check(a && typeof a === "object" && !Array.isArray(a));
  let p = v.player,
    r = v.rpg,
    w = r.wheel,
    b = v.settings;
  check(
    number(p.x, s.map.width) &&
      Number.isFinite(p.y) &&
      number(p.hp, s.p.max) &&
      number(p.souls) &&
      number(p.mana, 100) &&
      number(p.gold) &&
      typeof p.mask === "boolean",
  );
  check(
    Array.isArray(v.discovered) &&
      v.discovered.every((k) => Object.hasOwn(data.maps, k)),
  );
  check(
    Array.isArray(r.perks) &&
      new Set(r.perks).size === r.perks.length &&
      r.perks.every((k) => Object.hasOwn(data.perks, k)),
  );
  for (let [k, n] of Object.entries(r.inventory))
    check(Object.hasOwn(data.items, k) && number(n));
  for (let [slot, k] of Object.entries(r.equipment))
    check(data.items[k]?.slot === slot && r.inventory[k] > 0);
  check(
    number(w.xp) &&
      number(w.seconds) &&
      Array.isArray(w.positive) &&
      w.positive.length >= 1 &&
      w.positive.length <= 5 &&
      w.negative.length === (w.positive.length >= 3 ? 2 : 1),
  );
  for (let a of [...w.positive, ...w.negative])
    check(
      ["bonus", "aura", "reach"].includes(a.stat) && Number.isFinite(a.value),
    );
  for (let [id, q] of Object.entries(v.quests))
    check(
      Object.hasOwn(data.quests, id) &&
        number(q.count) &&
        Number.isInteger(q.stage) &&
        q.stage >= 0 &&
        q.stage <= data.quests[id].stages.length &&
        q.paid === (q.stage === data.quests[id].stages.length),
    );
  check(Object.values(v.flags).every((f) => typeof f === "boolean"));
  check(
    [0, 1, 2].includes(b.profile) &&
      number(b.zone, 0.95) &&
      b.bindings.length === 3 &&
      b.bindings.every((m) => actions.every((k) => typeof m[k] === "string")) &&
      ["main", "music", "sfx", "ambient", "dialogue"].every((k) =>
        number(b.levels[k], 1),
      ),
  );
  for (let key of ["x", "y", "hp", "mana", "souls", "mask", "gold"]) s.p[key] = p[key];
  Object.assign(s, {
    rpg: r,
    quests: v.quests,
    flags: v.flags,
    discovered: v.discovered,
    name: v.name,
    choices: v.choices,
    music: v.music ?? null,
    node: null,
    movie: null,
    title: null,
    ending: null,
  });
  derive(s);
  s.camera.follow(s.p, s.map, 0);
  const changed = !!(v.story && v.scene && v.scene !== sceneMark(data, v.story.scene));
  return { s, settings: b, changed };
}
export function save(store, s, input, mixer) {
  if (s.testing) throw Error("Test oturumu · Normal kayıt korunuyor");
  let text = encode(s, input, mixer);
  decode(s.data, text);
  const key = saveKey(s.data);
  let old = store.getItem(key);
  if (old) {
    let valid = true;
    try {
      decode(s.data, old);
    } catch {
      valid = false;
    }
    // An unreadable save is set aside, never overwritten without a copy.
    store.setItem(key + (valid ? ".backup" : ".uyumsuz"), old);
  }
  store.setItem(key, text);
}
