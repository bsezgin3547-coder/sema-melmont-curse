export function initStory(s) {
  Object.assign(s, { flags: {}, quests: {}, node: null, movie: null });
}
export function choices(s) {
  return s.data.nodes[s.node].choices.filter(
    (c) => !c.requires || s.flags[c.requires],
  );
}
export function choose(s, c) {
  if (!s.node || !choices(s).includes(c)) return;
  if (c.flag) s.flags[c.flag] = true;
  if (c.accept) s.quests[c.accept] ??= { stage: 0, count: 0, paid: false };
  s.node = c.next || null;
  if (c.movie) s.movie = { id: c.movie, time: 0 };
}
export function cinema(s, dt, skip = false) {
  let m = s.movie,
    v = s.data.movies[m.id];
  m.time += dt;
  if (skip || m.time >= v.seconds) {
    s.flags[v.flag] = true;
    s.movie = null;
  }
}
export function processEvents(s, emit = () => {}) {
  for (let e of s.events.splice(0)) {
    if (e.kind === "talk") s.node = e.target;
    for (let [id, q] of Object.entries(s.quests)) {
      if (q.paid) continue;
      let quest = s.data.quests[id],
        a = quest.stages[q.stage];
      if (
        a.kind !== e.kind ||
        a.target !== e.target ||
        (a.requires && !s.flags[a.requires])
      )
        continue;
      if (++q.count >= a.amount) {
        q.count = 0;
        if (++q.stage === quest.stages.length) {
          s.p.souls += quest.reward;
          q.paid = true;
          s.flags[id] = true;
        }
      }
    }
    emit(e);
  }
}
export function drawMovie(c, s, media) {
  let v = s.data.movies[s.movie.id],
    u = s.movie.time / v.seconds;
  c.save();
  c.fillStyle = "#070610";
  c.fillRect(0, 0, s.camera.width, 540);
  c.globalAlpha = Math.min(1, u * 6, (1 - u) * 6);
  let im = media[v.image];
  c.translate(s.camera.width / 2 + v.pan * (u - 0.5), 230);
  c.scale(1 + u * v.zoom, 1 + u * v.zoom);
  if (im) c.drawImage(im, -120, -90, 240, 180);
  else {
    c.fillStyle = "#723443";
    c.fillRect(-48, -85, 96, 170);
  }
  c.restore();
  c.fillStyle = "#fff1db";
  c.textAlign = "center";
  c.font = "22px Georgia";
  c.fillText(v.textTr, s.camera.width / 2, 428, s.camera.width - 12);
  c.font = "14px sans-serif";
  c.fillText("E  ·  Atla", s.camera.width / 2, 473);
}
