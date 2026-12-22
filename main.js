import { Clock } from "./engine/core.js";
import { Input } from "./engine/input.js";
import { world, step } from "./engine/world.js";
import { entity, loadMedia } from "./engine/animation.js";
import { validate } from "./engine/validate.js";
import { Mixer } from "./engine/audio.js";
import { initStory, processEvents, cinema } from "./engine/story.js";
import { initRpg, elapse } from "./engine/rpg.js";
import { draw } from "./game/draw.js";
import { menus } from "./game/menus.js";
async function boot() {
  let canvas = document.querySelector("canvas"),
    input = new Input(),
    clock = new Clock();
  let list = await (await fetch("/manifest.json")).json();
  let mixer = new Mixer(list);
  let app = {
    clock,
    input,
    mixer,
    mode: "box",
    fps: 60,
    dialog: document.querySelector("dialog"),
    c: canvas.getContext("2d"),
    media: await loadMedia(list),
  };
  app.reset = (data) => {
    let s = world(validate(data));
    initStory(s);
    initRpg(s);
    app.s = s;
    mixer.stop();
  };
  app.reset(await (await fetch("/game/project.json")).json());
  menus(app);
  input.attach(canvas);
  await import("./editor/panel.js").then((m) => m.install(app));
  let last = performance.now();
  function update(dt) {
    let { s } = app;
    if (s.movie) {
      if (!s.movie.time)
        mixer.play(s.data.movies[s.movie.id].audio, "dialogue");
      cinema(s, dt, input.tap("use"));
      if (!s.movie) mixer.stop("dialogue");
    } else if (!s.node) {
      if (input.tap("pause")) app.pause();
      else if (input.tap("menu")) app.inventory();
      else if (input.tap("map")) app.maps();
      else {
        elapse(s, dt);
        step(s, input, dt);
        processEvents(s, (e) => {
          if (e.kind === "discover") {
            mixer.stop();
            mixer.play(s.map.music, "music", true);
            mixer.play(s.map.ambient, "ambient", true);
          }
          if (e.kind === "sound") mixer.play(e.target);
          if (e.kind === "spawn")
            s.actors.push(entity(s.data, e.target, s.p.x, s.p.y));
          if (e.kind === "effect")
            s.effects.push({
              x: s.p.x,
              y: s.p.y - 30,
              color: e.color,
              life: 0.3,
            });
        });
      }
    }
    input.end();
    return !app.dialog.open;
  }
  let readGamepads = navigator.getGamepads?.bind(navigator);
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0) app.fps = 0.95 * app.fps + 0.05 / dt;
    let pad;
    if (readGamepads) {
      try {
        pad = Array.from(readGamepads()).find(Boolean);
      } catch {
        readGamepads = undefined;
        console.warn("Gamepad erişimi kapalı. Klavye ve fare kullanılabilir.");
      }
    }
    let modal = app.dialog.open || app.s.node;
    app.navigate(pad);
    if (!modal) input.poll(pad);
    else if (pad) {
      input.clear();
      input.blocked = new Set(
        pad.buttons.flatMap((b, i) => (b.pressed ? ["B" + i] : [])),
      );
    }
    clock.advance(dt, update, app.dialog.open || document.hidden);
    app.dialogue();
    draw(app);
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    input.clear();
  });
  requestAnimationFrame(frame);
}
boot().catch(
  (e) =>
    (document.querySelector("#guide").textContent =
      "Proje yüklenemedi · " + e.message),
);
