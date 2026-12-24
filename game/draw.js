import { terrain } from "../engine/render.js";
import { skyline } from "./skyline.js";
import { visual } from "../engine/animation.js";
import { rect } from "../engine/core.js";
import { nearby } from "../engine/world.js";
import { drawMovie } from "../engine/story.js";
import { current } from "../engine/script.js";
import { fill, test } from "../engine/condition.js";
export function draw(app) {
  let { s, c, media } = app,
    { camera, p, map } = s;
  c.save();
  if (s.movie) {
    drawMovie(c, s, media);
    c.restore();
    return;
  }
  if (s.ending) {
    c.fillStyle = "#050409";
    c.fillRect(0, 0, camera.width, 540);
    c.textAlign = "center";
    c.fillStyle = "#f3ddc0";
    c.font = "26px Georgia";
    c.fillText(s.ending.title, camera.width / 2, 235, camera.width - 24);
    c.font = "19px Georgia";
    c.fillText("Sema Melmont's Curse — SON", camera.width / 2, 285);
    c.font = "14px sans-serif";
    c.fillText("E  ·  Ana menü", camera.width / 2, 470);
    c.restore();
    return;
  }
  skyline(c, s);
  c.textAlign = "center";
  c.font = "15px system-ui";
  c.save();
  camera.apply(c);
  for (let layer of map.layers || []) {
    let im = media[layer.image];
    if (im) c.drawImage(im, camera.x * (1 - layer.parallax), 0, map.width, 540);
  }
  terrain(c, map);
  for (let a of map.props || []) {
    if (!test(s, a.if)) continue;
    let im = media[a.image];
    if (im) c.drawImage(im, a.x - a.w / 2, a.y - a.h, a.w, a.h);
    else {
      c.fillStyle = a.color;
      c.fillRect(a.x - a.w / 2, a.y - a.h, a.w, a.h);
      c.fillStyle = "#fff1d8";
      c.fillText(a.image, a.x, a.y - a.h - 6);
    }
  }
  for (let a of map.doors) {
    c.fillStyle = "#161322";
    c.fillRect(a.x - 32, a.y - 85, 64, 85);
    c.beginPath();
    c.arc(a.x, a.y - 85, 32, Math.PI, 2 * Math.PI);
    c.fill();
    c.fillStyle = "#ebaf70";
    c.fillRect(a.x + 17, a.y - 44, 4, 4);
    c.fillText("◇ " + s.data.maps[a.target].name, a.x, a.y - 130);
  }
  for (let [x, y] of map.grapples) {
    c.strokeStyle = "#f9da94";
    c.beginPath();
    c.arc(x, y, 9, 0, 7);
    c.stroke();
    c.fillStyle = "#ffdd99";
    c.fillText("✦", x, y + 5);
  }
  for (let a of s.areas) {
    const r = a.radius ?? 46;
    c.fillStyle = a.color || "#b1f86a";
    c.fillRect(a.x - r, a.y - 5, 2 * r, 6);
  }
  for (let a of [...s.shots, ...s.effects]) {
    c.fillStyle = a.color;
    c.beginPath();
    c.arc(a.x, a.y, a.radius ?? (a.vx ? 7 : 18), 0, 7);
    c.fill();
  }
  for (let t of map.travel || map.ride ? [] : [...s.actors, p]) {
    if (
      t.x < camera.x - 100 * (t.size ?? 1) ||
      t.x > camera.x + camera.width / camera.zoom + 100 * (t.size ?? 1) ||
      (t.spirit && !t.bound && !t.reveal && !p.mask && !app.debug)
    )
      continue;
    c.save();
    c.translate(t.x - (t.moved || 0), t.y);
    c.scale(t.face * (t.size ?? 1), t.size ?? 1);
    if (t.immune) c.globalAlpha = 0.6;
    if (!visual(c, t, s.data, media, app.mode, app.runFps)) {
      c.fillStyle = "#171427";
      c.fillRect(-t.w / 2 - 2, -t.h - 2, t.w + 4, t.h + 2);
      c.fillStyle = t.bound ? "#90efff" : t.color;
      c.fillRect(-t.w / 2, -t.h, t.w, t.h);
      c.fillStyle = "#ffdfbb";
      c.fillRect(t.w / 2 - 13, -t.h + 9, 13, 6);
      if (t === p) {
        c.fillStyle = p.mask ? "#77e7ff" : "#631e39";
        c.fillRect(-t.w / 2 - 10, -t.h + 19, t.w + 10, 6);
        c.fillRect(-t.w / 2 - 10, -t.h + 19, 6, 20);
      }
    }
    c.restore();
    if (t.brain && (!t.hp || t.untargetable > 0)) continue;
    c.fillStyle = "#fff1d8";
    c.fillText(
      t === p ? (s.story ? s.name : p.name) : (t.name || t.type) + (t.phases ? " · " + t.phase : ""),
      t.x,
      t.y - t.h - 16,
    );
    if (t.role === "enemy") {
      c.fillStyle = "#f07679";
      c.fillRect(t.x - 22, t.y - t.h - 10, (44 * t.hp) / t.max, 4);
    }
    if (app.debug) {
      c.strokeStyle = "#65ffd8";
      c.strokeRect(...rect(t));
    }
  }
  if (p.hit) {
    let [x, y, w, h] = p.hit;
    c.fillStyle = "#ffd99752";
    c.fillRect(x, y, w, h);
    c.fillStyle = "#ffdf98";
    c.fillRect(x, y + h / 2, w, 4);
  }
  c.restore();
  c.fillStyle = "#100d20bf";
  const hudScale = Math.min(1, camera.width / 650);
  c.save();
  c.scale(hudScale, hudScale);
  c.fillRect(18, 18, 231, 73);
  c.fillStyle = "#fff0db";
  c.fillText(
    "CAN " + p.hp + "　·　RUH " + p.souls + (s.story ? "　·　ALTIN " + p.gold : ""),
    133,
    41,
  );
  for (let [j, n, col] of [
    [0, p.hp / p.max, "#ef676b"],
    [1, p.mana / 100, "#80d7dd"],
  ]) {
    c.fillStyle = "#423548";
    c.fillRect(34, 51 + j * 15, 199, 8);
    c.fillStyle = col;
    c.fillRect(34, 51 + j * 15, 199 * n, 8);
  }
  c.textAlign = "right";
  c.fillStyle = "#ffebc9";
  c.font = "24px Georgia";
  c.fillText(map.name, camera.width / hudScale - 20, 46);
  c.font = "15px system-ui";
  let y = 75;
  for (let [id, q] of Object.entries(s.quests)) {
    let a = s.data.quests[id];
    if (q.paid && s.story) continue;
    c.fillText(
      a.name + " · " + (q.paid ? "Tamamlandı" : a.stages[q.stage].label),
      camera.width / hudScale - 20,
      y,
    );
    y += 21;
  }
  const goal = current(s)?.label;
  if (goal) c.fillText("▸ " + fill(s, goal), camera.width / hudScale - 20, y);
  c.textAlign = "center";
  c.restore();
  c.textAlign = "center";
  let near = nearby(s);
  let label = map.travel
    ? "Yolculuğu atla"
    : near?.target
      ? s.data.maps[near.target].name
      : near?.name;
  c.fillStyle = "#ffdab0";
  c.fillText(
    label
      ? app.input.bindings[app.input.profile].use.replace("Key", "") +
          "   /   " +
          label
      : s.map.hint
        ? fill(s, s.map.hint)
        : p.mask
          ? "Maske açık · Dua ile ruhları bağla"
          : "",
    camera.width / 2,
    490,
    camera.width - 16,
  );
  if (s.title) {
    const t = s.title,
      mid = camera.width / 2;
    c.fillStyle = t.black ? "#050409" : "#0b0914aa";
    c.fillRect(0, 0, camera.width, 540);
    c.globalAlpha = Math.min(1, t.time * 2 + 0.2, Math.max(0.1, (t.seconds - t.time) * 2));
    c.fillStyle = "#f7e3c4";
    c.font = "38px Georgia";
    c.fillText(fill(s, t.text), mid, 255, camera.width - 24);
    c.font = "17px Georgia";
    c.fillText(fill(s, t.sub), mid, 300, camera.width - 24);
  }
  c.restore();
}
