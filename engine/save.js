import { world, enter } from "./world.js";
import { derive } from "./rpg.js";
import { actions } from "./input.js";
export function encode(s, input, mixer) {
  let { x, y, hp, mana, souls, mask } = s.p;
  return JSON.stringify({
    saveVersion: 1,
    id: s.id,
    spawn: s.spawn,
    discovered: s.discovered,
    player: { x, y, hp, mana, souls, mask: !!mask },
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
      v.saveVersion === 1 &&
      Object.hasOwn(data.maps, v.id),
  );
  enter(s, v.id, v.spawn);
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
  for (let key of ["x", "y", "hp", "mana", "souls", "mask"]) s.p[key] = p[key];
  Object.assign(s, {
    rpg: r,
    quests: v.quests,
    flags: v.flags,
    discovered: v.discovered,
  });
  derive(s);
  s.camera.follow(s.p, s.map, 0);
  return { s, settings: b };
}
export function save(store, s, input, mixer) {
  if (s.testing) throw Error("Test oturumu · Normal kayıt korunuyor");
  let text = encode(s, input, mixer);
  decode(s.data, text);
  let old = store.getItem("ghost");
  if (old) {
    let valid = true;
    try {
      decode(s.data, old);
    } catch {
      valid = false;
    }
    if (valid) store.setItem("ghost.backup", old);
  }
  store.setItem("ghost", text);
}
