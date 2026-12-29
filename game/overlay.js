// Boss bar, passing notices, the interaction prompt and buff/debuff marks.
import { has } from "../engine/features.js";
import { drawBar, ease, slice3 } from "./bar.js";
import { keyName } from "./keys.js";
import { text, icon, clock } from "./hud.js";

export const statNames = { bonus: "Kılıç", reach: "Kırbaç", aura: "Dua", wind: "Rüzgâr" };
export const isBoss = (t) =>
  t.role === "enemy" && (t.type === "boss" || t.type?.startsWith("boss.") || !!t.phases);

// The bar appears once a boss notices the player and stays while that boss lives.
export function bossIn(s, engaged) {
  return s.actors.find((t) => {
    // "barStays" keeps an empty bar up while a boss is still fighting at zero.
    if (!isBoss(t) || (!t.hp && !t.barStays)) return false;
    if (Math.abs(t.x - s.p.x) < (t.sight || 500)) engaged.add(t);
    return engaged.has(t);
  });
}

// Compares quest progress with the last look and words what changed.
export function questNews(s, seen) {
  const news = [];
  for (const [id, q] of Object.entries(s.quests)) {
    const quest = s.data.quests[id],
      mark = q.paid ? "paid" : q.stage,
      old = seen.get(id);
    if (old === mark) continue;
    seen.set(id, mark);
    if (q.paid) news.push("Görev tamamlandı · " + quest.name);
    else news.push((old === undefined ? "Yeni görev · " : quest.name + " · ") + (old === undefined ? quest.name : quest.stages[q.stage].label));
  }
  return news;
}

export function effects(wheel) {
  const sum = (list) => {
    const total = {};
    for (const a of list) total[a.stat] = (total[a.stat] || 0) + a.value;
    return Object.entries(total);
  };
  return [
    ...sum(wheel.positive).map(([stat, value]) => ({ stat, value, good: true })),
    ...sum(wheel.negative).map(([stat, value]) => ({ stat, value, good: false, paused: wheel.seconds > 0 })),
  ];
}

const states = new WeakMap(),
  SECONDS = 3.5;
function stateOf(s) {
  let a = states.get(s);
  if (!a) {
    // Progress present on the first look (a loaded save) is not news.
    a = { engaged: new WeakSet(), bars: new WeakMap(), seen: new Map(), queue: [], age: 0 };
    questNews(s, a.seen);
    states.set(s, a);
  }
  return a;
}

export function keycap(c, media, label, x, y, height = 30) {
  c.font = height * 0.5 + "px Georgia";
  const width = Math.max(height, c.measureText(label).width + height * 0.7),
    im = media["ui-slot"];
  if (im) slice3(c, im, x - width / 2, y - height / 2, width, height, 48);
  else {
    c.fillStyle = "#1c1620";
    c.fillRect(x - width / 2, y - height / 2, width, height);
  }
  text(c, label, x, y + height * 0.18, height * 0.5, "center");
  return width;
}

function prompt(app, label, width, y) {
  const { c, media, input } = app,
    key = keyName(input.bindings[input.profile].use);
  c.font = "16px Georgia";
  const words = Math.min(c.measureText(label).width, width - 90),
    cap = Math.max(30, c.measureText(key).width + 21),
    x = (width - cap - 10 - words) / 2;
  keycap(c, media, key, x + cap / 2, y);
  c.font = "16px Georgia";
  c.textAlign = "left";
  c.fillStyle = "#ffdab0";
  c.fillText(label, x + cap + 10, y + 5, words);
}

export function overlay(app, dt, label, hint) {
  const { s, c, media } = app,
    { camera, p } = s,
    scale = Math.min(1, camera.width / 650),
    width = camera.width / scale,
    bottom = 540 / scale,
    wide = width >= 1150,
    state = stateOf(s);
  c.save();
  c.scale(scale, scale);

  (has(s.data, "wheel") ? effects(s.rpg.wheel) : []).forEach((a, i) => {
    const x = 122 + i * 74;
    c.globalAlpha = a.paused ? 0.4 : 1;
    icon(c, media, a.good ? "ui-up" : "ui-down", x, 123, 13, a.good ? "#4f9a6a" : "#b54a42");
    text(c, statNames[a.stat] + " " + (a.value > 0 ? "+" : "") + a.value, x + 11, 127, 11, "left", a.good ? "#bfe8c8" : "#f2b4ad");
    c.globalAlpha = 1;
  });
  if (s.rpg.wheel.seconds > 0) text(c, "Arınma " + clock(s.rpg.wheel.seconds), 115, 143, 11, "left", "#bfe8ff");

  const boss = bossIn(s, state.engaged);
  if (boss) {
    let bar = state.bars.get(boss);
    if (!bar) state.bars.set(boss, (bar = {}));
    // Fixed at the very top of the screen, clear of the player bars below it.
    const height = 26,
      k = height / 86,
      cap = (media["ui-boss-cap-left"]?.width ?? 86) * k,
      total = Math.min(440, width - 300),
      length = total - 2 * cap + 12 * k;
    drawBar(c, media, "boss", (width - total) / 2, 6, length, height, ease(bar, boss.hp / boss.max, dt), "#c92f2f");
    text(c, boss.name || "Boss", width / 2, 24, 14, "center", "#ffe2bd"); // inside the bar
  }

  state.queue.push(...questNews(s, state.seen));
  if (state.queue.length) {
    state.age += dt;
    const y = wide ? (boss ? 44 : 36) : 164,
      w = Math.min(420, width - 40),
      im = media["ui-nameplate"];
    c.globalAlpha = Math.max(0, Math.min(1, state.age * 5, (SECONDS - state.age) * 3));
    if (im) slice3(c, im, (width - w) / 2, y, w, 40, 45);
    else {
      c.fillStyle = "#171420e0";
      c.fillRect((width - w) / 2, y, w, 40);
    }
    c.font = "15px Georgia";
    c.textAlign = "center";
    c.fillStyle = "#ffe9c4";
    c.fillText(state.queue[0], width / 2, y + 25, w - 50);
    c.globalAlpha = 1;
    if (state.age >= SECONDS) {
      state.queue.shift();
      state.age = 0;
    }
  }

  // Narrow screens lift the prompt clear of the quick slots.
  const y = bottom - (width < 800 ? 100 : 46);
  if (label) prompt(app, label, width, y);
  else if (hint) text(c, hint, width / 2, y, 15, "center", "#ffdab0");
  c.restore();
}
