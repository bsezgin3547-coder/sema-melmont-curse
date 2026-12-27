import { el, field } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { Nalenia } from "../game/nalenia-combat.js";

export function naleniaPanel(app) {
  const box = app.open("Nalenia · Savaş testi"),
    fight = app.s.encounter instanceof Nalenia ? app.s.encounter : null;
  const ai = el(el(box, "label", "Başlangıçta boss AI açık "), "input");
  ai.type = "checkbox";
  ai.checked = fight?.ai ?? true;
  el(box, "button", fight ? "Karşılaşmayı sıfırla" : "Karşılaşmayı başlat", () => {
    if (app.s.story) app.reset(app.data);
    startEncounter(app.s, "nalenia.test").ai = ai.checked;
    app.close();
  });
  if (!fight) return;
  const b = fight.boss;
  el(box, "p", fight.status + " · " + Math.ceil(b.hp) + " / " + b.max + " HP" + (fight.loading ? " · yükleniyor" : ""));
  for (const [key, label] of [["ai", "Boss AI"], ["debug", "Hitbox, anchor ve durum"]])
    el(box, "button", label + " " + (fight[key] ? "açık" : "kapalı"), () => {
      fight[key] = !fight[key];
      naleniaPanel(app);
    });
  for (const n of [1, 2])
    el(box, "button", "Faz " + n, () => {
      fight.setPhase(n);
      naleniaPanel(app);
    });
  if (fight.phase === 1)
    el(box, "button", "Faz II geçişini oynat", () => {
      fight.transition();
      app.close();
    });
  const status = el(box, "p");
  const use = (id) => {
    if (fight.act?.kind === "attack") fight.finish();
    if (fight.act?.kind === "hurt" || fight.act?.kind === "retreat") fight.finish();
    if (fight.request(id)) app.close();
    else status.textContent = fight.loading ? "Modeller yükleniyor." : "Şu anda başlatılamaz (geçiş ya da ölüm).";
  };
  el(box, "h3", "Saldırılar");
  for (const [id, a] of Object.entries(fight.set.attacks)) el(box, "button", a.label, () => use(id));
  el(box, "h3", "Denge");
  const number = (object, key, label, min = 0) =>
    field(box, label, object[key], (v) => {
      if (Number.isFinite(v) && v >= min) object[key] = v;
    });
  field(box, "Boss HP", Math.ceil(b.hp), (v) => {
    if (Number.isFinite(v)) b.hp = fight.seen = Math.max(1, Math.min(v, b.max));
  });
  number(fight.cfg.lifesteal, "perHit", "Vuruş başına can yenileme");
  number(fight.set, "rest", "Saldırı arası bekleme (sn)");
  number(fight.set, "chainChance", "Kombo bağlama olasılığı");
  number(fight.set.gait.run, "speed", "Koşu hızı", 1);
  for (const a of Object.values(fight.set.attacks))
    number(a, "cooldown", a.label + " · bekleme (sn)");
}
