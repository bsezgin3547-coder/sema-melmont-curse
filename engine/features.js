// Optional mechanics a game can switch off. Only what the engine really implements is listed.
export const mechanics = {
  sword: { name: "Kılıç savaşı" },
  whip: { name: "Kırbaç ve tutunma" },
  ranged: { name: "Menzilli saldırı (rüzgâr)", needs: ["mana"] },
  mana: { name: "Mana / enerji barı" },
  mask: { name: "Maske" },
  prayer: { name: "Dua", needs: ["mana"] },
  dash: { name: "Dash" },
  doubleJump: { name: "Çift zıplama (perk ile)", needs: ["perks"] },
  inventory: { name: "Çanta ve ekipman" },
  potions: { name: "İksirler", needs: ["inventory"] },
  souls: { name: "Ruh puanı" },
  gold: { name: "Altın" },
  wheel: { name: "Ruh çarkı", needs: ["souls"] },
  perks: { name: "Perk ağacı", needs: ["souls"] },
  quests: { name: "Görevler" },
};
export const has = (data, id) => data?.features?.[id] !== false;

// wanted: a list of the mechanics that are on, or { id: true|false }. Nothing given = all on.
export function resolveMechanics(wanted) {
  const warnings = [],
    on = {};
  const names = Array.isArray(wanted) ? wanted : Object.keys(wanted ?? {});
  for (const id of names.map((n) => n.replace(/^mechanic\./, "")))
    if (!mechanics[id]) throw Error("Bilinmeyen mekanik: " + id);
  for (const id of Object.keys(mechanics))
    on[id] = Array.isArray(wanted)
      ? wanted.some((n) => n.replace(/^mechanic\./, "") === id)
      : (wanted?.[id] ?? wanted?.["mechanic." + id] ?? true) !== false;
  for (let changed = true; changed; ) {
    changed = false;
    for (const [id, m] of Object.entries(mechanics))
      for (const need of m.needs ?? [])
        if (on[id] && !on[need]) {
          on[id] = false;
          changed = true;
          warnings.push(m.name + " için " + mechanics[need].name + " gerekli; " + m.name + " kapatıldı.");
        }
  }
  return { features: on, warnings };
}
