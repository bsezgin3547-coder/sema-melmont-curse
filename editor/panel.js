import { combatPanel } from "./lacrimosa-combat.js";
import { rig3dPanel } from "./rig3d.js";
import { doctorPanel } from "./plague-doctor-combat.js";
import { witchPanel } from "./three-witches-combat.js";
import { snoughPanel } from "./snough-combat.js";
import { daelishPanel } from "./daelish-combat.js";
import { deadGeneralPanel } from "./dead-general-combat.js";
import { naleniaPanel } from "./nalenia-combat.js";
import { previewVoices } from "./voice.js";
import { preview } from "./preview.js";
import { enemySection } from "./enemies.js";
import { el, select, field } from "../engine/ui.js";
import { entity, play, advance, duration } from "../engine/animation.js";
import { fire } from "../engine/combat.js";
import { enter } from "../engine/world.js";
import { validate } from "../engine/validate.js";
import { fill } from "../engine/condition.js";
import { storyEditor } from "./story.js";
import { musicPanel } from "./music.js";
import { loadingPanel } from "./loading.js";
// Keyed tracks are generated data: hidden from the text editor and restored on validation.
const editable = (section, value) =>
  section === "clips"
    ? Object.fromEntries(
        Object.entries(value).map(([id, clip]) => [
          id,
          clip.tracks ? { ...clip, tracks: "(üretilmiş)" } : clip,
        ]),
      )
    : value;
function restore(section, value, draft) {
  if (section === "clips")
    for (let [id, clip] of Object.entries(value))
      if (clip.tracks === "(üretilmiş)") clip.tracks = draft.clips[id]?.tracks;
  return value;
}
export function install(app) {
  let draft,
    section = "maps";
  function panel() {
    let { s } = app,
      p = s.p,
      box = app.open("F2 · Ghost Engine");
    let btn = (name, f) => el(box, "button", name, f);
    el(
      box,
      "p",
      Math.round(app.fps) +
        " FPS · " +
        (s.actors.length + 1) +
        " varlık · x " +
        Math.round(p.x) +
        " y " +
        Math.round(p.y) +
        " · vy " +
        Math.round(p.vy) +
        " · zemin " +
        p.ground +
        " · kayıp " +
        app.clock.dropped.toFixed(2) +
        " s",
    );
    select(box, ["auto", "box", "sprite", "rig"], app.mode, (v) => (app.mode = v));
    const run = s.data.clips[p.runClip];
    if (run) {
      const fps = field(box, "Koşu FPS", app.runFps ?? run.fps, (value) => {
        if (Number.isFinite(value)) app.runFps = Math.max(12, Math.min(24, Math.round(value)));
        fps.value = app.runFps ?? run.fps;
      });
      fps.min = 12;
      fps.max = 24;
    }
    for (let [o, k, label] of [
      [s, "god", "God"],
      [app, "debug", "Hitbox / hurtbox"],
    ])
      btn(label + " " + !!o[k], () => {
        if (k === "god") s.testing = true;
        o[k] = !o[k];
        panel();
      });
    btn("Müzik", () => musicPanel(app));
    btn("Yükleme Ekranları", () => loadingPanel(app));
    btn("RPG", app.inventory);
    btn("Dünya", app.maps);
    btn("Ruh +500", () => {
      s.testing = true;
      p.souls += 500;
      panel();
    });
    el(box, "h3", "Oturum ayarları");
    for (let k in s.cfg)
      field(box, k, s.cfg[k], (v) => {
        if (Number.isFinite(v) && v > 0) {
          s.cfg[k] = v;
          s.testing = true;
        }
        panel();
      });
    field(box, "Zoom", s.camera.zoom, (v) => {
      if (v >= 0.6 && v <= 3) s.camera.zoom = v;
    });
    field(box, "X", p.x, (v) => {
      if (v > 0 && v < s.map.width) {
        p.x = v;
        s.testing = true;
      }
    });
    field(box, "Y", p.y, (v) => {
      if (v > 0 && v < 540) {
        p.y = v;
        s.testing = true;
      }
    });
    function action(k, label, fn) {
      let ids = Object.keys(s.data[k]).filter(
        (id) =>
          k === "types"
            ? s.data.types[id].role !== "player"
            : k !== "clips" || !s.data.clips[id].rig,
      );
      if (!ids.length) return;
      let a = select(box, ids, ids[0], () => {});
      btn(label, () => {
        s.testing = true;
        fn(a.value);
        app.close();
      });
    }
    el(box, "h3", "Sahne ve olaylar");
    action("maps", "Git", (id) => enter(s, id));
    action("types", "Spawn", (id) =>
      s.actors.push(entity(s.data, id, p.x + 100, p.y)),
    );
    action("shots", "Mermi", (id) => fire(s, p, id));
    action("nodes", "Diyalog", (id) =>
      s.events.push({ kind: "talk", target: id }),
    );
    action(
      "quests",
      "Görev",
      (id) => (s.quests[id] ??= { stage: 0, paid: false, count: 0 }),
    );
    action("movies", "Sinematik", (id) => (s.movie = { id, time: 0 }));
    let slider = el(box, "input");
    slider.type = "range";
    slider.min = 0;
    slider.max = 100;
    action("clips", "Pozdan oynat", (id) => {
      app.mode = "rig";
      let c = s.data.clips[id];
      play(p, c);
      advance(p, (duration(c) * slider.value) / 100, () => {});
    });
    enemySection(box, app, panel);
    if (Object.keys(s.data.rig3d ?? {}).length) btn("3D modeller", () => rig3dPanel(app));
    btn("Lacrimosa savaş testi", () => combatPanel(app));
    btn("Veba Doktoru savaş testi", () => doctorPanel(app));
    btn("Üç Cadı savaş testi", () => witchPanel(app));
    btn("Cellat Snough savaş testi", () => snoughPanel(app));
    btn("Petyr Daelish savaş testi", () => daelishPanel(app));
    btn("Ölü General savaş testi", () => deadGeneralPanel(app));
    btn("Nalenia savaş testi", () => naleniaPanel(app));
    el(box, "h3", "Proje verisi");
    btn("Hikâye editörü", () => storyEditor(app));
    btn("İçerik editörü", edit);
    btn("Oturum ayarlarını taslağa al", () => {
      draft ??= structuredClone(s.data);
      draft.settings = { ...s.cfg };
      section = "settings";
      edit();
    });
    btn("ElevenLabs · Mock", voice);
  }
  function edit() {
    draft ??= structuredClone(app.s.data);
    let box = app.open("İçerik editörü");
    select(
      box,
      Object.keys(draft).filter((k) => typeof draft[k] === "object"),
      section,
      (k) => {
        section = k;
        edit();
      },
    );
    let input = el(box, "input");
    input.type = "file";
    input.accept = ".json";
    let area = el(box, "textarea");
    area.value = JSON.stringify(editable(section, draft[section]), null, 2);
    let status = el(box, "pre");
    preview(box, section, area, draft, app.media, status);
    function report(e) {
      status.textContent = e.message;
    }
    input.onchange = async () => {
      try {
        draft = validate(JSON.parse(await input.files[0].text()));
        edit();
      } catch (e) {
        report(e);
      }
    };
    function stage(fn) {
      try {
        let next = validate({
          ...draft,
          [section]: restore(section, JSON.parse(area.value), draft),
        });
        draft = next;
        status.textContent =
          "Doğrulandı · " +
          Object.keys(next)
            .filter(
              (k) => JSON.stringify(next[k]) !== JSON.stringify(app.s.data[k]),
            )
            .join(", ");
        fn?.();
      } catch (e) {
        report(e);
      }
    }
    el(box, "button", "Taslağı doğrula", () => stage());
    el(box, "button", "JSON indir", () =>
      stage(() => {
        let link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(draft, null, 2)], {
            type: "application/json",
          }),
        );
        link.download = "project.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }),
    );
    el(box, "button", "Uygula ve baştan başlat", () =>
      stage(() => {
        app.reset(structuredClone(draft));
        app.s.testing = true;
        draft = null;
        app.close();
      }),
    );
    el(box, "button", "Taslağı sıfırla", () => {
      draft = null;
      edit();
    });
  }
  function voice() {
    let box = app.open("ElevenLabs · Çevrimdışı test tonu");
    let a = el(box, "textarea");
    a.value = JSON.stringify(
      Object.values(app.s.data.nodes)
        .filter((n) => n.textJa)
        .map((n) => ({
          voiceId: fill(app.s, n.speaker),
          textJa: fill(app.s, n.textJa),
          textTr: fill(app.s, n.textTr),
          generate: true,
          model: "mock",
          settings: {},
        })),
      null,
      2,
    );
    let log = el(box, "div");
    for (let force of [false, true])
      el(box, "button", force ? "Yeniden üret" : "Eksikleri üret", async () => {
        try {
          const rows = JSON.parse(a.value).map(row => ({ ...row, force }));
          const results = await previewVoices(rows);
          log.replaceChildren();
          for (const row of results) {
            el(
              log,
              "p",
              row.skipped ? "Atlandı" : row.cached ? "Önbellek" : "Üretildi",
            );
            if (row.audio) {
              let audio = el(log, "audio");
              audio.controls = true;
              audio.src = row.audio;
            }
          }
        } catch (e) {
          log.textContent = e.message;
        }
      });
  }
  window.addEventListener("keydown", (e) => {
    if (e.code === "F2" && !e.repeat) {
      e.preventDefault();
      if (app.locked) return; // the title screen only closes through its own buttons
      if (app.dialog.open) app.close();
      else panel();
    }
  });
}
