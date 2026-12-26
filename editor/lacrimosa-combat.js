import { el, field } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { attacks } from "../game/bosses/lacrimosa-avatar.js";

export function combatPanel(app) {
  const box = app.open("Lacrimosa · Savaş testi"),
    fight = app.s.map.encounter?.controller === "lacrimosa" ? app.s.encounter : null;
  const startAI = el(el(box, "label", "Başlangıçta boss AI açık "), "input");
  startAI.type = "checkbox";
  startAI.checked = fight?.ai ?? true;
  el(
    box,
    "button",
    fight ? "Karşılaşmayı sıfırla" : "Karşılaşmayı başlat",
    () => {
      if (app.s.story) app.reset(app.data);
      startEncounter(app.s, "lacrimosa.test").ai = startAI.checked;
      app.close();
    },
  );
  if (!fight) return;
  const b = fight.boss;
  el(
    box,
    "p",
    "Faz " + b.phase + " · " + Math.ceil(b.hp) + " / " + b.max + " HP",
  );
  field(box, "Boss HP", b.hp, (v) => {
    if (Number.isFinite(v)) b.hp = Math.max(0, Math.min(v, b.max));
  });
  for (const phase of [1, 2, 3])
    el(box, "button", "Faz " + phase, () => {
      if (phase === 1) b.hp = b.max;
      else b.hp = Math.ceil(b.max * (phase === 3 ? fight.cfg.phase3Ratio : fight.cfg.phaseRatio));
      fight.phase(phase);
      combatPanel(app);
    });
  el(box, "button", "Boss AI " + (fight.ai ? "açık" : "kapalı"), () => {
    fight.ai = !fight.ai;
    combatPanel(app);
  });
  el(
    box,
    "button",
    "Hitbox ve anchor " + (fight.debug ? "açık" : "kapalı"),
    () => {
      fight.debug = !fight.debug;
      combatPanel(app);
    },
  );
  const status = el(box, "p");
  if (b.phase === 3) {
    for (const [index, label] of ["Alt el darbesi", "Çift savurma", "Dört el koşusu", "Gövde saldırısı"].entries())
      el(box, "button", label, () => {
        if (fight.avatarAttack(attacks[index])) app.close();
        else status.textContent = "Avatarın doğuşu veya önceki hareketi henüz bitmedi.";
      });
    return;
  }
  for (const [label, kind] of [
    ["Saldırı eli", "attack"],
    ["Koruyucu kafes", "shield"],
    ["Yakalama kolu", "arm"],
    ["İkinci kol saldırısı", "rage"],
  ])
    el(box, "button", label, () => {
      if (fight.request(kind)) app.close();
      else
        status.textContent =
          "Çağrı için açık saldırının bitmesini, uygun fazı ve yeterli el sınırını kontrol et.";
    });
  for (const [key, label] of [
    ["cooldown", "Bekleme (sn)"],
    ["damage", "El hasarı"],
    ["crushDamage", "Sıkma hasarı"],
  ])
    field(box, label, fight.cfg[key], (v) => {
      if (Number.isFinite(v) && v > 0) fight.cfg[key] = v;
    });
}
