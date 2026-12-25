import { has } from "./features.js";
export function initRpg(s) {
  s.rpg = {
    inventory: { ...s.data.inventory },
    equipment: {},
    perks: [],
    wheel: {
      xp: 0,
      positive: [{ stat: "bonus", value: 1 }],
      negative: [{ stat: "bonus", value: -1 }],
      seconds: 0,
    },
  };
  derive(s);
}
export function derive(s) {
  let { equipment, perks, wheel } = s.rpg,
    p = s.p;
  Object.assign(p, {
    bonus: 0,
    wind: 0,
    reach: 0,
    aura: 0,
    extraJump: false,
    airDash: false,
  });
  for (let a of [
    ...(has(s.data, "inventory") ? Object.values(equipment).map((k) => s.data.items[k]) : []),
    ...(has(s.data, "perks") ? perks.map((k) => s.data.perks[k]) : []),
    ...(has(s.data, "wheel") ? [...wheel.positive, ...(wheel.seconds ? [] : wheel.negative)] : []),
  ])
    p[a.stat] += a.value;
  p.extraJump = has(s.data, "doubleJump") && perks.some((k) => s.data.perks[k].jump);
  p.airDash = has(s.data, "perks") && perks.some((k) => s.data.perks[k].dash);
}
export function cost(s) {
  return Math.ceil(
    (s.cfg.spin * (10 + s.rpg.wheel.positive.filter((a) => a.lock).length)) /
      10,
  );
}
export function spin(s, rng = Math.random) {
  let price = cost(s),
    w = s.rpg.wheel;
  if (s.p.souls < price) return false;
  let roll = (sign) => ({
    stat: ["bonus", "reach", "aura"][Math.floor(rng() * 3)],
    value: sign * (1 + Math.floor(rng() * s.cfg.roll)),
  });
  s.p.souls -= price;
  w.xp++;
  let n = Math.min(5, 1 + Math.floor(w.xp / s.cfg.unlock));
  w.positive = Array.from({ length: n }, (_, i) =>
    w.positive[i]?.lock ? w.positive[i] : roll(1),
  );
  w.negative = Array.from({ length: n >= 3 ? 2 : 1 }, () => roll(-1));
  derive(s);
  return true;
}
export function useItem(s, k) {
  let r = s.rpg,
    a = s.data.items[k];
  if (!r.inventory[k] || !has(s.data, "inventory") || (!a.slot && !has(s.data, "potions"))) return;
  if (a.slot) {
    if (r.equipment[a.slot] === k) delete r.equipment[a.slot];
    else r.equipment[a.slot] = k;
  } else {
    r.inventory[k]--;
    if (a.minutes) r.wheel.seconds = a.minutes * 60;
    if (a.heal) s.p.hp = Math.min(s.p.max, s.p.hp + a.heal);
  }
  derive(s);
}
export function learn(s, k) {
  let a = s.data.perks[k],
    r = s.rpg;
  if (
    r.perks.includes(k) ||
    s.p.souls < a.price ||
    (a.requires && !r.perks.includes(a.requires))
  )
    return false;
  s.p.souls -= a.price;
  r.perks.push(k);
  derive(s);
  return true;
}
export function elapse(s, dt) {
  let w = s.rpg.wheel;
  if (w.seconds > 0) {
    w.seconds = Math.max(0, w.seconds - dt);
    if (!w.seconds) derive(s);
  }
}
