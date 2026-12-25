// Data conditions and "$name" value references shared by dialogue, doors and scripts.
export const value = (s, v) =>
  typeof v === "string" && v[0] === "$" ? s.data.values[v.slice(1)] : v;
export function test(s, c) {
  if (c === undefined) return true;
  if (typeof c === "string") return !!s.flags?.[c];
  if (c.not !== undefined) return !test(s, c.not);
  if (c.all) return c.all.every((v) => test(s, v));
  if (c.any) return c.any.some((v) => test(s, v));
  if (c.gold !== undefined) return s.p.gold >= value(s, c.gold);
  if (c.at) return s.id === c.at;
  if (c.x !== undefined) return s.p.x >= c.x;
  if (c.quest) return !!s.quests[c.quest]?.paid;
  if (c.var) {
    const [id, op, n] = c.var,
      v = s.vars?.[id] ?? 0;
    return { ">=": v >= n, "<=": v <= n, ">": v > n, "<": v < n, "=": v === n, "!=": v !== n }[op];
  }
  return false;
}
// Known spellings for {nameId} and {nameJa}; other names are used as written.
const spellings = { Sema: ["sema", "セマ"], Sera: ["sera", "セラ"] };
export const heroNames = (data) => data?.game?.names ?? Object.keys(spellings);
export function fill(s, text = "") {
  const name = s.name ?? heroNames(s.data)[0];
  const [id, ja] = spellings[name] ?? [name.toLowerCase(), name];
  return text.replaceAll("{name}", name).replaceAll("{nameId}", id).replaceAll("{nameJa}", ja);
}
