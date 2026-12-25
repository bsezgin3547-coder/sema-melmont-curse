// Decides which music the game wants: cinematic > boss > combat > region > idle.
// The title screen has its own. An area with nothing assigned falls through.
import { MusicPlayer, parseMusic, defaults } from "../engine/music.js";
import { bossIn } from "./overlay.js";

export const MUSIC_DIR = "assets/audio/music/";
const HOLD = 3; // seconds a fight's music outlasts the last enemy in sight

const fighting = (s) =>
  s.actors.some(
    (t) =>
      t.role === "enemy" &&
      t.hp > 0 &&
      Math.abs(t.x - s.p.x) < (t.sight || 500) &&
      Math.abs(t.y - s.p.y) < 250,
  );

export function areaKeys(s, { menu, boss, combat }) {
  if (menu) return ["menu"];
  return [
    ...(s.movie ? ["cinematic:" + s.movie.id, "cinematic"] : []),
    ...(boss ? ["boss:" + boss, "boss"] : []),
    ...(combat ? ["combat"] : []),
    "region:" + s.id,
    "idle",
  ];
}

export async function soundtrack(app, list, own) {
  let file = defaults;
  try {
    const common = await (await fetch("/game/music.json")).json();
    file = parseMusic({ ...common, ...(own?.shared ? {} : { areas: {} }), ...own });
  } catch (e) {
    console.warn("music.json okunamadı", e.message);
  }
  const player = new MusicPlayer(),
    library = list.filter((a) => a.type === "music").map((a) => a.path.slice(MUSIC_DIR.length)),
    engaged = new WeakSet();
  let state,
    boss = null,
    bossLeft = 0,
    combatLeft = 0;
  for (const type of ["pointerdown", "keydown"])
    window.addEventListener(type, () => player.unlock(), true);
  const music = {
    player,
    library,
    file,
    config: structuredClone(file),
    area: "",
    update(dt) {
      const s = app.s,
        { config } = music;
      if (s !== state) {
        state = s;
        bossLeft = combatLeft = 0;
      }
      const found = bossIn(s, engaged);
      if (found && Math.abs(found.x - s.p.x) < (found.sight || 500) * 1.5) {
        boss = found.type;
        bossLeft = HOLD;
      } else bossLeft -= dt;
      combatLeft = fighting(s) ? HOLD : combatLeft - dt;
      if (!app.dialog.open) player.release(); // previews belong to the panel
      const keys = areaKeys(s, {
        menu: app.inMenu,
        boss: bossLeft > 0 && boss,
        combat: combatLeft > 0,
      });
      let tracks = [];
      for (const key of keys) {
        tracks = (config.areas[key] ?? []).filter((t) => library.includes(t)).map((t) => MUSIC_DIR + t);
        music.area = key;
        if (tracks.length) break;
      }
      // Story and map music ids still play when an audio asset carries that name.
      if (!tracks.length && !app.inMenu) {
        const old = list.find((a) => (a.type === "audio" || a.type === "music") && a.id === (s.music ?? s.map.music));
        if (old) tracks = [old.path];
      }
      const { main, music: group } = app.mixer.levels;
      player.update(dt, tracks, {
        level: main * group * config.volume,
        loop: config.loop,
        crossfade: config.crossfade,
      });
    },
  };
  return music;
}
