// Perk tree (left) and soul wheel (right). Every rule stays in engine/rpg.js.
import { el } from "../engine/ui.js";
import { spin, cost, learn } from "../engine/rpg.js";
import { has } from "../engine/features.js";
import { statNames } from "./overlay.js";

// Slot limits of the wheel, as engine/rpg.js and the save check define them.
export const POSITIVE = 5,
  NEGATIVE = 2;
const POOL = ["bonus", "reach", "aura"],
  ROLL = 1600;

// Places each perk under its requirement: x counts leaf columns, y is the depth.
export function layout(perks) {
  const places = {};
  let column = 0;
  const place = (id, depth) => {
    const children = Object.keys(perks).filter((k) => perks[k].requires === id);
    if (!children.length) places[id] = { x: column++, y: depth };
    else {
      children.forEach((k) => place(k, depth + 1));
      places[id] = { x: (places[children[0]].x + places[children.at(-1)].x) / 2, y: depth };
    }
  };
  Object.keys(perks)
    .filter((k) => !perks[k].requires)
    .forEach((k) => place(k, 0));
  return { places, columns: column, rows: 1 + Math.max(0, ...Object.values(places).map((a) => a.y)) };
}

export function perkState(s, id) {
  const perk = s.data.perks[id],
    owned = s.rpg.perks;
  if (owned.includes(id)) return "learned";
  if (perk.requires && !owned.includes(perk.requires)) return "locked";
  return s.p.souls < perk.price ? "short" : "open";
}

export function describe(data, id) {
  const a = data.perks[id];
  return (
    a.desc ??
    [
      (statNames[a.stat] || a.stat) + " +" + a.value,
      a.jump && "çifte zıplamayı açar",
      a.dash && "hava dash'i açar",
      a.requires && "önce: " + data.perks[a.requires].name,
    ]
      .filter(Boolean)
      .join(" · ")
  );
}

export function wheelSlots(wheel) {
  return Array.from({ length: POSITIVE + NEGATIVE }, (_, i) => {
    const good = i < POSITIVE,
      index = good ? i : i - POSITIVE,
      result = (good ? wheel.positive : wheel.negative)[index];
    return { good, index, result, paused: !good && wheel.seconds > 0 };
  });
}

const words = (r) => statNames[r.stat] + " " + (r.value > 0 ? "+" : "") + r.value;
function div(parent, name, content) {
  const box = el(parent, "div", content);
  box.className = name;
  return box;
}

function tree(box, app, redraw) {
  const { s } = app,
    { places, columns, rows } = layout(s.data.perks),
    step = 10.4,
    x = (a) => ((a.x + 0.5) / columns) * 100;
  el(box, "h3", "Perk ağacı");
  const field = div(box, "perk-tree");
  field.style.height = rows * step + "em";
  const detail = div(box, "perk-detail", "Bir perk seç.");
  for (const [id, a] of Object.entries(places)) {
    const perk = s.data.perks[id];
    if (perk.requires) {
      const from = places[perk.requires],
        on = s.rpg.perks.includes(perk.requires) ? " on" : "",
        // Links start under the labels of the parent and end at the child frame.
        top = from.y * step + 8,
        middle = a.y * step - 1.2;
      const line = (cls, style) => Object.assign(div(field, cls + on).style, style);
      line("link v", { left: x(from) + "%", top: top + "em", height: middle - top + "em" });
      if (from.x !== a.x)
        line("link h", { left: Math.min(x(from), x(a)) + "%", width: Math.abs(x(a) - x(from)) + "%", top: middle + "em" });
      line("link v", { left: x(a) + "%", top: middle + "em", height: a.y * step + 0.3 - middle + "em" });
    }
    const state = perkState(s, id),
      [branch, name] = perk.name.includes(" · ") ? perk.name.split(" · ") : ["", perk.name],
      node = div(field, "perk " + state);
    node.style.left = x(a) + "%";
    node.style.top = a.y * step + "em";
    const b = el(node, "button", "", () => {
      // The engine refuses anything locked, owned or too expensive.
      if (learn(s, id)) redraw("perk:" + id);
    });
    b.dataset.key = "perk:" + id;
    b.ariaLabel = (state === "learned" ? "✓ " : "") + perk.name + " · " + perk.price;
    b.setAttribute("aria-disabled", state !== "open");
    const icon = perk.icon && app.media[perk.icon];
    if (icon) el(b, "img").src = icon.src;
    else el(b, "span", name[0]);
    el(node, "small", branch);
    el(node, "span", name);
    el(node, "em", state === "learned" ? "Açıldı" : perk.price + " ruh");
    b.onfocus = b.onmouseenter = () =>
      (detail.textContent =
        perk.name + " — " + describe(s.data, id) + (state === "short" ? " · yeterli ruh yok" : ""));
  }
}

function paint(canvas, app, view) {
  const c = canvas.getContext("2d"),
    { media, s } = app,
    [cx, cy, R] = [232, 230, 220],
    k = 180 / 203,
    wide = Math.PI / (POSITIVE + NEGATIVE),
    now = performance.now();
  c.clearRect(0, 0, canvas.width, canvas.height);
  const roll = view.roll ? Math.min(1, (now - view.roll.start) / ROLL) : 1;
  wheelSlots(s.rpg.wheel).forEach((slot, i) => {
    const angle = 1.5 * Math.PI - (i + 0.5) * wide,
      { result } = slot,
      state = !result ? "locked" : view.hot === i ? "selected" : "open",
      art = media["ui-wedge-" + state];
    c.save();
    c.translate(cx, cy);
    c.rotate(angle - Math.PI);
    c.globalAlpha = slot.paused && result ? 0.55 : 1;
    if (art) c.drawImage(art, (-art.width * k) / 2, (-art.height * k) / 2, art.width * k, art.height * k);
    else {
      c.fillStyle = result ? "#7b6432" : "#44444a";
      c.beginPath();
      c.arc(0, 0, 180, Math.PI - wide / 2 + 0.02, Math.PI + wide / 2 - 0.02);
      c.arc(0, 0, 98, Math.PI + wide / 2 - 0.02, Math.PI - wide / 2 + 0.02, true);
      c.fill();
    }
    c.restore();
    if (!result) return;
    const x = cx + Math.cos(angle) * 140,
      y = cy + Math.sin(angle) * 140;
    // Locked slots never roll. The others stop one after another, top first.
    const stop = 0.55 + (0.45 * (i + 1)) / (POSITIVE + NEGATIVE),
      rolling = roll < stop && !(slot.good && result.lock);
    let shown = result,
      slide = 0;
    if (rolling) {
      const turn = (now - view.roll.start) / (55 + 90 * (roll / stop) ** 3),
        pick = Math.floor(turn) + i;
      shown = { stat: POOL[pick % 3], value: (slot.good ? 1 : -1) * (1 + (pick % s.cfg.roll)) };
      slide = ((turn % 1) - 0.5) * 16;
    }
    c.save();
    c.beginPath();
    c.arc(x, y, 34, 0, 2 * Math.PI);
    c.clip();
    c.globalAlpha = slot.paused ? 0.45 : rolling ? 0.75 : 1;
    const arrow = media[slot.good ? "ui-up" : "ui-down"];
    if (arrow) c.drawImage(arrow, x - 8, y - 23 + slide, 16, 11);
    c.textAlign = "center";
    c.font = "16px Georgia";
    c.lineWidth = 3;
    c.strokeStyle = "#120c10";
    c.fillStyle = slot.good ? "#d5f2cf" : "#ffc2ba";
    for (const [line, dy] of [
      [statNames[shown.stat], 5],
      [(shown.value > 0 ? "+" : "") + shown.value, 23],
    ]) {
      c.strokeText(line, x, y + dy + slide);
      c.fillText(line, x, y + dy + slide);
    }
    c.restore();
    const lock = slot.good && media[result.lock ? "ui-lock-closed" : "ui-lock-open"];
    if (lock) {
      c.globalAlpha = result.lock ? 1 : 0.45;
      const height = result.lock ? 24 : 18;
      c.drawImage(lock, cx + Math.cos(angle) * 108 - 8, cy + Math.sin(angle) * 108 - height / 2, (height * lock.width) / lock.height, height);
      c.globalAlpha = 1;
    }
    if (slot.paused) {
      c.font = "10px Georgia";
      c.fillStyle = "#bfe8ff";
      c.textAlign = "center";
      c.fillText("pasif", x, y + 30);
    }
  });
  const hub = media["ui-wheel-hub"],
    ring = media["ui-wheel-ring"];
  if (ring) {
    // The half ring turns during a roll; mirrored halves keep it whole while turning.
    const width = (ring.width * 2 * R) / ring.height;
    c.save();
    c.beginPath();
    c.rect(0, 0, cx, canvas.height);
    c.clip();
    c.translate(cx, cy);
    c.rotate(roll < 1 ? 4 * Math.PI * (1 - (1 - roll) ** 3) : 0);
    c.drawImage(ring, -width, -R, width, 2 * R);
    c.scale(-1, 1);
    c.drawImage(ring, -width, -R, width, 2 * R);
    c.restore();
  }
  if (hub) c.drawImage(hub, cx - 88, cy - 88, 176, 176);
}

function wheel(box, app, redraw, view) {
  const { s } = app,
    w = s.rpg.wheel;
  el(box, "h3", "Ruh çarkı · " + w.xp + " XP" + (w.seconds ? " · arınma " + Math.ceil(w.seconds) + " sn" : ""));
  const canvas = el(box, "canvas");
  canvas.width = 234;
  canvas.height = 460;
  canvas.setAttribute("aria-label", "Ruh çarkı");
  const controls = [],
    side = div(box, "wheel-side"),
    list = div(side, "wheel-slots");
  const toggle = (i) => {
    const slot = wheelSlots(w)[i];
    if (view.roll || !slot.good || !slot.result) return;
    slot.result.lock = !slot.result.lock;
    redraw("slot:" + i);
  };
  wheelSlots(w).forEach((slot, i) => {
    if (!slot.result) return;
    const label = () =>
      slot.good
        ? (slot.result.lock ? "🔒 " : "◇ ") + words(slot.result)
        : (slot.paused ? "⏸ " : "▼ ") + words(slot.result);
    const b = el(list, "button", view.roll && !slot.result.lock ? "…" : label(), () => toggle(i));
    b.className = slot.good ? "good" : "bad";
    b.dataset.key = "slot:" + i;
    b.title = slot.good ? "Sonucu kilitle veya bırak" : "Negatif sonuç kilitlenemez";
    if (!slot.good) b.setAttribute("aria-disabled", true);
    b.onfocus = b.onmouseenter = () => (view.hot = i);
    b.onblur = b.onmouseleave = () => (view.hot = -1);
    controls.push([b, label]);
  });
  const turn = el(side, "button", "Çevir · " + cost(s), () => {
    if (view.roll || !spin(s)) return;
    view.roll = { start: performance.now() };
    redraw("spin");
  });
  turn.className = "wheel-spin";
  turn.dataset.key = "spin";
  turn.setAttribute("aria-disabled", !!view.roll || s.p.souls < cost(s));
  el(side, "small", "Açık yuva " + w.positive.length + " / " + POSITIVE + " · her kilit bedeli artırır");

  const at = (e) => {
    const r = canvas.getBoundingClientRect(),
      dx = ((e.clientX - r.left) * canvas.width) / r.width - 232,
      dy = ((e.clientY - r.top) * canvas.height) / r.height - 230,
      angle = (Math.atan2(dy, dx) + 2 * Math.PI) % (2 * Math.PI),
      i = Math.floor((1.5 * Math.PI - angle) / (Math.PI / (POSITIVE + NEGATIVE))),
      d = Math.hypot(dx, dy);
    return d > 95 && d < 185 && i >= 0 && i < POSITIVE + NEGATIVE ? i : -1;
  };
  canvas.onmousemove = (e) => (view.hot = at(e));
  canvas.onmouseleave = () => (view.hot = -1);
  canvas.onclick = (e) => at(e) >= 0 && toggle(at(e));

  const frame = () => {
    // A rebuilt or closed screen ends this loop; the roll itself belongs to the view.
    if (!canvas.isConnected || !app.dialog.open) return;
    if (view.roll && performance.now() - view.roll.start >= ROLL) {
      view.roll = null;
      for (const [b, label] of controls) b.textContent = label();
      turn.setAttribute("aria-disabled", s.p.souls < cost(s));
    }
    paint(canvas, app, view);
    requestAnimationFrame(frame);
  };
  // The canvas joins the document after this call returns.
  requestAnimationFrame(frame);
}

const views = new WeakMap();
export function growth(box, app, redraw) {
  let view = views.get(app.s);
  if (!view) views.set(app.s, (view = { hot: -1, roll: null }));
  const grid = div(box, "growth");
  if (has(app.s.data, "perks")) tree(div(grid, "growth-tree"), app, redraw);
  if (has(app.s.data, "wheel")) wheel(div(grid, "growth-wheel"), app, redraw, view);
}
