import { Clock } from "./engine/core.js";
import { Input } from "./engine/input.js";
import { world, step } from "./engine/world.js";
import { entity, loadMedia } from "./engine/animation.js";
import { validate } from "./engine/validate.js";
import { Mixer } from "./engine/audio.js";
import { initStory, processEvents, cinema, shots } from "./engine/story.js";
import { runStory, start } from "./engine/script.js";
import { fill } from "./engine/condition.js";
import { initRpg, elapse } from "./engine/rpg.js";
import { draw } from "./game/draw.js";
import { menus } from "./game/menus.js";
import { soundtrack } from "./game/soundtrack.js";
import { loadingScreen } from "./game/loading.js";
import { menuVideo } from "./game/menuvideo.js";
import { openGame } from "./game/games.js";
import { reachableImages } from "./engine/game.js";
import { applyLook, gameAssets } from "./game/look.js";
import "./game/bosses/index.js";
async function boot() {
  let canvas = document.querySelector("canvas"),
    input = new Input(),
    clock = new Clock();
  let list = await (await fetch("/manifest.json")).json();
  // "?oyun=<id>" picks a game; changing games is a page load, so nothing carries over.
  const query = new URLSearchParams(location.search);
  // Developer build only; the production build removes this line.
  let manager;
  await import("./editor/manager.js").then((m) => (manager = m));
  const game = await openGame(list, query.get("oyun"), await manager?.stored());
  const assets = list;
  // The story games only load the art they can reach; the original keeps everything for F2.
  if (game.record.manifest.story.source === "txt") {
    const needed = new Set(
      reachableImages(game.result.data, list.filter((a) => a.type === "image").map((a) => a.id), game.lib.meta),
    );
    list = list.filter((a) => a.type !== "image" || needed.has(a.id));
  }
  const own = gameAssets(list, game.record);
  list = own.list;
  let mixer = new Mixer(list);
  let app = {
    clock,
    input,
    mixer,
    mode: "auto",
    fps: 60,
    dialog: document.querySelector("dialog"),
    c: canvas.getContext("2d"),
    media: await loadMedia(list),
    game,
    assets: [...assets.filter((a) => !own.ids.has(a.id)), ...list.filter((a) => own.ids.has(a.id))],
    shared: assets,
  };
  const manifest = game.record.manifest;
  app.reset = (data) => {
    let s = world(validate(data));
    initStory(s);
    initRpg(s);
    app.s = s;
    app.data = data;
    mixer.stop();
  };
  app.sources = { project: game.result.project, packs: game.result.packs };
  app.reset(game.result.data);
  document.title = game.result.data.game.title + " · Ghost Engine";
  applyLook(manifest, app.media, own.ids);
  app.music = await soundtrack(app, list, manifest.music);
  app.loading = await loadingScreen(app, list, {
    ...manifest.loading,
    pool: [...(manifest.loading?.pool ?? []), ...own.loading],
  });
  const video = menuVideo(app, list, manifest.menu?.video);
  await import("./editor/panel.js").then((m) => m.install(app));
  menus(app);
  manager?.install(app);
  input.attach(canvas);
  app.newGame = (name) => {
    app.reset(app.data);
    app.s.name = name;
    start(app.s, app.data.story.start);
    runStory(app.s); // enter the first map so its loading screen is the one shown
    app.loading.show(app.s.id);
  };
  let last = performance.now();
  const busy = (s) => s.node || s.movie || s.title || s.ending;
  function emitted(s, e) {
    if (e.kind === "discover") {
      mixer.stop("ambient");
      mixer.play(s.map.ambient, "ambient", true);
    }
    if (e.kind === "sound") mixer.play(e.target);
    if (e.kind === "spawn") s.actors.push(entity(s.data, e.target, s.p.x, s.p.y));
    if (e.kind === "effect")
      s.effects.push({ x: s.p.x, y: s.p.y - 30, color: e.color, life: 0.3 });
  }
  function update(dt) {
    let { s } = app;
    app.loading.watch(s);
    if (app.loading.active) return false;
    if (s.movie) {
      if (!s.movie.time) {
        const shot = shots(s, s.movie.id)[s.movie.shot ?? 0];
        mixer.stop("dialogue");
        mixer.play(fill(s, shot.audio), "dialogue");
      }
      cinema(s, dt, input.tap("pause"), input.tap("use"));
      if (!s.movie) mixer.stop("dialogue");
    } else if (s.title) {
      s.title.time += dt;
      if (input.tap("use") || s.title.time >= s.title.seconds) s.title = null;
    } else if (s.ending) {
      if (input.tap("use")) app.title();
    } else if (!s.node) {
      if (input.tap("pause")) app.pause();
      else if (input.tap("menu")) app.inventory();
      else if (input.tap("map")) app.maps();
      else {
        runStory(s);
        if (!busy(s)) {
          elapse(s, dt);
          step(s, input, dt);
          processEvents(s, (e) => emitted(s, e));
          runStory(s);
        }
      }
    }
    input.end();
    app.loading.watch(app.s);
    return !app.dialog.open && !app.loading.active;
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
    app.loading.update(dt);
    const waiting = app.loading.active;
    let modal = app.dialog.open || app.s.node || waiting;
    app.navigate(pad);
    if (!modal) input.poll(pad);
    else if (pad || waiting) {
      input.clear();
      if (pad)
        input.blocked = new Set(
          pad.buttons.flatMap((b, i) => (b.pressed ? ["B" + i] : [])),
        );
    }
    clock.advance(dt, update, app.dialog.open || document.hidden || waiting);
    if (!app.loading.active) app.dialogue();
    app.music.update(dt);
    video.update(dt);
    const width = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio));
    const height = Math.max(1, Math.round(canvas.clientHeight * devicePixelRatio));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const scale = height / 540;
    app.c.setTransform(scale, 0, 0, scale, 0, 0);
    app.s.camera.width = width / scale;
    app.s.camera.follow(app.s.p, app.s.map, 0);
    draw(app);
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    last = performance.now();
    input.clear();
  });
  document.querySelector("#status").hidden = true;
  document.querySelector("#pause").hidden = false;
  requestAnimationFrame(frame);
  // "?sandbox" keeps the original test maps one address away from the story.
  if (app.data.story && !query.has("sandbox")) app.title();
  if (query.has("sahne") && app.testScene && app.data.scenes[query.get("sahne")]) app.testScene(query.get("sahne"));
}
boot().catch(
  (e) =>
    (document.querySelector("#status").textContent =
      "Proje yüklenemedi · " + e.message),
);
