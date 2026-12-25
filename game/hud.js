import { current } from "../engine/script.js";
import { fill } from "../engine/condition.js";
import { has } from "../engine/features.js";
import { slimBar, ease } from "./bar.js";

// Which inventory entries each quick slot counts. "oil" has no item yet and shows zero.
export const slots = [
  { icon: "ui-potion", items: ["potion"], color: "#c43c3c" },
  { icon: "ui-purify", items: ["water5", "water10", "water20"], color: "#9fd8ff", timed: true },
  { icon: "ui-oil", items: ["oil"], color: "#7a4b22" },
];
export const count = (inventory, items) => items.reduce((n, k) => n + (inventory[k] || 0), 0);
// A larger maximum gives a longer bar, up to the room left on screen.
export const barLength = (base, max, baseMax, limit = base * 2) =>
  Math.min(limit, base * (max / baseMax));
export const clock = (seconds) =>
  Math.floor(Math.ceil(seconds) / 60) + ":" + String(Math.ceil(seconds) % 60).padStart(2, "0");

// A playable type names its portraits and crops (x, y, side) in "hud".
const bars = new WeakMap();

export function icon(c, media, id, x, y, height, color = "#8a6b52") {
  const im = media[id];
  if (!im) {
    c.fillStyle = color;
    c.fillRect(x - height / 4, y - height / 2, height / 2, height);
    return;
  }
  const width = (im.width / im.height) * height;
  c.drawImage(im, x - width / 2, y - height / 2, width, height);
}

export function text(c, value, x, y, size = 15, align = "left", color = "#fff0db") {
  c.font = size + "px Georgia";
  c.textAlign = align;
  c.lineWidth = 3;
  c.strokeStyle = "#0b0810d0";
  c.strokeText(value, x, y);
  c.fillStyle = color;
  c.fillText(value, x, y);
}

function portrait(c, media, p, look = {}) {
  const im = media[p.mask ? look.mask ?? look.portrait : look.portrait],
    crop = (p.mask && look.maskCrop) || look.crop || (im && [0, 0, Math.min(im.width, im.height)]),
    [x, y, r] = [58, 62, 29];
  const disc = (radius, color) => {
    c.beginPath();
    c.arc(x, y, radius, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
  };
  c.save();
  disc(48, "#24161fc8"); // behind the openwork of the ring
  disc(r, "#24161f");
  c.clip();
  if (im) c.drawImage(im, ...crop, crop[2], x - r, y - r, 2 * r, 2 * r);
  else text(c, p.mask ? "◆" : (p.name ?? "?")[0], x, y + 9, 26, "center");
  c.restore();
  const ring = media["ui-portrait-ring"];
  if (ring) c.drawImage(ring, x - 50, y - 50, 100, (100 * ring.height) / ring.width);
}

export function hud(app, dt) {
  const { s, c, media } = app,
    { p, camera, map, rpg } = s,
    scale = Math.min(1, camera.width / 650),
    width = camera.width / scale,
    bottom = 540 / scale;
  let state = bars.get(s);
  if (!state) bars.set(s, (state = { hp: {}, mana: {} }));
  c.save();
  c.scale(scale, scale);

  const base = s.data.types[s.data.player].hp;
  const health = barLength(260, p.max, base);
  slimBar(c, media, "hp", 90, 33, health, 30, ease(state.hp, p.hp / p.max, dt), "#b1473f");
  text(c, Math.ceil(p.hp) + " / " + p.max, 90 + health / 2, 52, 12, "center");
  const manaMax = 100;
  if (has(s.data, "mana"))
    slimBar(c, media, "st", 94, 66, barLength(230, manaMax, 100), 21, ease(state.mana, p.mana / manaMax, dt), "#4f9a6a");
  portrait(c, media, p, s.data.types[s.data.player].hud);
  // No adrenaline mechanic exists yet, so the four gems stay empty until one sets p.adrenaline.
  for (let i = 0; i < 4; i++) {
    // A dark backing keeps the open frame readable over the scene.
    c.beginPath();
    for (const [dx, dy] of [[0, -11], [11, 0], [0, 11], [-11, 0]]) c.lineTo(130 + i * 26 + dx, 102 + dy);
    c.fillStyle = "#171016c0";
    c.fill();
    icon(c, media, i < (p.adrenaline || 0) ? "ui-adrenaline-full" : "ui-adrenaline-empty", 130 + i * 26, 102, 26);
  }

  // Currencies, map name and objectives, top right.
  let right = width - 18;
  const money = (id, value, color) => {
    text(c, String(value), right, 38, 19, "right");
    c.font = "19px Georgia";
    right -= c.measureText(String(value)).width + 17;
    icon(c, media, id, right, 31, 30, color);
    right -= 32;
  };
  if (has(s.data, "souls")) money("ui-soul", p.souls, "#7fd4ff");
  if (s.story && has(s.data, "gold")) money("ui-coin", p.gold, "#d9ad4e");
  text(c, map.name, width - 18, 72, 20, "right", "#ffebc9");
  let y = 94;
  for (const [id, q] of has(s.data, "quests") ? Object.entries(s.quests) : []) {
    const quest = s.data.quests[id];
    if (q.paid && s.story) continue;
    text(c, quest.name + " · " + (q.paid ? "Tamamlandı" : quest.stages[q.stage].label), width - 18, y, 13, "right");
    y += 19;
  }
  const goal = current(s)?.label;
  if (goal) text(c, "▸ " + fill(s, goal), width - 18, y, 13, "right");

  // Quick slots, bottom left. They only report stock; items are still used from the bag.
  (has(s.data, "potions") ? slots : []).forEach((slot, i) => {
    const x = 42 + i * 60,
      cy = bottom - 42,
      n = count(rpg.inventory, slot.items),
      active = slot.timed && rpg.wheel.seconds > 0;
    icon(c, media, active ? "ui-slot-selected" : "ui-slot", x, cy, active ? 58 : 54, "#1c1620");
    c.globalAlpha = n || active ? 1 : 0.35;
    icon(c, media, slot.icon, x, cy - 1, 38, slot.color);
    c.globalAlpha = 1;
    text(c, "×" + n, x + 23, cy + 22, 13, "right");
    if (active) text(c, clock(rpg.wheel.seconds), x, cy - 33, 12, "center", "#bfe8ff");
  });
  c.restore();
}
