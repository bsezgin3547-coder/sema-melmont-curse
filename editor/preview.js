import { el, select } from "../engine/ui.js";
import { terrain } from "../engine/render.js";
import { visual, duration } from "../engine/animation.js";
// All tools stage through the same textarea so validation and export see exactly the preview.
export function preview(box, section, area, data, media, status) {
  if (!["maps", "clips", "types", "nodes", "quests"].includes(section)) return;
  const tools = document.createElement("div");
  box.insertBefore(tools, area);
  let keys = Object.keys(data[section]);
  if (!keys.length) return;
  let item = select(tools, keys, keys[0], refresh);
  let output = el(tools, "div");
  area.oninput = refresh;
  function refresh() {
    output.replaceChildren();
    try {
      let group = JSON.parse(area.value),
        value = group[item.value];
      if (!value) return;
      function update() {
        area.value = JSON.stringify(group, null, 2);
        status.textContent = "Taslak · doğrulamayı bekliyor";
      }
      if (section === "maps") mapEditor(output, value, update);
      else if (section === "clips")
        clipEditor(output, value, data, media, update, data.clips[item.value]?.tracks);
      else fields(output, value, update);
    } catch {
      el(output, "small", "Önizleme için veriyi tamamla");
    }
  }
  refresh();
}
function fields(root, obj, update) {
  for (let [key, v] of Object.entries(obj)) {
    if (v && typeof v === "object") {
      let fold = el(root, "details");
      el(fold, "summary", key);
      fields(fold, v, update);
      continue;
    }
    let label = el(root, "label", key);
    let f = el(label, "input");
    f.type =
      typeof v === "boolean"
        ? "checkbox"
        : typeof v === "number"
          ? "number"
          : "text";
    f.value = v;
    f.checked = !!v;
    f.onchange = () => {
      obj[key] =
        f.type === "checkbox"
          ? f.checked
          : f.type === "number"
            ? f.valueAsNumber
            : f.value;
      update();
    };
  }
}
function mapEditor(root, m, update) {
  let canvas = el(root, "canvas");
  canvas.width = 760;
  canvas.height = 210;
  let c = canvas.getContext("2d"),
    handles = [];
  let sx = 760 / m.width,
    sy = 210 / 540;
  function handle(a, i, j, color, tag) {
    handles.push({ a, i, j, color, tag });
  }
  for (let k of ["solid", "oneWay", "slopes", "grapples", "entities"])
    for (let a of m[k]) {
      let i = k === "entities" ? 1 : 0;
      handle(a, i, i + 1, "#ffd888", i ? a[0] : k);
      if (k === "slopes") handle(a, 2, 3, "#ffd888", "");
    }
  for (let [name, p] of Object.entries(m.spawns))
    handle(p, 0, 1, "#8be8bb", name);
  for (let door of m.doors) handle(door, "x", "y", "#f68fd4", door.target);
  for (let t of m.triggers) handle(t.rect, 0, 1, "#b1aafe", t.id);
  function paint() {
    c.fillStyle = "#0a0d1a";
    c.fillRect(0, 0, 760, 210);
    c.save();
    c.scale(sx, sy);
    terrain(c, m);
    for (let t of m.triggers) c.strokeRect(...t.rect);
    c.restore();
    for (let { a, i, j, color, tag } of handles) {
      let x = a[i] * sx,
        y = a[j] * sy;
      c.fillStyle = color;
      c.fillRect(x - 4, y - 4, 8, 8);
      c.fillText(tag, x, y - 8);
    }
  }
  let drag;
  function point(e) {
    let b = canvas.getBoundingClientRect();
    return [
      ((e.clientX - b.left) * 760) / b.width,
      ((e.clientY - b.top) * 210) / b.height,
    ];
  }
  canvas.onpointerdown = (e) => {
    let [x, y] = point(e);
    drag = handles.findLast(
      ({ a, i, j }) => Math.hypot(x - a[i] * sx, y - a[j] * sy) < 10,
    );
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    let [x, y] = point(e),
      { a, i, j } = drag;
    a[i] = Math.round(x / sx);
    a[j] = Math.round(y / sy);
    paint();
    update();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
  paint();
  el(root, "small", "Noktaları sürükle · yeni nesneleri JSON ile ekle");
}
function clipEditor(root, clip, data, media, update, tracks) {
  let canvas = el(root, "canvas");
  canvas.width = 760;
  canvas.height = 155;
  let c = canvas.getContext("2d"),
    slider = el(root, "input");
  slider.type = "range";
  slider.min = 0;
  slider.max = 999;
  slider.value = 0;
  let label = el(root, "span");
  function paint() {
    let time = (duration(clip) * slider.value) / 1000;
    c.fillStyle = "#0a0d1a";
    c.fillRect(0, 0, 760, 155);
    c.save();
    c.translate(130, 140);
    c.scale(2, 2);
    visual(c, { clip: tracks ? { ...clip, tracks } : clip, time }, data, media, "rig");
    for (let a of clip.events)
      if (a.kind === "hit" && time >= a.time) {
        c.strokeStyle = "#ff7777";
        c.strokeRect(...a.rect);
      }
    c.restore();
    label.textContent = time.toFixed(3) + " s";
  }
  slider.oninput = paint;
  for (let e of clip.events) {
    let button = el(root, "button", e.id + " → imleç", () => {
      e.time = (duration(clip) * slider.value) / 1000;
      clip.events.sort((a, b) => a.time - b.time);
      update();
      paint();
    });
    button.title = e.kind;
  }
  fields(root, clip.events, () => {
    update();
    paint();
  });
  paint();
}
