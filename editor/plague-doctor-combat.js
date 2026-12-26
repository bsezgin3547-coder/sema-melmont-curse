import { el, field } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { PlagueDoctor } from "../game/plague-doctor-combat.js";

export function doctorPanel(app) {
  const box = app.open("Veba Doktoru · Savaş testi"),
    fight = app.s.encounter instanceof PlagueDoctor ? app.s.encounter : null;
  const startAI = el(el(box, "label", "Başlangıçta boss AI açık "), "input");
  startAI.type = "checkbox";
  startAI.checked = fight?.ai ?? true;
  el(box, "button", fight ? "Karşılaşmayı sıfırla" : "Karşılaşmayı başlat", () => {
    if (app.s.story) app.reset(app.data);
    startEncounter(app.s, "plague_doctor.test").ai = startAI.checked;
    app.close();
  });
  if (!fight) return;
  const b = fight.boss,
    p = app.s.p;
  el(box, "p", "Faz " + fight.phase + " · Doktor " + Math.ceil(b.hp) + " / " + b.max + " HP · Enfeksiyon " + Math.ceil(p.infection) + " / 100");
  field(box, "Boss HP", Math.ceil(b.hp), (v) => {
    if (Number.isFinite(v)) b.hp = fight.seen = Math.max(0, Math.min(v, b.max));
  });
  field(box, "Enfeksiyon", Math.ceil(p.infection), (v) => {
    if (Number.isFinite(v)) p.infection = Math.max(0, Math.min(v, 100));
  });
  for (const [key, label] of [["ai", "Boss AI"], ["debug", "Hitbox ve anchor"]])
    el(box, "button", label + " " + (fight[key] ? "açık" : "kapalı"), () => {
      fight[key] = !fight[key];
      doctorPanel(app);
    });
  const redraw = () => doctorPanel(app);
  for (const n of [1, 2])
    el(box, "button", "Faz " + n, () => {
      fight.setPhase(n);
      redraw();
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
          ["lunge", "Atılma"],
          ["double", "Çift savurma"],
          ["burst", "Zehir patlaması"],
          ["cough", "Öksürük nöbeti"],
        ]
      : [
          ["swipe", "Asa savurma"],
          ["slam", "Asa darbesi"],
          ["projectile", "Zehir mermisi"],
          ["cloud", "Sis ve kaybolma"],
          ["vial", "Şişe at"],
          ["swarm", "Sinek sürüsü"],
          ["absorb", "Zehir çekme"],
        ];
  for (const [kind, label] of list)
    el(box, "button", label, () => {
      if (fight.request(kind)) app.close();
      else
        status.textContent = !fight.ready
          ? "Model henüz yüklenmedi; biraz bekleyip tekrar dene."
          : fight.act || !b.hp
            ? "Önceki saldırı bitmedi ya da doktor yenildi."
            : "Zehir çekme için enfeksiyon gerekir.";
    });
  for (const [object, key, label] of [
    [fight.cfg, "cooldown", "Bekleme (sn)"],
    [fight.cfg.swipe, "damage", "Savurma hasarı"],
    [fight.cfg.slam, "damage", "Darbe hasarı"],
  ])
    field(box, label, object[key], (v) => {
      if (Number.isFinite(v) && v > 0) object[key] = v;
    });
}
