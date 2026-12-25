// Game manager (developer build): the games on this device, new games from TXT stories,
// the shared library, and import / export. A browser game is { id, manifest, files }; the
// TXT files are its only story source and the compiled form is never stored.
import { el, select } from "../engine/ui.js";
import { loadGames, saveGame, removeGame } from "../engine/store.js";
import { checkManifest, compose, gameId, ENGINE_VERSION } from "../engine/game.js";
import { formatIssue } from "../engine/dsl/compile.js";
import { exportStory } from "../engine/dsl/export.js";
import { mechanics } from "../engine/features.js";
import { catalog, contentList } from "../engine/catalog.js";
import { runStory, start } from "../engine/script.js";
import { skipTo } from "./driver.js";

export const stored = async () => {
  try {
    return await loadGames();
  } catch (e) {
    console.warn("Tarayıcı deposu açılamadı", e.message);
    return [];
  }
};

export function download(name, text, type = "text/plain") {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const play = (id, scene) =>
  location.assign("?oyun=" + encodeURIComponent(id) + (scene ? "&sahne=" + encodeURIComponent(scene) : ""));

// A light package references the shared library by id and carries only the game's own data.
export function packageOf(record, data) {
  const manifest = structuredClone(record.manifest);
  const maps = new Set(), types = new Set();
  for (const scene of Object.values(data?.scenes ?? {}))
    for (const c of scene.steps) {
      if (c.do === "map" || c.do === "encounter") maps.add(c.id ?? c.map);
      if (c.do === "spawn" || c.do === "interact") types.add(c.type ?? c.actor);
    }
  return {
    schemaVersion: 1,
    type: "ghost-game-package",
    engine: ENGINE_VERSION,
    manifest,
    files: record.files,
    dependencies: { player: data?.player, maps: [...maps], types: [...types] },
  };
}

export function readPackage(text) {
  const v = JSON.parse(text);
  if (v.type !== "ghost-game-package" || v.schemaVersion !== 1) throw Error("Bu dosya bir oyun paketi değil.");
  checkManifest(v.manifest);
  if (!Array.isArray(v.files) || !v.files.every((f) => typeof f.name === "string" && typeof f.text === "string"))
    throw Error("Paketteki hikâye dosyaları bozuk.");
  const manifest = structuredClone(v.manifest);
  delete manifest.saveKey; // every browser game keeps its own save area
  return { id: manifest.id, manifest, files: v.files.map(({ name, text }) => ({ name, text })) };
}

const slug = (v) =>
  v.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[c])
    .replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 40);

export function install(app) {
  const { game } = app;
  const freeId = (base) => {
    let id = base, n = 2;
    while (game.games.some((g) => g.id === id)) id = base.slice(0, 36) + "-" + n++;
    return id;
  };
  const btn = (box, text, fn) =>
    el(box, "button", text, async () => {
      try {
        await fn();
      } catch (e) {
        report(box.closest("dialog"), e.message);
      }
    });
  function report(box, text) {
    let out = box.querySelector("pre.report");
    if (!out) (out = el(box, "pre")).className = "report";
    out.textContent = text;
    out.scrollIntoView({ block: "nearest" });
  }
  function screen(title, back) {
    const box = app.open(title);
    app.locked = app.inMenu = true;
    box.classList.add("ui-manager");
    box.firstChild.remove();
    btn(box, "← Geri", back);
    return box;
  }
  const labelled = (box, name, tag = "input") => {
    const label = el(box, "label", name + " "),
      input = el(label, tag);
    input.setAttribute("aria-label", name);
    return input;
  };
  const check = (box, name, on) => {
    const label = el(box, "label"),
      input = el(label, "input");
    input.type = "checkbox";
    input.checked = on;
    label.append(" " + name);
    return input;
  };
  const picker = (box, name, value = "") => {
    const input = labelled(box, name);
    input.type = "file";
    return input;
  };
  const readFiles = async (input) =>
    Promise.all([...input.files].sort((a, b) => a.name.localeCompare(b.name, "tr", { numeric: true }))
      .map(async (f) => ({ name: f.name, text: await f.text() })));

  async function keep(record) {
    const result = game.build(record);
    if (!result.data) throw Error(result.errors.map(formatIssue).join("\n\n"));
    await saveGame({ id: record.id, manifest: record.manifest, files: record.files });
    const i = game.games.findIndex((g) => g.id === record.id);
    game.games.splice(i < 0 ? game.games.length : i, i < 0 ? 0 : 1, record);
    navigator.storage?.persist?.();
    return result;
  }
  // Editing a built-in game works on a copy, so the shipped one stays as it is.
  function copy(source) {
    const id = freeId(source.id + "-kopya"),
      manifest = structuredClone(source.manifest);
    Object.assign(manifest, { id, title: source.manifest.title + " (kopya)" });
    delete manifest.saveKey;
    let files = structuredClone(source.files);
    if (manifest.story.source === "packs") {
      const result = game.build(source),
        story = { scenes: {}, nodes: {}, quests: {}, movies: {}, speakers: {}, values: {} };
      for (const pack of result.packs.filter((p) => p.id.startsWith("story.")))
        for (const k in story) Object.assign(story[k], pack[k]);
      files = [{ name: "hikaye.txt", text: exportStory(story, { id, title: manifest.title, start: result.data.story.start, speakers: result.data.speakers }) }];
      manifest.story = { source: "txt" };
      manifest.libraryStory = "keep";
    } else
      files = files.map((f) => ({ ...f, text: f.text.replace(/^@hikaye .*$/m, "@hikaye " + id) }));
    return { id, manifest, files };
  }

  function list() {
    const box = screen("Oyun yöneticisi", app.title);
    const top = el(box, "div");
    btn(top, "Yeni oyun oluştur", () => form());
    btn(top, "Ortak kütüphane", () => shelf());
    btn(top, "Katalog indir", () =>
      download("ICERIK_KATALOGU.txt", catalog(game.lib.data, game.lib.meta, app.assets) + "\n"));
    const load = picker(top, "Paket içe aktar (.json)");
    load.accept = ".json";
    load.onchange = async () => {
      try {
        const record = readPackage(await load.files[0].text());
        if (game.games.some((g) => g.id === record.id)) {
          if (game.games.find((g) => g.id === record.id).builtin) {
            const id = freeId(record.id);
            record.files = record.files.map((f) => ({ ...f, text: f.text.replace(/^@hikaye .*$/m, "@hikaye " + id) }));
            record.id = record.manifest.id = id;
          } else if (!confirm(record.manifest.title + " zaten var. Üzerine yazılsın mı?")) return;
        }
        await keep(record);
        list();
      } catch (e) {
        report(box, "Paket alınmadı. Mevcut oyunlar değişmedi.\n" + e.message);
      }
    };
    for (const g of game.games) {
      const card = el(box, "div");
      card.className = "game-card";
      const cover = g.manifest.cover,
        src = cover?.startsWith("data:image/") ? cover : app.media[cover]?.src;
      if (src) el(card, "img").src = src;
      el(card, "h3", g.manifest.title + (g.builtin ? "" : " · bu cihazda"));
      el(card, "p", g.manifest.description ?? "");
      el(card, "small", g.id + " · sürüm " + (g.manifest.version ?? "1"));
      const row = el(card, "div");
      btn(row, "Oyna / devam et", () => play(g.id));
      if (!g.builtin) btn(row, "Ayarlar ve hikâye", () => form(g));
      btn(row, "Çoğalt", async () => {
        await keep(copy(g));
        list();
      });
      btn(row, "Dışa aktar", () =>
        download(g.id + ".oyun.json", JSON.stringify(packageOf(g, game.build(g).data), null, 1), "application/json"));
      if (!g.builtin)
        btn(row, "Kaldır", async () => {
          if (!confirm(g.manifest.title + " bu cihazdan kaldırılsın mı? Ortak içerikler silinmez.")) return;
          await removeGame(g.id);
          game.games.splice(game.games.indexOf(g), 1);
          list();
        });
    }
    el(box, "p", "Tarayıcı verisi temizlenirse bu cihazdaki oyunlar silinir. Dışa aktararak yedekle.");
  }

  function form(record) {
    const m = structuredClone(record?.manifest ?? {
      schemaVersion: 1, type: "game", id: "", title: "", description: "", version: "1",
      engine: ENGINE_VERSION, story: { source: "txt" },
    });
    let files = record?.files ?? [];
    const lib = game.lib.data,
      box = screen(record ? m.title : "Yeni oyun", list),
      title = labelled(box, "Oyun adı"),
      id = labelled(box, "Oyun ID"),
      about = labelled(box, "Açıklama"),
      cover = picker(box, "Kapak görseli");
    title.value = m.title;
    id.value = m.id;
    id.disabled = !!record;
    about.value = m.description;
    cover.accept = "image/png,image/jpeg,image/webp";
    title.onchange = () => {
      if (!record && !id.value) id.value = freeId(slug(title.value) || "oyun");
    };
    const heroes = Object.keys(lib.types).filter((k) => lib.types[k].role === "player"),
      maps = Object.keys(lib.maps);
    const choose = (name, items, value) => {
      el(box, "label", name + " ");
      const s = select(box, items, value, () => {});
      s.setAttribute("aria-label", name);
      return s;
    };
    const hero = choose("Ana karakter", heroes, m.player ?? heroes[0]),
      startMap = choose("Başlangıç haritası", maps, m.startMap ?? lib.start),
      names = labelled(box, "Oyuncu adları (virgülle)");
    names.value = (m.names ?? ["Sema"]).join(", ");
    const num = (name, value) => {
      const input = labelled(box, name);
      input.type = "number";
      input.value = value;
      return input;
    };
    const patch = m.overrides?.types?.[hero.value] ?? {},
      hp = num("Başlangıç canı", patch.hp ?? lib.types[hero.value].hp),
      speed = num("Hareket hızı", m.settings?.speed ?? lib.settings.speed),
      souls = num("Başlangıç ruhu", m.settings?.souls ?? 0),
      gold = num("Başlangıç altını", m.startGold ?? 0);
    el(box, "h3", "Mekanikler");
    const flags = Object.fromEntries(
      Object.entries(mechanics).map(([k, v]) => [k, check(box, v.name, m.mechanics?.[k] !== false)]),
    );
    el(box, "h3", "Başlangıç ekipmanı");
    const owned = Array.isArray(m.inventory) ? Object.fromEntries(m.inventory.map((k) => [k, 1])) : m.inventory ?? {};
    const gear = Object.fromEntries(Object.entries(lib.items).map(([k, v]) => [k, check(box, v.name, !!owned[k])]));
    el(box, "h3", "Müzik");
    const tracks = app.assets.filter((a) => a.type === "music").map((a) => a.id),
      menuTrack = choose("Ana menü müziği", ["", ...tracks], (m.music?.areas?.menu?.[0] ?? "") && "music/" + m.music.areas.menu[0]);
    el(box, "h3", "Hikâye (TXT)");
    el(box, "p", files.length ? "Yüklü: " + files.map((f) => f.name).join(", ") : "Henüz dosya yok.");
    const txt = picker(box, "TXT dosyaları");
    txt.accept = ".txt";
    txt.multiple = true;

    async function draft() {
      if (txt.files.length) files = await readFiles(txt);
      if (!files.length) throw Error("En az bir TXT hikâye dosyası yükle.");
      const next = {
        ...m,
        id: id.value.trim(),
        title: title.value.trim(),
        description: about.value,
        player: hero.value,
        startMap: startMap.value,
        names: names.value.split(",").map((v) => v.trim()).filter(Boolean),
        startGold: Number(gold.value) || 0,
        mechanics: Object.fromEntries(Object.entries(flags).map(([k, v]) => [k, v.checked])),
        inventory: Object.fromEntries(Object.entries(gear).filter(([, v]) => v.checked).map(([k]) => [k, owned[k] ?? 1])),
        settings: { ...m.settings, speed: Number(speed.value), souls: Number(souls.value) || 0 },
        overrides: { ...m.overrides, types: { ...m.overrides?.types, [hero.value]: { ...patch, hp: Number(hp.value) } } },
        ui: { ...m.ui, endTitle: title.value.trim() },
        music: menuTrack.value
          ? { ...m.music, areas: { ...m.music?.areas, menu: [menuTrack.value.replace(/^music\//, "")] } }
          : m.music,
      };
      if (!gameId.test(next.id)) throw Error("Oyun ID: küçük harf, rakam ve tire; harfle başlar.");
      if (!record && game.games.some((g) => g.id === next.id)) throw Error("Bu ID kullanılıyor: " + next.id);
      if (cover.files[0]) {
        if (cover.files[0].size > 2e6) throw Error("Kapak görseli 2 MB'tan küçük olmalı.");
        next.cover = await new Promise((done, fail) => {
          const reader = new FileReader();
          reader.onload = () => done(reader.result);
          reader.onerror = () => fail(reader.error);
          reader.readAsDataURL(cover.files[0]);
        });
      }
      return { id: next.id, manifest: next, files };
    }
    const describe = (result) =>
      [...result.errors, ...result.warnings].map(formatIssue).join("\n\n") || "Hata ve uyarı yok.";
    btn(box, "Derle ve doğrula", async () => {
      const result = game.build(await draft());
      const scenes = Object.entries(result.data?.scenes ?? {}).map(([k, s]) => k + " — " + s.name + " (" + s.steps.length + " adım)");
      report(box, describe(result) + (result.data ? "\n\nSahneler:\n" + scenes.join("\n") : ""));
      scene.replaceChildren();
      for (const k of Object.keys(result.data?.scenes ?? {})) el(scene, "option", k).value = k;
    });
    const save = async (from, at) => {
      const next = await draft(),
        result = game.build(next);
      if (!result.data) return report(box, "Kaydedilmedi; önceki sürüm duruyor.\n\n" + describe(result));
      await keep(next);
      if (from) play(next.id, at);
      else {
        list();
      }
    };
    btn(box, "Kaydet", () => save(false));
    btn(box, "Kaydet ve baştan test et", () => save(true));
    el(box, "label", "Sahne ");
    const scene = select(box, [], "", () => {});
    scene.setAttribute("aria-label", "Test sahnesi");
    btn(box, "Sahneden test et", () => {
      if (!scene.value) throw Error("Önce derle ve sahne seç.");
      return save(true, scene.value);
    });
    if (files.length)
      btn(box, "TXT dışa aktar", () => files.forEach((f) => download(f.name, f.text)));
  }

  function shelf() {
    const box = screen("Ortak kütüphane", list),
      { types, maps } = contentList(game.lib.data, game.lib.meta);
    const section = (name, rows) => {
      const d = el(box, "details");
      el(d, "summary", name + " (" + rows.length + ")");
      for (const row of rows) el(d, "p", row);
    };
    const group = (g) => types.filter((t) => t.group === g).map((t) => `${t.id} · ${t.text} · ${t.info} · ${t.status}`);
    section("Karakterler", [...group("player"), ...group("npc")]);
    section("Bosslar", group("boss"));
    section("Düşmanlar", group("enemy"));
    section("Haritalar", maps.map((m) => `${m.id} · ${m.text} · noktalar: ${m.spawns.join(", ")}`));
    section("Eşyalar", Object.entries(game.lib.data.items).map(([k, v]) => k + " · " + v.name));
    section("Yetenekler", Object.entries(game.lib.data.perks).map(([k, v]) => k + " · " + v.name));
    section("Mekanikler", Object.entries(mechanics).map(([k, v]) => k + " · " + v.name));
    section("Animasyonlar", Object.keys(game.lib.data.clips));
    section("Görseller", app.assets.filter((a) => a.type === "image").map((a) => a.id));
    section("Müzikler", app.assets.filter((a) => a.type === "music").map((a) => a.id));
    el(box, "p", "Animasyon ve rig önizlemesi: oyunu açıp F2 → İçerik editörü.");
  }

  app.manager = list;
  app.manage = (box, button) => button(box, "Oyun yöneticisi", list);

  // "?sahne=" starts a test run at one scene; it never writes to the normal save.
  app.testScene = (scene) => {
    app.close();
    const names = app.data.game.names;
    app.newGame(names[0]);
    try {
      skipTo(app.s, scene);
    } catch {
      app.reset(app.data);
      start(app.s, scene);
      runStory(app.s);
    }
    app.s.testing = true;
  };
}
