// F2 · 3D models: preview every clip, and drive the model that stands in the scene.
import { el, select, field } from "../engine/ui.js";
import { enter } from "../engine/world.js";
import { entity } from "../engine/animation.js";
import { play3d, advance3d, draw3d, anchor3d } from "../engine/rig3d.js";

export function rig3dPanel(app) {
  const data = app.s.data,
    ids = Object.keys(data.rig3d);
  const choice = (app.model3d ??= { id: ids[0], clip: "", speed: 1, face: 1, paused: false });
  if (!ids.includes(choice.id)) choice.id = ids[0];
  const rig = data.rig3d[choice.id],
    names = Object.keys(rig.clips);
  if (!names.includes(choice.clip)) choice.clip = rig.states.idle;
  const box = app.open("F2 · 3D modeller");
  const actor = { rig3d: choice.id, x: 0, y: 0, vx: 0, face: choice.face };
  const start = () => {
    for (const side of Object.keys(loose)) delete loose[side];
    actor.anim3d = null;
    play3d(data, actor, choice.clip);
    actor.anim3d.speed = choice.speed;
    // The preview stays on the chosen clip instead of moving on to "next".
    actor.anim3d.next = false;
    events.textContent = "";
  };
  select(box, ids, choice.id, (v) => {
    Object.assign(choice, { id: v, clip: "" });
    rig3dPanel(app);
  });
  const clips = select(box, names, choice.clip, (v) => {
    choice.clip = v;
    const previous = actor.anim3d;
    play3d(data, actor, v);
    Object.assign(actor.anim3d, { speed: choice.speed, next: false, hold: true });
    events.textContent = previous.name + " → " + v;
  });
  clips.setAttribute("aria-label", "Animasyon");
  el(box, "button", "Baştan oynat", () => start());
  el(box, "button", "Duraklat / sürdür", () => (choice.paused = !choice.paused));
  el(box, "button", "Yön değiştir", () => (actor.face = choice.face *= -1));
  field(box, "Hız", choice.speed, (v) => {
    if (v > 0 && v <= 4) actor.anim3d.speed = choice.speed = v;
  });
  el(box, "button", "Anchor göster " + !!app.anchors, () => {
    app.anchors = !app.anchors;
    rig3dPanel(app);
  });
  // Detachable parts (weapons): hide one, or send it off as its own model.
  const parts = Object.entries(rig.detach ?? {}),
    loose = {},
    hidden = new Set();
  const detach = (side, on = !loose[side]) => {
    const d = rig.detach[side],
      at = on && anchor3d(data, actor, d.anchor);
    if (!on) delete loose[side];
    else if (at) {
      loose[side] = { rig3d: d.rig, x: at[0], y: at[1], vx: 0, face: actor.face, time: 0 };
      play3d(data, loose[side], "spin");
    }
  };
  for (const [side] of parts) {
    const label = side === "right" ? "Sağ balta" : "Sol balta";
    el(box, "button", label + " gizle / göster", () => (hidden.has(side) ? hidden.delete(side) : hidden.add(side)));
    el(box, "button", label + " ayır / geri al", () => detach(side));
  }
  const canvas = el(box, "canvas");
  canvas.width = 720;
  canvas.height = 460;
  canvas.style.maxWidth = "100%";
  const events = el(box, "pre");
  const c = canvas.getContext("2d");

  el(box, "h3", "Test sahnesi");
  const inScene = () => app.s.actors.filter((a) => a.rig3d === choice.id);
  function ensure() {
    if (inScene().length) return inScene();
    const type = Object.keys(data.types).find((id) => data.types[id].rig3d === choice.id);
    if (!type) return [];
    const { p } = app.s;
    app.s.actors.push(entity(data, type, p.x + p.face * 120, p.y));
    return inScene();
  }
  el(box, "button", "3D test sahnesine git", () => {
    app.s.testing = true;
    const map = Object.keys(data.maps).find((id) =>
      data.maps[id].entities.some(([type]) => data.types[type].rig3d === choice.id),
    );
    if (map) enter(app.s, map);
    app.close();
  });
  el(box, "button", "Seçili klibi sahnede oynat", () => {
    app.s.testing = true;
    for (const a of ensure()) {
      play3d(data, a, choice.clip);
      Object.assign(a.anim3d, { speed: choice.speed });
      a.face = choice.face;
      a.speed = 0;
    }
    app.close();
  });
  el(box, "button", "Sahnede devriye aç / kapat", () => {
    app.s.testing = true;
    for (const a of ensure()) {
      a.speed = a.speed ? 0 : (rig.patrolSpeed ?? 35);
      if (a.anim3d) a.anim3d.hold = false;
    }
    app.close();
  });

  start();
  let last = performance.now();
  function frame(now) {
    if (!canvas.isConnected || !app.dialog.open) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const clip = rig.clips[actor.anim3d.name];
    if (!choice.paused)
      advance3d(data, actor, dt, (e) => {
        events.textContent = e.time.toFixed(2) + " s · " + e.id + (e.anchor ? " @ " + e.anchor : "");
        const side = e.id.startsWith("release_") && e.id.slice(8);
        if (rig.detach?.[side]) detach(side, true);
      });
    actor.hidden3d = parts.filter(([side]) => hidden.has(side) || loose[side]).map(([, d]) => d.node);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#14121f";
    c.fillRect(0, 0, canvas.width, canvas.height);
    const zoom = canvas.height / (rig.view.height * rig.pixelsPerMeter),
      ground = canvas.height * (1 - rig.view.below / rig.view.height);
    c.strokeStyle = "#bb9780";
    c.beginPath();
    c.moveTo(0, ground);
    c.lineTo(canvas.width, ground);
    c.stroke();
    c.save();
    c.translate(canvas.width / 2, ground);
    c.scale(zoom, zoom);
    c.save();
    c.scale(actor.face, 1);
    const drawn = draw3d(c, actor, data);
    c.restore();
    for (const axe of Object.values(loose)) {
      if (!choice.paused) {
        axe.time += dt;
        advance3d(data, axe, dt);
      }
      c.save();
      c.translate(axe.x, axe.y + Math.sin(axe.time * 3) * 4);
      c.scale(axe.face, 1);
      draw3d(c, axe, data);
      c.restore();
    }
    if (drawn && app.anchors)
      for (const name of Object.keys(rig.anchors)) {
        const at = anchor3d(data, actor, name);
        if (!at) continue;
        c.fillStyle = "#ff5a5a";
        c.fillRect(at[0] - 1, at[1] - 1, 2, 2);
        c.fillStyle = "#fff1d8";
        c.font = "4px system-ui";
        c.fillText(name, at[0] + 2, at[1] + 1);
      }
    c.restore();
    c.fillStyle = "#fff1d8";
    c.font = "14px system-ui";
    const time = clip.loop ? actor.anim3d.time % clip.duration : actor.anim3d.time;
    c.fillText(drawn ? actor.anim3d.name + " · " + time.toFixed(2) + " / " + clip.duration + " s" : "Model yükleniyor / yüklenemedi", 10, 20);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
