import { test, fill, value } from "./condition.js";
import { effect, intercept, start } from "./script.js";
export function initStory(s) {
  Object.assign(s, {
    flags: {},
    quests: {},
    choices: {},
    vars: {},
    node: null,
    movie: null,
    title: null,
    ending: null,
    music: null,
    story: null,
    name: s.data?.game?.names[0] ?? "Sema",
  });
}
export function choices(s) {
  return (s.data.nodes[s.node].choices || []).filter((c) => test(s, c.requires));
}
// Opens a node, walking past nodes whose condition fails.
export function show(s, id) {
  while (id && !test(s, s.data.nodes[id].if))
    id = s.data.nodes[id].else ?? s.data.nodes[id].next;
  s.node = id || null;
  if (id) for (let c of s.data.nodes[id].do || []) effect(s, c);
}
export function choose(s, c) {
  if (!s.node || !choices(s).includes(c)) return;
  s.choices[s.node] = s.data.nodes[s.node].choices.indexOf(c);
  if (c.flag) s.flags[c.flag] = true;
  if (c.accept) effect(s, { do: "quest", id: c.accept });
  for (let cmd of c.do || []) effect(s, cmd);
  show(s, c.next);
  if (c.goto) start(s, c.goto);
  if (c.movie) s.movie = { id: c.movie, time: 0 };
}
// Continues a line that offers no choice.
export function proceed(s) {
  if (s.node && !choices(s).length) show(s, s.data.nodes[s.node].next);
}
export const shots = (s, id) => s.data.movies[id].frames ?? [s.data.movies[id]];
export function cinema(s, dt, skip = false, next = false) {
  let m = s.movie,
    list = shots(s, m.id);
  m.shot ??= 0;
  m.time += dt;
  if (next || m.time >= list[m.shot].seconds) {
    m.shot++;
    m.time = 0;
  }
  if (skip || m.shot >= list.length) {
    let flag = s.data.movies[m.id].flag;
    if (flag) s.flags[flag] = true;
    s.movie = null;
  }
}
export function progress(s, e) {
  for (let [id, q] of Object.entries(s.quests)) {
    if (q.paid) continue;
    let quest = s.data.quests[id],
      a = quest.stages[q.stage];
    if (a.kind !== e.kind || a.target !== e.target || !test(s, a.requires)) continue;
    if (++q.count >= a.amount) {
      q.count = 0;
      if (++q.stage === quest.stages.length) {
        s.p.souls += value(s, quest.reward) ?? 0;
        s.p.gold += value(s, quest.gold) ?? 0;
        q.paid = true;
        s.flags[id] = true;
      }
    }
  }
}
export function processEvents(s, emit = () => {}) {
  for (let e of s.events.splice(0)) {
    if (e.kind === "talk" && !intercept(s, e)) show(s, e.target);
    progress(s, e);
    emit(e);
  }
}
function wrap(c, text, x, y, width, line = 28) {
  let row = "";
  for (let word of text.split(" ")) {
    if (row && c.measureText(row + " " + word).width > width) {
      c.fillText(row, x, y);
      y += line;
      row = word;
    } else row += (row ? " " : "") + word;
  }
  c.fillText(row, x, y);
}
export function drawMovie(c, s, media) {
  let v = shots(s, s.movie.id)[s.movie.shot ?? 0],
    u = Math.min(1, s.movie.time / v.seconds),
    width = s.camera.width;
  c.save();
  c.fillStyle = "#070610";
  c.fillRect(0, 0, width, 540);
  c.globalAlpha = Math.max(0.15, Math.min(1, u * 6, (1 - u) * 6));
  let im = media[v.image];
  c.translate(width / 2 + (v.pan ?? 0) * (u - 0.5), 230);
  c.scale(1 + u * (v.zoom ?? 0), 1 + u * (v.zoom ?? 0));
  if (im) {
    let k = Math.min((width * 0.9) / im.width, 360 / im.height);
    c.drawImage(im, (-im.width * k) / 2, (-im.height * k) / 2, im.width * k, im.height * k);
  } else {
    c.fillStyle = "#2b1c2b";
    c.fillRect(-150, -100, 300, 200);
    c.fillStyle = "#b58a9a";
    c.textAlign = "center";
    c.font = "12px monospace";
    c.fillText(v.image, 0, -76);
    c.font = "17px Georgia";
    if (v.note) wrap(c, v.note, 0, -10, 270, 23);
  }
  c.restore();
  c.save();
  c.textAlign = "center";
  c.fillStyle = "#fff1db";
  c.font = "22px Georgia";
  if (v.textTr) wrap(c, fill(s, v.textTr), width / 2, 428, width - 24);
  c.font = "14px sans-serif";
  c.fillText("E  ·  İleri      Esc  ·  Atla", width / 2, 510);
  c.restore();
}
