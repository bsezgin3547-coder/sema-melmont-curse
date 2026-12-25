import { el, select } from "../engine/ui.js";
import { drawPivot, pivotPose, worldAnchor } from "../engine/pivot-rig.js";

const boss = "boss.lacrimosa",
  shield = "lacrimosa.shield_hand",
  arm = "lacrimosa.grab_arm";
const scenes = {
  "Koruyucu eller": [
    shield,
    ["emerge", "close", "protect_idle", "open", "retract"],
  ],
  "Yakalama ve sıkma": [arm, ["emerge", "grab", "hold", "crush", "release"]],
  "Avuçtan zincir kol": [arm, ["rage_cast"]],
  "Kolların kopması": [boss, ["phase3_arm_loss", "phase3_idle"]],
  "Avatar koşu ve saldırı": [
    "lacrimosa.avatar",
    ["crawl_start", "crawl_run", "body_slam"],
  ],
};

export function rigGallery(app) {
  const box = app.open("Lacrimosa rig önizlemesi"),
    { rigs, clips } = app.s.data;
  const ids = Object.keys(rigs).filter((id) => rigs[id].previewRig);
  let selected = ids[0],
    clipName,
    started;
  const options = el(box, "div");
  const choices = el(box, "div");
  const canvas = el(box, "canvas");
  canvas.width = 760;
  canvas.height = 400;
  const ctx = canvas.getContext("2d"),
    status = el(box, "output");
  function restart() {
    started = performance.now();
  }
  function change(id) {
    selected = id;
    choices.replaceChildren();
    if (rigs[id]) {
      const names = Object.values(clips)
        .filter((c) => c.rig === id)
        .map((c) => c.name);
      clipName = names.includes("idle") ? "idle" : names[0];
      select(choices, names, clipName, (name) => {
        clipName = name;
        restart();
      }).setAttribute("aria-label", "Rig animasyonu");
    }
    restart();
  }
  select(
    options,
    [...ids, ...Object.keys(scenes)],
    selected,
    change,
  ).setAttribute("aria-label", "Rig veya sahne");
  el(options, "button", "Baştan oynat", restart);
  change(selected);
  function frame(now) {
    if (!canvas.isConnected || !app.dialog.open) return;
    const scene = scenes[selected];
    const [id, names] = scene || [selected, [clipName]];
    const sequence = names.map((name) => clips[id + "." + name]);
    let time = Math.max(0, (now - started) / 1000);
    let clip = sequence[0];
    const chain = selected === "Avuçtan zincir kol";
    if (scene && !chain) {
      time %= sequence.reduce((sum, c) => sum + c.duration, 0);
      for (const c of sequence) {
        clip = c;
        if (time < c.duration) break;
        time -= c.duration;
      }
    }
    const rig = rigs[id];
    const [x, y, w, h] = chain ? [0, -950, 2500, 1850] : rig.view;
    const scale = Math.min(canvas.width / w, canvas.height / h);
    const base = new DOMMatrix()
      .translate(canvas.width / 2, canvas.height / 2)
      .scale(scale)
      .translate(-x - w / 2, -y - h / 2);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (id === shield && scene)
      drawPivot(
        ctx,
        rigs[boss],
        clips[boss + ".idle"],
        (now - started) / 1000,
        app.media,
        base,
      );
    const spawn = clip.events.find((e) => e.id === "rage_spawn");
    drawPivot(
      ctx,
      rig,
      clip,
      chain ? Math.min(1.1, time) : time,
      app.media,
      base,
      (part, pose) => {
        if (part !== "palm") return;
        if (selected === "Yakalama ve sıkma") {
          const grab = clips[arm + ".grab"], release = clips[arm + ".release"];
          const contact = grab.events.find(e => e.id === "grab_contact").time;
          const drop = release.events.find(e => e.id === "release_target").time;
          const waiting = clip.name === "emerge" || (clip === grab && time < contact);
          const released = clip === release && time >= drop;
          const targetPose = waiting ? pivotPose(rig, grab, contact) :
            released ? pivotPose(rig, release, drop) : pose;
          const point = worldAnchor(rig, targetPose, "grab_anchor", new DOMMatrix());
          if (released) point.y = Math.min(rig.groundY - 50, point.y + 900 * (time - drop) ** 2);
          ctx.save();
          ctx.setTransform(base);
          ctx.fillStyle = "#5284a6";
          ctx.fillRect(point.x - 18, point.y - 50, 36, 100);
          ctx.restore();
        }
        if (!chain || time < spawn.time) return;
        const tip = worldAnchor(
          rig,
          pose,
          "rage_spawn_anchor",
          new DOMMatrix(),
        );
        const [cx, cy] = rig.anchors.chain_root.point;
        const child = base
          .translate(tip.x, tip.y)
          .rotate(-24)
          .scale(0.85)
          .translate(-cx, -cy);
        const age = time - spawn.time,
          emerge = clips[arm + ".chain_emerge"];
        const cast = clips[arm + ".chain_cast"];
        const next =
          age < emerge.duration
            ? emerge
            : age < emerge.duration + cast.duration
              ? cast
              : clips[arm + ".chain_idle"];
        const offset =
          next === emerge
            ? 0
            : next === cast
              ? emerge.duration
              : emerge.duration + cast.duration;
        drawPivot(ctx, rig, next, age - offset, app.media, child);
      },
    );
    status.textContent = clip.name;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
