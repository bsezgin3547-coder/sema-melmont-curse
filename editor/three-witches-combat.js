import { el } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { ThreeWitches } from "../game/three-witches-combat.js";

export function witchPanel(app) {
  const box = app.open("Üç Cadı · Savaş testi"),
    fight = app.s.encounter instanceof ThreeWitches ? app.s.encounter : null;
  const begin = (phase) => {
    const ai = fight?.ai ?? true;
    if (app.s.story) app.reset(app.data);
    startEncounter(app.s, "three_witches.arena", { phase }).ai = ai;
    app.close();
  };
  el(box, "button", "Faz I başlat / sıfırla", () => begin("chase"));
  el(box, "button", "Faz II başlat / sıfırla", () => begin("copy"));
  if (!fight) return;
  el(box, "p", "Faz: " + fight.phase + " · " + fight.carts.map((a) => a.name + " " + Math.ceil(a.hp)).join(" · "));
  for (const [key, label] of [["ai", "Boss AI"], ["debug", "Hitbox"]])
    el(box, "button", label + " " + (fight[key] ? "açık" : "kapalı"), () => {
      fight[key] = !fight[key];
      witchPanel(app);
    });
  const status = el(box, "p");
  for (const [label, run] of [
    ["Genç: kukla fırlat", () => fight.throwPuppet(0)],
    ["Orta yaşlı: kukla fırlat", () => fight.throwPuppet(1)],
    ["İğne saldırısı", () => fight.stab()],
    ["Kopya: kılıç", () => fight.slash()],
    ["Kopya: rüzgâr", () => fight.shoot()],
  ])
    el(box, "button", label, () => {
      if (run()) app.close();
      else status.textContent = "Bu saldırı şu an kullanılamıyor.";
    });
  for (const [i, a] of fight.sisters.entries())
    el(box, "button", a.name + " yenilsin", () => {
      fight.sisters[i].hp = 0;
      app.close();
    });
}
