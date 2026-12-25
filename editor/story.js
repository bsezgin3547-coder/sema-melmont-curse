// F2 story editor. Edits stage in a copy of the story packs (exportable);
// the test tools act only on the running session (never saved or exported).
import { el, select, field } from "../engine/ui.js";
import { merge } from "../engine/packs.js";
import { validate } from "../engine/validate.js";
import { commands, current } from "../engine/script.js";
import { show, processEvents } from "../engine/story.js";
import { fill, heroNames } from "../engine/condition.js";
import { skipTo, goToGoal, defeat } from "./driver.js";
import { exportStory } from "../engine/dsl/export.js";
import { saveGame } from "../engine/store.js";
import { download } from "./manager.js";

const templates = {
  say: { node: "" }, once: { pool: [] }, movie: { id: "" }, title: { text: "", sub: "", seconds: 3 },
  pause: { seconds: 2 }, map: { id: "" }, spawn: { type: "", x: 700, y: 460, tag: "foe" },
  waitKill: { tag: "foe", label: "" }, interact: { actor: "", label: "" }, wait: { if: "", label: "" },
  quest: { id: "" }, flag: { set: "", value: true }, give: { gold: 0 }, take: { gold: 0 }, purse: { gold: 0 },
  damage: { amount: 10 }, heal: {}, music: { id: "" }, goto: { scene: "" }, ending: { id: "", title: "" },
  item: { id: "", count: 1 }, var: { id: "sayac", add: 1 }, encounter: { map: "" },
};
// Which field of a new command is picked from a list, and from where.
const pickers = (data, app) => ({
  say: ["node", Object.keys(data.nodes)],
  movie: ["id", Object.keys(data.movies)],
  map: ["id", Object.keys(data.maps)],
  spawn: ["type", Object.keys(data.types).filter((k) => data.types[k].role !== "player")],
  interact: ["actor", Object.keys(data.types).filter((k) => data.types[k].role === "npc")],
  quest: ["id", Object.keys(data.quests)],
  goto: ["scene", Object.keys(data.scenes)],
  item: ["id", Object.keys(data.items)],
  encounter: ["map", Object.keys(data.maps).filter((k) => data.maps[k].encounter)],
  music: ["id", (app.assets ?? []).filter((a) => a.type === "music").map((a) => a.id)],
});
let draft, view = { tab: "Sahne", scene: "", node: "", quest: "", movie: "", open: -1, note: "" };

export function storyEditor(app) {
  // Rig packs stay as loaded; only the story packs are staged. A TXT game stages its own.
  const txt = app.game?.record.manifest.story.source === "txt";
  const isStory = (p) => (txt ? p.id === "story." + app.game.record.id : p.id.startsWith("story.")),
    original = app.sources.packs.filter(isStory),
    others = app.sources.packs.filter((p) => !isStory(p)),
    build = (list) => merge(app.sources.project, [...others, ...list]);
  draft ??= structuredClone(original);
  const data = build(draft),
    box = app.open("Hikâye editörü");
  const redraw = () => storyEditor(app);
  el(box, "span").className = "story-mark"; // ids are case sensitive: no uppercasing
  const owner = (section, id) => draft.find((p) => p[section] && Object.hasOwn(p[section], id));
  const changed = () =>
    draft.filter((p) => JSON.stringify(p) !== JSON.stringify(original.find((o) => o.id === p.id)));
  const row = (parent = box) => el(parent, "div");
  const btn = (parent, text, fn) =>
    el(parent, "button", text, () => {
      view.note = "";
      try {
        fn();
      } catch (e) {
        view.note = e.message;
        redraw();
      }
    });
  const pick = (parent, label, items, value, fn) => {
    el(parent, "label", label + " ");
    return select(parent, items, value, fn);
  };
  // Text fields commit into the draft; JSON fields reject invalid input.
  function text(parent, label, obj, key, long) {
    const wrap = el(parent, "label", label + " "),
      input = el(wrap, long ? "textarea" : "input");
    if (long) input.style.height = "4em";
    input.value = obj[key] ?? "";
    input.setAttribute("aria-label", label);
    input.onchange = () => {
      if (input.value === "" && !["textTr", "textJa", "text", "label"].includes(key)) delete obj[key];
      else obj[key] = input.value;
      redraw();
    };
  }
  const number = (parent, label, obj, key) =>
    field(parent, label, Number(obj[key] ?? 0), (v) => {
      if (Number.isFinite(v)) obj[key] = v;
      redraw();
    });
  function json(parent, label, obj, key) {
    const wrap = el(parent, "label", label + " "),
      input = el(wrap, "input");
    input.value = obj[key] === undefined ? "" : JSON.stringify(obj[key]);
    input.setAttribute("aria-label", label);
    input.onchange = () => {
      try {
        if (input.value) obj[key] = JSON.parse(input.value);
        else delete obj[key];
        view.note = "";
      } catch {
        view.note = label + ": geçersiz JSON";
      }
      redraw();
    };
  }
  const move = (list, i, by) => {
    const [item] = list.splice(i, 1);
    list.splice(i + by, 0, item);
  };
  const order = (parent, list, i) => {
    btn(parent, "↑", () => (i && move(list, i, -1), (view.open = -1), redraw()));
    btn(parent, "↓", () => (i < list.length - 1 && move(list, i, 1), (view.open = -1), redraw()));
    btn(parent, "✕", () => (list.splice(i, 1), (view.open = -1), redraw()));
  };

  const dirty = changed().map((p) => p.id);
  el(box, "p", dirty.length
    ? "● DIŞA AKTARILABİLİR TASLAK · değişen paket: " + dirty.join(", ") + " (indirmeden kalıcı olmaz)"
    : "Taslak, yüklü paketlerle aynı.");
  const tabs = row();
  for (let name of ["Sahne", "Diyalog", "Görev", "Sinematik", "Test · geçici", "JSON"])
    btn(tabs, (view.tab === name ? "◆ " : "") + name, () => ((view.tab = name), redraw()));
  if (view.note) el(box, "pre", view.note);

  const scenes = Object.keys(data.scenes);
  if (!data.scenes[view.scene]) view.scene = "";
  view.scene ||= app.s.story?.scene || data.story.start;
  const chapterOf = (id) => data.scenes[id].chapter ?? "Genel",
    chapters = [...new Set(scenes.map(chapterOf))];
  function sceneSelect() {
    const r = row(),
      chapter = chapterOf(view.scene);
    pick(r, "Bölüm", chapters, chapter, (v) => {
      view.scene = scenes.find((id) => chapterOf(id) === v);
      view.open = -1;
      view.node = "";
      redraw();
    });
    const own = scenes.filter((id) => chapterOf(id) === chapter);
    pick(r, "Sahne", own, view.scene, (v) => ((view.scene = v), (view.open = -1), (view.node = ""), redraw()));
    el(r, "span", " " + data.scenes[view.scene].name);
  }

  if (view.tab === "Sahne") {
    sceneSelect();
    const scene = owner("scenes", view.scene).scenes[view.scene];
    scene.steps.forEach((c, i) => {
      const r = row();
      const summary = Object.entries(c)
        .filter(([k]) => k !== "do")
        .map(([k, v]) => k + "=" + (typeof v === "object" ? JSON.stringify(v) : v))
        .join(" · ");
      el(r, "b", i + 1 + ". " + c.do + " ");
      el(r, "small", summary.slice(0, 90));
      btn(r, "Düzenle", () => ((view.open = view.open === i ? -1 : i), redraw()));
      order(r, scene.steps, i);
      if (c.do === "say" || c.do === "movie")
        btn(r, "Aç", () => {
          if (c.do === "say") Object.assign(view, { tab: "Diyalog", node: c.node });
          else Object.assign(view, { tab: "Sinematik", movie: c.id });
          redraw();
        });
      if (view.open === i) {
        const area = el(r, "textarea");
        area.style.height = "8em";
        area.value = JSON.stringify(c, null, 2);
        btn(r, "Adımı kaydet", () => {
          scene.steps[i] = JSON.parse(area.value);
          view.open = -1;
          redraw();
        });
      }
    });
    const add = row();
    const kind = view.kind ?? "say";
    const source = pickers(data, app)[kind];
    let chosen = source?.[1][0];
    pick(add, "Komut", Object.keys(commands), kind, (v) => ((view.kind = v), redraw()));
    if (source) pick(add, "İçerik", source[1], chosen, (v) => (chosen = v));
    btn(add, "Komut ekle", () => {
      const step = { do: kind, ...structuredClone(templates[kind] || {}) };
      if (source && chosen) step[source[0]] = chosen;
      scene.steps.push(step);
      view.open = scene.steps.length - 1;
      redraw();
    });
    pick(add, "Sonraki sahne", ["", ...scenes], scene.next ?? "", (v) => {
      if (v) scene.next = v;
      else delete scene.next;
      redraw();
    });

    el(box, "h3", "Sahneler");
    const pack = owner("scenes", view.scene),
      reorder = (by) => {
        const keys = Object.keys(pack.scenes),
          i = keys.indexOf(view.scene);
        if (!keys[i + by]) return;
        move(keys, i, by);
        pack.scenes = Object.fromEntries(keys.map((k) => [k, pack.scenes[k]]));
        redraw();
      };
    const tools = row();
    text(tools, "Sahne adı", scene, "name");
    btn(tools, "Sahneyi yukarı taşı", () => reorder(-1));
    btn(tools, "Sahneyi aşağı taşı", () => reorder(1));
    btn(tools, "Sahneyi sil", () => {
      delete pack.scenes[view.scene];
      validate(build(draft));
      view.scene = "";
      redraw();
    });
    field(row(), "Yeni sahne kimliği", "", (v) => {
      if (!/^[a-z_][\w.-]*$/i.test(v) || data.scenes[v]) view.note = "Kimlik geçersiz ya da kullanılıyor.";
      else {
        // A new scene is an alternative ending until it is linked onward.
        pack.scenes[v] = {
          name: v,
          ...(scene.chapter && { chapter: scene.chapter }),
          steps: [{ do: "ending", id: v, title: v }],
        };
        view.scene = v;
      }
      redraw();
    });
  }

  if (view.tab === "Diyalog") {
    sceneSelect();
    const linked = new Set();
    const follow = (id) => {
      if (!id || linked.has(id) || !data.nodes[id]) return;
      linked.add(id);
      const n = data.nodes[id];
      [n.next, n.else, ...(n.choices || []).map((c) => c.next)].forEach(follow);
    };
    data.scenes[view.scene].steps.forEach((c) => [c.node, ...(c.pool || [])].forEach(follow));
    if (!view.node || !data.nodes[view.node])
      view.node = [...linked][0] || Object.keys(data.nodes).find((id) => owner("nodes", id));
    const list = linked.has(view.node) ? [...linked] : [view.node, ...linked];
    const r = row();
    pick(r, "Düğüm", list, view.node, (v) => ((view.node = v), redraw()));
    field(r, "Kimliğe git", "", (v) => {
      if (data.nodes[v]) view.node = v;
      else view.note = "Düğüm yok · " + v;
      redraw();
    });
    const pack = owner("nodes", view.node);
    if (!pack) return void el(box, "p", "Bu düğüm project.json içinde; İçerik editörünü kullan.");
    const n = pack.nodes[view.node];
    text(row(), "textTr", n, "textTr", true);
    text(row(), "textJa", n, "textJa", true);
    const meta = row();
    pick(meta, "Konuşmacı", Object.keys(data.speakers), n.speakerId || "note", (v) => {
      Object.assign(n, { speakerId: v, speaker: data.speakers[v].name });
      redraw();
    });
    for (let k of ["speaker", "emotion", "portrait", "audio"]) text(meta, k, n, k);
    pick(meta, "Konum", ["left", "right"], n.side || "left", (v) => ((n.side = v), redraw()));
    pick(meta, "Bakış", ["right", "left"], n.facing || "right", (v) => ((n.facing = v), redraw()));
    text(meta, "next", n, "next");
    json(meta, "Koşul (JSON)", n, "if");
    el(box, "h3", "Cevap seçenekleri");
    (n.choices || []).forEach((c, i) => {
      const r = row();
      text(r, "Seçenek " + (i + 1), c, "text");
      text(r, "Hedef " + (i + 1), c, "next");
      pick(r, "Sahneye git " + (i + 1), ["", ...scenes], c.goto ?? "", (v) => {
        if (v) c.goto = v;
        else delete c.goto;
        redraw();
      });
      text(r, "tone", c, "tone");
      json(r, "requires", c, "requires");
      json(r, "do", c, "do");
      order(r, n.choices, i);
    });
    if (n.choices && !n.choices.length) delete n.choices; // removed the last answer
    btn(box, "Seçenek ekle", () => ((n.choices ??= []).push({ text: "Yeni seçenek" }), redraw()));
    btn(box, "Yeni düğüm (bundan sonra)", () => {
      let k = 1;
      while (data.nodes[view.node + ".new" + k]) k++;
      const id = view.node + ".new" + k;
      pack.nodes[id] = { ...n, textTr: "", textJa: "", audio: "vo." + id, next: n.next };
      delete pack.nodes[id].choices;
      n.next = id;
      view.node = id;
      redraw();
    });
  }

  if (view.tab === "Görev") {
    const ids = Object.keys(data.quests).filter((id) => owner("quests", id));
    view.quest ||= ids[0];
    pick(row(), "Görev", ids, view.quest, (v) => ((view.quest = v), redraw()));
    const q = owner("quests", view.quest).quests[view.quest];
    const head = row();
    text(head, "name", q, "name");
    json(head, "Altın ödülü", q, "gold");
    json(head, "Ruh ödülü", q, "reward");
    q.stages.forEach((a, i) => {
      const r = row();
      el(r, "b", i + 1 + ". aşama ");
      pick(r, "Tür", ["flag", "talk", "kill", "discover", "enter", "exit"], a.kind, (v) => ((a.kind = v), redraw()));
      text(r, "target", a, "target");
      number(r, "amount", a, "amount");
      text(r, "label", a, "label");
      json(r, "requires", a, "requires");
      order(r, q.stages, i);
    });
    btn(box, "Aşama ekle", () => (q.stages.push({ kind: "flag", target: "", amount: 1, label: "" }), redraw()));
    el(box, "h3", "Ayarlanabilir değerler");
    for (let pack of draft)
      for (let key of Object.keys(pack.values || {})) number(row(), key, pack.values, key);
  }

  if (view.tab === "Sinematik") {
    const ids = Object.keys(data.movies).filter((id) => owner("movies", id));
    view.movie ||= ids[0];
    pick(row(), "Sinematik", ids, view.movie, (v) => ((view.movie = v), redraw()));
    const m = owner("movies", view.movie).movies[view.movie];
    m.frames?.forEach((f, i) => {
      const r = row();
      el(r, "b", "Kare " + (i + 1) + " ");
      text(r, "image", f, "image");
      for (let k of ["seconds", "pan", "zoom"]) number(r, k, f, k);
      text(r, "note", f, "note");
      text(r, "textTr", f, "textTr");
      text(r, "audio", f, "audio");
      order(r, m.frames, i);
    });
    btn(box, "Kare ekle", () => {
      (m.frames ??= []).push({ id: String(Date.now()), image: view.movie + ".new", note: "", seconds: 3, pan: 0, zoom: 0, textTr: "", audio: "" });
      redraw();
    });
    btn(box, "Oynat (geçici)", () => {
      const next = validate(build(draft));
      app.s.data = { ...app.s.data, movies: next.movies };
      app.s.testing = true;
      app.s.movie = { id: view.movie, time: 0 };
      app.close();
    });
  }

  if (view.tab === "Test · geçici") {
    el(box, "p", "○ GEÇİCİ OTURUM · buradaki işlemler kaydedilmez ve dışa aktarılmaz. Kullanınca normal kayıt kapanır.");
    sceneSelect();
    const s = app.s;
    const launch = (scene) => {
      const next = validate(build(draft)),
        name = s.name;
      app.reset(next);
      app.s.name = name;
      skipTo(app.s, scene);
      app.s.testing = true;
      app.close();
    };
    const r = row();
    btn(r, "Bu sahneden test et", () => launch(view.scene));
    if (data.scenes["s09.good"]) btn(r, "İyi sonu test et", () => launch("s09.good"));
    if (data.scenes["s09.bad"]) btn(r, "Kötü sonu test et", () => launch("s09.bad"));
    pick(r, "İsim", heroNames(s.data), s.name, (v) => ((s.name = v), (s.testing = true), redraw()));
    if (s.story) {
      const c = current(s);
      el(box, "p", "Şu an: " + s.story.scene + " [" + (s.story.step + 1) + "] " + (c ? c.do + " · " + fill(s, c.label || "") : "son"));
      const tools = row();
      btn(tools, "Hedefe git", () => {
        goToGoal(s);
        s.testing = true;
        app.close();
      });
      btn(tools, "Boss'u yen", () => {
        if (c?.do !== "waitKill") throw Error("Şu anda bir karşılaşma beklenmiyor.");
        s.testing = true;
        defeat(s, c.tag, c.until ? 0.4 : 0);
        app.close();
      });
    }
    const talk = row();
    let node = view.node || Object.keys(data.nodes)[0];
    pick(talk, "Diyalog", Object.keys(s.data.nodes), node, (v) => (node = v));
    btn(talk, "Diyaloğu başlat", () => {
      s.testing = true;
      show(s, node);
      processEvents(s);
      app.close();
    });
    el(box, "h3", "Görev aşaması");
    for (let [id, q] of Object.entries(s.quests)) {
      const line = row();
      const max = s.data.quests[id].stages.length;
      field(line, s.data.quests[id].name + " (0–" + max + ")", q.stage, (v) => {
        if (Number.isInteger(v) && v >= 0 && v <= max) {
          Object.assign(q, { stage: v, count: 0, paid: v === max });
          s.testing = true;
        }
        redraw();
      });
    }
    el(box, "h3", "Hikâye bayrakları");
    const flags = row();
    for (let [id, on] of Object.entries(s.flags))
      btn(flags, (on ? "✓ " : "✗ ") + id, () => ((s.flags[id] = !on), (s.testing = true), redraw()));
    field(row(), "Bayrak ekle", "", (v) => {
      if (/^[a-z][\w.-]*$/i.test(v)) {
        s.flags[v] = true;
        s.testing = true;
      }
      redraw();
    });
  }

  if (view.tab === "JSON") {
    const file = el(box, "input");
    file.type = "file";
    file.accept = ".json";
    file.setAttribute("aria-label", "Paket içe aktar");
    file.onchange = async () => {
      try {
        const pack = JSON.parse(await file.files[0].text());
        if (pack.type !== "pack" || !pack.id) throw Error("Bu dosya bir içerik paketi değil.");
        const i = draft.findIndex((p) => p.id === pack.id),
          next = [...draft];
        next.splice(i < 0 ? next.length : i, i < 0 ? 0 : 1, pack);
        validate(build(next));
        draft = next;
        view.note = "İçe aktarıldı · " + pack.id;
      } catch (e) {
        view.note = e.message;
      }
      redraw();
    };
    for (let pack of draft) {
      const r = row();
      btn(r, "İndir · " + pack.id + ".json" + (dirty.includes(pack.id) ? " ●" : ""), () => {
        validate(data);
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 1)], { type: "application/json" }));
        link.download = pack.id + ".json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      });
    }
  }
  const foot = row();
  const source = () => {
    const story = { scenes: {}, nodes: {}, quests: {}, movies: {}, speakers: {}, values: {} };
    for (const pack of draft) for (const k in story) Object.assign(story[k], pack[k]);
    if (txt) story.world = draft[0]?.world;
    const full = validate(build(draft)),
      id = full.game.id;
    return exportStory(story, { id, title: full.game.title, start: full.story.start, speakers: full.speakers });
  };
  btn(foot, "TXT indir", () => download(data.game.id + ".txt", source()));
  if (txt && !app.game.record.builtin)
    btn(foot, "Oyuna kaydet (TXT)", async () => {
      const record = app.game.record,
        next = { id: record.id, manifest: record.manifest, files: [{ name: "hikaye.txt", text: source() }] },
        result = app.game.build(next);
      if (!result.data) view.note = result.errors.map((e) => e.reason).join("\n");
      else {
        await saveGame(next);
        record.files = next.files;
        view.note = "Kaydedildi. Dosyalar tek TXT oldu; yorum satırları korunmaz. Görmek için sayfayı yenile.";
      }
      redraw();
    });
  btn(foot, "Taslağı doğrula", () => {
    validate(build(draft));
    view.note = "Doğrulandı";
    redraw();
  });
  btn(foot, "Taslağı sıfırla", () => ((draft = null), (view.open = -1), redraw()));
}
