// F2 loading screen tab. Changes apply to the running session only; export loading.json to keep them.
import { el, select, field } from "../engine/ui.js";
import { parseLoading } from "../engine/loading.js";
import { assetUrl } from "../engine/url.js";
import { LOADING_DIR, regionOf } from "../game/loading.js";

let area, note = "";

export function loadingPanel(app) {
  const { loading } = app,
    { library, config } = loading,
    box = app.open("Yükleme Ekranları");
  const redraw = () => loadingPanel(app);
  const btn = (parent, text, fn) => el(parent, "button", text, fn);
  const areas = {};
  for (const id of Object.keys(app.s.data.maps)) areas["region:" + regionOf(id)] = "Bölge · " + regionOf(id);
  for (const [id, m] of Object.entries(app.s.data.maps)) areas["map:" + id] = "Harita · " + (m.name || id) + " (" + id + ")";
  area ??= Object.keys(areas)[0];
  const preview = (parent, name, width) => {
    if (!library.includes(name)) return;
    const image = el(parent, "img");
    image.src = assetUrl(LOADING_DIR + name);
    image.alt = name;
    image.width = width;
    image.loading = "lazy";
  };

  el(box, "h3", "Ayarlar");
  field(box, "Minimum süre sn", config.seconds, (v) => {
    if (v >= 0 && v <= 30) config.seconds = v;
    redraw();
  });

  el(box, "h3", "Görseller · " + library.length);
  if (!library.length) el(box, "p", LOADING_DIR + " altına PNG, JPG veya WebP ekleyip yeniden build al.");
  el(box, "p", "Özel ataması olmayan yerler genel havuzdan seçer. Havuz boşsa tüm görseller kullanılır.");
  for (const name of library) {
    const row = el(box, "div");
    preview(row, name, 160);
    el(row, "span", " " + name + " ");
    const at = config.pool.indexOf(name);
    btn(row, at < 0 ? "Havuza ekle" : "Havuzdan çıkar", () => {
      if (at < 0) config.pool.push(name);
      else config.pool.splice(at, 1);
      redraw();
    });
  }

  el(box, "h3", "Atama ekle");
  if (library.length) {
    const row = el(box, "div");
    const where = select(row, Object.keys(areas), area, (v) => (area = v));
    for (const o of where.options) o.textContent = areas[o.value];
    const image = select(row, library, library[0], () => {});
    btn(row, "Ata", () => {
      const list = (config.areas[area] ??= []);
      if (!list.includes(image.value)) list.push(image.value);
      redraw();
    });
  }

  // Edits and removes one entry of a list; used by the assignments and the pool.
  const entry = (list, i, empty) => {
    const row = el(box, "div"),
      name = list[i];
    preview(row, name, 80);
    const input = select(row, library.includes(name) ? library : [name, ...library], name, (v) => {
      list[i] = v;
      redraw();
    });
    for (const o of input.options) if (!library.includes(o.value)) o.textContent += " (dosya yok)";
    btn(row, "Sil", () => {
      list.splice(i, 1);
      if (!list.length) empty?.();
      redraw();
    });
  };
  el(box, "h3", "Atamalar");
  for (const [key, list] of Object.entries(config.areas)) {
    el(box, "h4", areas[key] ?? key);
    list.forEach((_, i) => entry(list, i, () => delete config.areas[key]));
  }
  el(box, "h3", "Genel havuz");
  config.pool.forEach((_, i) => entry(config.pool, i));

  el(box, "h3", "loading.json");
  const input = el(box, "input");
  input.type = "file";
  input.accept = ".json";
  input.setAttribute("aria-label", "loading.json içe aktar");
  input.onchange = async () => {
    try {
      loading.config = parseLoading(JSON.parse(await input.files[0].text()));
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
    link.download = "loading.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
  btn(box, "Değişiklikleri geri al", () => {
    loading.config = structuredClone(loading.file);
    note = "";
    redraw();
  });
  el(box, "p", note || "Kalıcı yapmak için indirilen dosyayı game/loading.json olarak kaydet.");
}
