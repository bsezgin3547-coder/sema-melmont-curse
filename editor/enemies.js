import { rigGallery } from "./lacrimosa.js";
// F2 section for rigged actors: equipment, clip preview, severing.
import { el, select } from "../engine/ui.js";
import { entity, play } from "../engine/animation.js";
import { equip, sever } from "../engine/actor.js";

export function enemySection(box, app, redraw) {
  const { s } = app,
    types = Object.keys(s.data.types).filter((id) => s.data.types[id].brain);
  if (!types.length) return;
  el(box, "h3", "Rig düşmanları");
  if (Object.values(s.data.rigs).some(rig => rig.previewRig))
    el(box, "button", "Lacrimosa rig önizlemesi", () => rigGallery(app));
  const choice = (app.enemy ??= { type: types[0], parts: {}, clip: "" });
  if (!types.includes(choice.type)) choice.type = types[0];
  select(box, types, choice.type, (v) => {
    Object.assign(choice, { type: v, parts: {}, clip: "" });
    redraw();
  });
  const t = s.data.types[choice.type];
  for (let [slot, list] of Object.entries(t.brain.equipment || {})) {
    el(box, "span", " " + slot + " ");
    const names = ["rastgele", ...list.map((v) => v ?? "yok")];
    select(box, names, choice.parts[slot] ?? "rastgele", (v) => (choice.parts[slot] = v));
  }
  function spawn() {
    s.testing = true;
    const e = entity(s.data, choice.type, s.p.x + s.p.face * 110, s.p.y);
    e.face = -s.p.face;
    for (let [slot, v] of Object.entries(choice.parts))
      if (v !== "rastgele") equip(e, slot, v === "yok" ? null : v);
    s.actors.push(e);
    return e;
  }
  el(box, "button", "Düşman spawn", () => {
    spawn();
    app.close();
  });
  const clips = Object.keys(s.data.clips).filter((id) => s.data.clips[id].rig === t.rig);
  choice.clip ||= clips[0];
  el(box, "span", " animasyon ");
  select(box, clips, choice.clip, (v) => (choice.clip = v));
  el(box, "button", "Animasyon önizle", () => {
    s.actors = s.actors.filter((a) => !a.preview);
    const e = spawn();
    e.preview = true;
    play(e, s.data.clips[choice.clip]);
    app.close();
  });
  el(box, "button", "Önizlemeleri kaldır", () => {
    s.actors = s.actors.filter((a) => !a.preview);
    app.close();
  });
  const parts = Object.keys(s.data.rigs[t.rig].severable || {});
  if (parts.length) {
    el(box, "span", " uzuv ");
    choice.part ??= parts[0];
    select(box, parts, parts.includes(choice.part) ? choice.part : parts[0], (v) => (choice.part = v));
    el(box, "button", "En yakından kopar", () => {
      const target = s.actors
        .filter((a) => a.rig === t.rig && a.hp && !a.preview)
        .sort((a, b) => Math.abs(a.x - s.p.x) - Math.abs(b.x - s.p.x))[0];
      if (target) {
        s.testing = true;
        sever(s, target, parts.includes(choice.part) ? choice.part : parts[0]);
      }
      app.close();
    });
  }
}
