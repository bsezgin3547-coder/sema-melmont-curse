import { el, field } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { Snough } from "../game/snough-combat.js";

export function snoughPanel(app) {
  const box = app.open("Cellat Snough · Savaş testi"),
    fight = app.s.encounter instanceof Snough ? app.s.encounter : null;
  const startAI = el(el(box, "label", "Başlangıçta boss AI açık "), "input");
  startAI.type = "checkbox";
  startAI.checked = fight?.ai ?? true;
  el(box, "button", fight ? "Karşılaşmayı sıfırla" : "Karşılaşmayı başlat", () => {
    if (app.s.story) app.reset(app.data);
    startEncounter(app.s, "snough.test").ai = startAI.checked;
    app.close();
  });
  if (!fight) return;
  const b = fight.boss;
  el(box, "p", "Faz " + fight.phase + " · Snough " + Math.ceil(b.hp) + " / " + b.max + " HP");
  field(box, "Boss HP", Math.ceil(b.hp), (v) => {
    if (Number.isFinite(v)) b.hp = fight.seen = Math.max(0, Math.min(v, b.max));
  });
  for (const [key, label] of [["ai", "Boss AI"], ["debug", "Hitbox ve anchor"]])
    el(box, "button", label + " " + (fight[key] ? "açık" : "kapalı"), () => {
      fight[key] = !fight[key];
      snoughPanel(app);
    });
  for (const n of [1, 2])
    el(box, "button", "Faz " + n, () => {
      fight.setPhase(n);
      snoughPanel(app);
    });
  if (fight.phase === 1)
    el(box, "button", "Faz II geçişini oynat", () => {
      if (!b.hp) return;
      fight.transition();
      app.close();
    });
  const status = el(box, "p");
  const list =
    fight.phase === 2
      ? [
          ["combo", "Üçlü kombo"],
          ["spin", "Dönme saldırısı"],
          ["grab", "Yakalama ve fırlatma"],
          ["execution", "Göksel İnfaz serisi"],
        ]
      : [
          ["swing", "Balta savurma"],
          ["slam", "Balta darbesi"],
          ["drag", "Balta sürükleme"],
        ];
  for (const [kind, label] of list)
    el(box, "button", label, () => {
      if (fight.request(kind)) app.close();
      else status.textContent = !fight.ready ? "Model henüz yüklenmedi; biraz bekleyip tekrar dene." : "Önceki saldırı bitmedi ya da Snough yenildi.";
    });
  const two = fight.cfg.phase2;
  // One number forces the series length; the data list stays the default.
  field(box, "İnfaz iniş sayısı", two.execution.drops[fight.series % two.execution.drops.length], (v) => {
    if (Number.isInteger(v) && v > 0 && v <= 10) two.execution.drops = [v];
  });
  for (const [object, key, label] of [
    [fight.cfg, "cooldown", "Faz I bekleme (sn)"],
    [two, "cooldown", "Faz II bekleme (sn)"],
    [two.execution, "warn", "İnfaz uyarısı (sn)"],
    [two.execution.direct, "half", "İnfaz doğrudan yarı genişlik"],
    [two.execution.shock, "damage", "Şok dalgası hasarı"],
  ])
    field(box, label, object[key], (v) => {
      if (Number.isFinite(v) && v > 0) object[key] = v;
    });
}
