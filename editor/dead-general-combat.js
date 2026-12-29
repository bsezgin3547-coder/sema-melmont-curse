import { el, field } from "../engine/ui.js";
import { startEncounter } from "../engine/encounters.js";
import { DeadGeneral } from "../game/dead-general-combat.js";

const patterns = { horizontal: "yatay", vertical: "dikey", diagonal: "çapraz" },
  sides = { left: "Sol balta", right: "Sağ balta" };

export function deadGeneralPanel(app) {
  const box = app.open("Ölü General · Savaş testi"),
    fight = app.s.encounter instanceof DeadGeneral ? app.s.encounter : null;
  const ai = el(el(box, "label", "Başlangıçta boss AI açık "), "input");
  ai.type = "checkbox";
  ai.checked = fight?.ai ?? true;
  el(box, "button", "Savaşı başlat / sıfırla", () => {
    if (app.s.story) app.reset(app.data);
    startEncounter(app.s, "dead_general.test").ai = ai.checked;
    app.close();
  });
  if (!fight) return;
  const b = fight.boss;
  el(box, "p", fight.status + " · " + Math.ceil(b.hp) + " / " + b.max + " HP" + (fight.loading ? " · yükleniyor" : ""));
  if (fight.phase < 3)
    field(box, "Boss HP", Math.ceil(b.hp), (v) => {
      if (Number.isFinite(v)) b.hp = fight.seen = Math.max(b.minHP + 1, Math.min(v, b.max));
    });
  for (const [key, label] of [["ai", "Boss ve balta AI"], ["debug", "Hitbox, anchor ve durum"]])
    el(box, "button", label + " " + (fight[key] ? "açık" : "kapalı"), () => {
      fight[key] = !fight[key];
      deadGeneralPanel(app);
    });
  for (const n of [1, 2, 3])
    el(box, "button", "Faz " + n, () => {
      fight.setPhase(n);
      deadGeneralPanel(app);
    });
  if (!fight.won && fight.phase === 1)
    el(box, "button", "Faz II geçişini oynat", () => {
      fight.transition();
      app.close();
    });
  if (!fight.won && fight.phase === 2)
    el(box, "button", "0 HP geçişini oynat", () => {
      fight.enrage();
      app.close();
    });
  if (fight.phase === 3 && fight.rage > 0)
    field(box, "Rage sayacı (sn)", Number(fight.rage.toFixed(1)), (v) => {
      if (Number.isFinite(v) && v > 0) fight.rage = v;
    });
  const status = el(box, "p");
  el(box, "h3", "Saldırılar (bu fazda kullanılabilenler)");
  for (const [id, m] of Object.entries(fight.cfg.moves))
    if (fight.allowed(id))
      el(box, "button", m.label, () => {
        if (["move", "entry", "turn", "flinch", "stagger"].includes(fight.act?.kind)) fight.finish();
        if (fight.request(id)) app.close();
        else status.textContent = fight.loading ? "Model yükleniyor." : "Şu anda başlatılamaz (geçiş ya da yenilgi).";
      });
  if (fight.axes.list.length) {
    el(box, "h3", "Bağımsız baltalar");
    for (const a of fight.axes.list)
      for (const [pattern, label] of Object.entries(patterns))
        el(box, "button", sides[a.side] + " · " + label, () => {
          if (fight.axes.strike(a.side, pattern)) app.close();
          else status.textContent = "Balta henüz hazır değil.";
        });
  }
  el(box, "h3", "Denge");
  for (const [object, key, label] of [
    [fight.cfg, "hitGap", "Darbeler arası dokunulmazlık (sn)"],
    [fight.cfg, "fury", "Rage hız çarpanı"],
    [fight.cfg, "rageSeconds", "Rage süresi (sn, sonraki geçişte)"],
    [fight.cfg, "poise", "Sersemletme eşiği (hasar)"],
    [fight.cfg.rest, fight.phase - 1, "Bu fazda saldırı arası bekleme (sn)"],
    [fight.axes.tune, "damage", "Balta hasarı"],
    [fight.axes.tune, "gap", "İki balta uyarısı arası (sn)"],
  ])
    field(box, label, object[key], (v) => {
      if (Number.isFinite(v) && v >= 0) object[key] = v;
    });
}
