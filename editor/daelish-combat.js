import { el, field } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { Daelish } from "../game/daelish-combat.js";

export function daelishPanel(app) {
  const box = app.open("Petyr Daelish · Savaş testi"),
    fight = app.s.encounter instanceof Daelish ? app.s.encounter : null;
  const ai = el(el(box, "label", "Başlangıçta boss AI açık "), "input");
  ai.type = "checkbox";
  ai.checked = fight?.ai ?? true;
  for (const [map, label] of [["daelish.test.first", "İlk karşılaşma"], ["daelish.test", "Final savaşı"]])
    el(box, "button", label + " · başlat / sıfırla", () => {
      if (app.s.story) app.reset(app.data);
      startEncounter(app.s, map).ai = ai.checked;
      app.close();
    });
  if (!fight) return;
  const b = fight.boss;
  el(box, "p", fight.status + " · " + Math.ceil(b.hp) + " / " + b.max + " HP" + (fight.loading ? " · yükleniyor" : ""));
  field(box, "Boss HP", Math.ceil(b.hp), (v) => {
    if (Number.isFinite(v)) b.hp = fight.seen = Math.max(1, Math.min(v, b.max));
  });
  for (const [key, label] of [["ai", "Boss AI"], ["debug", "Hitbox, anchor ve durum"]])
    el(box, "button", label + " " + (fight[key] ? "açık" : "kapalı"), () => {
      fight[key] = !fight[key];
      daelishPanel(app);
    });
  for (const n of fight.first ? [1, 2] : [1, 2, 3])
    el(box, "button", "Faz " + n, () => {
      fight.setPhase(n);
      daelishPanel(app);
    });
  if (fight.phase < (fight.first ? 2 : 3))
    el(box, "button", "Sonraki faz geçişini oynat", () => {
      if (b.hp) fight.transition();
      app.close();
    });
  const status = el(box, "p");
  el(box, "h3", "Saldırılar (yalnız bu fazda kullanılabilenler)");
  for (const [id, m] of Object.entries(fight.cfg.moves))
    if (fight.allowed(id))
      el(box, "button", m.label, () => {
        if (fight.act?.kind === "move" || fight.act?.kind === "entry") fight.finish();
        if (fight.request(id)) app.close();
        else status.textContent = fight.loading ? "Model yükleniyor." : "Şu anda başlatılamaz (geçiş ya da yenilgi).";
      });
  el(box, "h3", "Denge");
  for (const [object, key, label] of [
    [fight.cfg, "hitGap", "Darbeler arası dokunulmazlık (sn)"],
    [fight.cfg, "fury", "Faz III hız çarpanı"],
    [fight.cfg.rest, fight.phase - 1, "Bu fazda saldırı arası bekleme (sn)"],
    [fight.cfg.moves.drain.stages[1].drain, "interrupt", "Ruh emmeyi kesen hasar"],
    [fight.cfg.moves.drain.stages[1].drain, "heal", "Ruh emme iyileşmesi"],
  ])
    field(box, label, object[key], (v) => {
      if (Number.isFinite(v) && v >= 0) object[key] = v;
    });
}
