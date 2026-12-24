// F2 music tab. Changes apply to the running session only; export music.json to keep them.
import { el, select, field } from "../engine/ui.js";
import { parseMusic } from "../engine/music.js";
import { MUSIC_DIR } from "../game/soundtrack.js";
import { isBoss } from "../game/overlay.js";

let area = "menu",
  note = "",
  timer;
const clock = (t) =>
  Number.isFinite(t) ? Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0") : "–:––";

export function musicPanel(app) {
  const { music } = app,
    { player, library, config } = music,
    data = app.s.data,
    box = app.open("Müzik");
  const redraw = () => musicPanel(app);
  const btn = (parent, text, fn) => el(parent, "button", text, fn);
  const areas = {
    menu: "Ana menü",
    idle: "Boşta (idle)",
    combat: "Normal savaş",
    boss: "Boss (genel)",
    cinematic: "Sinematik (genel)",
  };
  for (const [id, m] of Object.entries(data.maps)) areas["region:" + id] = "Bölge · " + (m.name || id);
  for (const [id, t] of Object.entries(data.types)) if (isBoss(t)) areas["boss:" + id] = "Boss · " + id;
  for (const id of Object.keys(data.movies)) areas["cinematic:" + id] = "Sinematik · " + id;
  const picker = (parent, items, value, fn, label = (v) => v) => {
    const input = select(parent, items, value, fn);
    for (const o of input.options) o.textContent = label(o.value);
    return input;
  };

  el(box, "h3", "Oynatıcı");
  const now = el(box, "p"),
    bar = el(box, "input");
  bar.type = "range";
  bar.min = 0;
  bar.step = 0.1;
  bar.setAttribute("aria-label", "Konum");
  bar.oninput = () => player.seek(bar.valueAsNumber);
  const controls = el(box, "div");
  const at = () => player.main?.audio.currentTime ?? 0;
  btn(controls, "◀◀ 10 sn", () => player.seek(at() - 10));
  btn(controls, "Duraklat", () => player.pause());
  btn(controls, "Devam", () => player.resume());
  btn(controls, "Durdur", () => player.stop());
  btn(controls, "10 sn ▶▶", () => player.seek(at() + 10));
  btn(controls, "Otomatik", () => player.release());
  const status = () => {
    const track = player.main?.track.replace(MUSIC_DIR, ""),
      a = player.main?.audio;
    now.textContent =
      (player.stopped ? "Durduruldu" : player.paused ? "Duraklatıldı" : player.preview ? "Ön dinleme" : "Otomatik · " + (areas[music.area] ?? music.area)) +
      " · " +
      (track ? track + " · " + clock(a.currentTime) + " / " + clock(a.duration) : "müzik yok");
    bar.max = Number.isFinite(a?.duration) ? a.duration : 0;
    bar.value = a?.currentTime ?? 0;
  };
  clearInterval(timer);
  status();
  timer = setInterval(() => (now.isConnected ? status() : clearInterval(timer)), 300);

  el(box, "h3", "Ayarlar");
  field(box, "Ses 0–1", config.volume, (v) => {
    if (v >= 0 && v <= 1) config.volume = v;
    redraw();
  });
  field(box, "Crossfade sn", config.crossfade, (v) => {
    if (Number.isFinite(v) && v >= 0) config.crossfade = v;
    redraw();
  });
  btn(box, "Döngü: " + (config.loop ? "açık" : "kapalı"), () => {
    config.loop = !config.loop;
    redraw();
  });

  el(box, "h3", "Müzikler · " + library.length);
  if (!library.length) el(box, "p", MUSIC_DIR + " altına MP3, OGG veya WAV ekleyip yeniden build al.");
  for (const track of library) {
    const row = el(box, "div");
    btn(row, "Dinle", () => player.listen(MUSIC_DIR + track));
    el(row, "span", " " + track);
  }

  el(box, "h3", "Atama ekle");
  if (library.length) {
    const row = el(box, "div");
    picker(row, Object.keys(areas), area, (v) => (area = v), (v) => areas[v]);
    const track = picker(row, library, library[0], () => {});
    btn(row, "Ata", () => {
      const list = (config.areas[area] ??= []);
      if (!list.includes(track.value)) list.push(track.value);
      redraw();
    });
  }

  el(box, "h3", "Atamalar");
  for (const [key, list] of Object.entries(config.areas)) {
    el(box, "h4", areas[key] ?? key);
    list.forEach((track, i) => {
      const row = el(box, "div");
      picker(
        row,
        library.includes(track) ? library : [track, ...library],
        track,
        (v) => {
          list[i] = v;
          redraw();
        },
        (v) => (library.includes(v) ? v : v + " (dosya yok)"),
      );
      btn(row, "Sil", () => {
        list.splice(i, 1);
        if (!list.length) delete config.areas[key];
        redraw();
      });
    });
  }

  el(box, "h3", "music.json");
  const input = el(box, "input");
  input.type = "file";
  input.accept = ".json";
  input.setAttribute("aria-label", "music.json içe aktar");
  input.onchange = async () => {
    try {
      music.config = parseMusic(JSON.parse(await input.files[0].text()));
      note = "İçe aktarıldı";
    } catch (e) {
      note = e.message;
    }
    redraw();
  };
  btn(box, "Dışa aktar", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(config, null, 2) + "\n"], { type: "application/json" }),
    );
    link.download = "music.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  btn(box, "Değişiklikleri geri al", () => {
    music.config = structuredClone(music.file);
    note = "";
    redraw();
  });
  el(box, "p", note || "Kalıcı yapmak için indirilen dosyayı game/music.json olarak kaydet.");
}
