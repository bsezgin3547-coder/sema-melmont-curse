// TXT story files -> one content pack plus a report. Pure and deterministic: no DOM, no clock,
// no network and nothing in the text is ever run as code.
import { FORMAT, fields, unescape, split, parseCommand, parseCondition } from "./syntax.js";
import { graph } from "./graph.js";

export const issue = (level, file, line, command, reason) => ({ level, file, line, command, reason });
export const formatIssue = (i) =>
  [
    i.level === "error" ? "HATA" : "UYARI",
    i.file && "Dosya: " + i.file,
    i.line && "Satır: " + i.line,
    i.command && "Komut: " + i.command,
    "Neden: " + i.reason,
  ]
    .filter(Boolean)
    .join("\n");

export const narrator = "note";
export const sides = { sol: "left", sag: "right", sağ: "right" };

// What a speaker's line gets when nothing else is written.
export function defaults(speakerId, speaker, id, emotion) {
  if (!speaker) return {};
  return {
    speaker: speaker.name,
    speakerId,
    side: speaker.side,
    facing: speaker.facing,
    emotion: "normal",
    ...(speaker.portrait && { portrait: speaker.portrait + "." + emotion }),
    textJa: "",
    audio: "vo." + id,
  };
}

const prefixes = /^(character|enemy|boss|npc|map|item|ability|movie|sinematik)\./;

// library = composed game data without this story (maps, types, items, movies, speakers ...).
export function compile(files, library, meta = {}) {
  const pack = { schemaVersion: 1, type: "pack", id: "story.txt", story: { start: null } };
  for (const k of ["scenes", "nodes", "quests", "movies", "speakers", "values"]) pack[k] = {};
  pack.world = { npcs: {}, doors: [], empty: [] };
  const head = {},
    issues = [],
    refs = [],
    where = { scenes: {}, nodes: {} };
  const speakers = () => ({ ...library.speakers, ...pack.speakers });
  let file, line, raw;
  const error = (reason) => issues.push(issue("error", file, line, raw, reason));
  const ref = (kind, id, apply, extra) => refs.push({ kind, id, apply, extra, file, line, raw });
  const define = (section, id, value) => {
    if (!/^[\p{L}\p{N}_][\p{L}\p{N}_.\-]*$/u.test(id) || ["__proto__", "constructor", "prototype"].includes(id))
      throw Error("Geçersiz kimlik: " + id);
    if (Object.hasOwn(pack[section], id)) throw Error("Yinelenen kimlik: " + id);
    pack[section][id] = value;
    return value;
  };

  // Records every id a command points at, so it can be checked after all files are read.
  function track(c) {
    const field = (kind, key) => ref(kind, c[key], (v) => (c[key] = v));
    if (c.do === "say") field("node", "node");
    if (c.do === "once") c.pool.forEach((id, i) => ref("node", id, (v) => (c.pool[i] = v)));
    if (c.do === "movie") field("movie", "id");
    if (c.do === "map") ref("map", c.id, (v) => (c.id = v), c);
    if (c.do === "spawn") field("type", "type");
    if (c.do === "interact") field("type", "actor");
    if (c.do === "quest") field("quest", "id");
    if (c.do === "goto") field("scene", "scene");
    if (c.do === "waitKill" && c.lose) field("scene", "lose");
    if (c.do === "item") field("item", "id");
    if (c.do === "encounter") field("encounter", "map");
    if (c.do === "music" && c.id) field("music", "id");
    conditionRefs(c.if);
    for (const k of ["gold", "souls", "amount", "ratio"])
      if (typeof c[k] === "string" && c[k][0] === "$") ref("value", c[k].slice(1));
    return c;
  }
  function conditionRefs(c) {
    if (!c) return;
    if (typeof c === "string") return ref("flag", c);
    if (c.not) return conditionRefs(c.not);
    if (c.all || c.any) return (c.all || c.any).forEach(conditionRefs);
    if (c.at) ref("map", c.at, (v) => (c.at = v));
    if (c.quest) ref("quest", c.quest, (v) => (c.quest = v));
    if (typeof c.gold === "string") ref("value", c.gold.slice(1));
  }
  const condition = (text) => {
    const c = parseCondition(text);
    conditionRefs(c);
    return c;
  };
  const effects = (text) =>
    split(text, ";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => track(parseCommand(part)));
  const known = (attrs, keys) => {
    const bad = Object.keys(attrs).filter((k) => !keys.includes(k) && k !== "veri");
    if (bad.length) throw Error("Bilinmeyen alan: " + bad.join(", "));
  };
  const number = (v) => {
    const n = Number(v);
    if (v === null || v === "" || !Number.isFinite(n)) throw Error("Sayı bekleniyor: " + v);
    return n;
  };
  const extra = (target, attrs) => attrs.veri && Object.assign(target, JSON.parse(attrs.veri));

  let scene, block, chain, pending, quest, movie, auto;
  const closeChain = () => {
    chain = null;
    pending = [];
  };
  const reset = () => {
    scene = block = quest = movie = null;
    closeChain();
  };

  function dialogueLine(text) {
    if (!scene && !block) throw Error("Replik bir sahne (==) ya da diyalog bloğu (::) içinde olmalı.");
    const colon = text.indexOf(":");
    let speakerId = text.slice(0, colon).trim();
    const { head: body, attrs } = fields(text.slice(colon + 1).trim());
    known(attrs, ["id", "ad", "duygu", "portre", "yan", "bakis", "ja", "ses", "kosul", "degilse", "sonraki"]);
    if (speakerId === "anlatici") speakerId = narrator;
    const id =
      attrs.id ??
      (block ? (chain ? block + "." + auto++ : block) : scene.id + ".d" + auto++);
    const def = speakerId === "~" ? null : speakers()[speakerId];
    if (speakerId !== "~" && !def) ref("speaker", speakerId);
    const emotion = attrs.duygu && attrs.duygu !== "yok" ? unescape(attrs.duygu) : "normal";
    const node = { ...defaults(speakerId, def, id, emotion), textTr: unescape(body) };
    for (const [key, field] of [["ad", "speaker"], ["duygu", "emotion"], ["portre", "portrait"], ["yan", "side"], ["bakis", "facing"], ["ja", "textJa"], ["ses", "audio"]]) {
      if (attrs[key] === undefined) continue;
      if (attrs[key] === "yok") delete node[field];
      else node[field] = key === "yan" || key === "bakis" ? sides[attrs[key]] ?? attrs[key] : unescape(attrs[key] ?? "");
    }
    if (node.side && !["left", "right"].includes(node.side)) throw Error("yan: sol ya da sag");
    if (attrs.kosul) node.if = condition(attrs.kosul);
    if (attrs.degilse) ref("node", (node.else = attrs.degilse));
    if (attrs.sonraki) ref("node", (node.next = attrs.sonraki));
    extra(node, attrs);
    define("nodes", id, node);
    where.nodes[id] = { file, line, raw };

    if (chain) {
      // The line before continues here unless it names its own follow-up.
      const open = pending.filter((c) => !c.next);
      for (const c of open) c.next = id;
      const last = pack.nodes[chain];
      if (!last.next && (!last.choices || last.choices.every((c) => c.requires))) last.next = id;
    } else if (scene) scene.value.steps.push({ do: "say", node: id });
    chain = id;
    pending = [];
  }

  function choiceLine(text) {
    if (!chain) throw Error("Cevap seçeneğinden önce bir replik olmalı.");
    const { head: body, attrs } = fields(text);
    known(attrs, ["git", "kosul", "etki", "ton", "ses", "ja", "bayrak", "kabul", "sinematik"]);
    const choice = { text: unescape(body) };
    if (attrs.kosul) choice.requires = condition(attrs.kosul);
    if (attrs.etki) choice.do = effects(attrs.etki.replaceAll("\\|", "|"));
    for (const [key, field] of [["ton", "tone"], ["ses", "audio"], ["ja", "textJa"], ["bayrak", "flag"]])
      if (attrs[key] !== undefined) choice[field] = unescape(attrs[key]);
    if (attrs.kabul) ref("quest", (choice.accept = attrs.kabul));
    if (attrs.sinematik) ref("movie", (choice.movie = attrs.sinematik));
    const target = attrs.git;
    if (target && target !== "-") ref("target", target, null, choice);
    extra(choice, attrs);
    (pack.nodes[chain].choices ??= []).push(choice);
    // Without "git:" the answer carries on with the next line.
    if (!target) pending.push(choice);
  }

  function addStage(text) {
    const { head: body, attrs } = fields(text);
    known(attrs, ["yazi", "kosul", "miktar"]);
    const [kind, target, amount] = body.split(/\s+/);
    if (!["flag", "talk", "kill", "discover", "enter", "exit"].includes(kind) || !target)
      throw Error("Yazım: - asama: kill enemy_id 3 | yazi: ...  (flag, talk, kill, discover, enter, exit)");
    const stage = { kind, target, amount: amount === undefined ? 1 : number(amount), label: unescape(attrs.yazi ?? "") };
    if (kind === "kill") ref("type", target, (v) => (stage.target = v));
    if (kind === "discover") ref("map", target, (v) => (stage.target = v));
    if (kind === "talk") ref("node", target, (v) => (stage.target = v));
    if (attrs.kosul) stage.requires = condition(attrs.kosul);
    extra(stage, attrs);
    quest.stages.push(stage);
  }

  function addShot(text) {
    const { head: id, attrs } = fields(text);
    known(attrs, ["gorsel", "sure", "kaydirma", "yakinlik", "not", "yazi", "ses"]);
    const shot = id ? { id: unescape(id) } : {};
    shotFields(shot, attrs);
    (movie.frames ??= []).push(shot);
  }
  function shotFields(target, attrs) {
    for (const [key, field] of [["gorsel", "image"], ["not", "note"], ["yazi", "textTr"], ["ses", "audio"]])
      if (attrs[key] !== undefined) target[field] = unescape(attrs[key] ?? "");
    for (const [key, field] of [["sure", "seconds"], ["kaydirma", "pan"], ["yakinlik", "zoom"]])
      if (attrs[key] !== undefined) target[field] = number(attrs[key]);
  }

  function atLine(text) {
    const space = text.search(/\s/),
      name = space < 0 ? text : text.slice(0, space),
      rest = space < 0 ? "" : text.slice(space).trim();
    if (["format", "hikaye", "baslik", "surum", "oyuncu", "baslangic"].includes(name)) {
      if (!rest) throw Error("@" + name + " bir değer ister.");
      if (Object.hasOwn(head, name) && head[name] !== rest) throw Error("@" + name + " dosyalar arasında çelişiyor.");
      head[name] = rest;
      if (name === "format" && Number(rest) !== FORMAT) throw Error("Desteklenmeyen format sürümü: " + rest);
      if (name === "baslangic") ref("scene", rest, (v) => (pack.story.start = v));
      return;
    }
    const { head: id, attrs } = fields(rest);
    if (name === "npc-diyalog") {
      known(attrs, []);
      const [npc, node] = id.split(/\s+/);
      if (!node) throw Error("Yazım: @npc-diyalog npc_id dugum_id");
      ref("type", npc, (v) => {
        if (library.types[v].role !== "npc") return issues.push(issue("error", null, 0, "@" + name, v + " bir NPC değil."));
        pack.world.npcs[v] = node;
      });
      return void ref("node", node, (v) => {
        for (const k of Object.keys(pack.world.npcs)) if (pack.world.npcs[k] === node) pack.world.npcs[k] = v;
      });
    }
    if (name === "harita-bos") {
      known(attrs, []);
      return void ref("map", id, (v) => pack.world.empty.push(v));
    }
    if (name === "kapi") {
      known(attrs, ["kosul"]);
      const [map, target] = id.split(/\s+/);
      if (!target || !attrs.kosul) throw Error("Yazım: @kapi harita hedef_harita | kosul: bayrak");
      const door = { map, target, requires: condition(attrs.kosul) };
      ref("map", map, (v) => (door.map = v));
      ref("map", target, (v) => (door.target = v));
      return void pack.world.doors.push(door);
    }
    if (name === "konusmaci") {
      known(attrs, ["ad", "yan", "bakis", "portre"]);
      const s = { name: unescape(attrs.ad ?? id), side: sides[attrs.yan] ?? attrs.yan ?? "left" };
      s.facing = sides[attrs.bakis] ?? attrs.bakis ?? (s.side === "left" ? "right" : "left");
      if (attrs.portre) s.portrait = unescape(attrs.portre);
      extra(s, attrs);
      return void define("speakers", id, s);
    }
    if (name === "deger") {
      const [key, v] = id.split(/\s+/);
      define("values", key, number(v));
      return;
    }
    if (name === "gorev" || name === "gorev-tanim") {
      known(attrs, ["ad", "odul-altin", "odul-ruh"]);
      // "@gorev id" alone starts a quest defined elsewhere.
      if (name === "gorev" && !Object.keys(attrs).length) return command("gorev-baslat " + id);
      const q = { name: unescape(attrs.ad ?? id), stages: [] };
      for (const [key, field] of [["odul-altin", "gold"], ["odul-ruh", "reward"]])
        if (attrs[key] !== undefined) q[field] = attrs[key][0] === "$" ? attrs[key] : number(attrs[key]);
      if (q.gold === undefined && q.reward === undefined) q.reward = 0;
      extra(q, attrs);
      quest = define("quests", id, q);
      where.quest = { file, line, raw };
      if (name === "gorev") command("gorev-baslat " + id);
      return;
    }
    if (name === "sinematik-tanim") {
      known(attrs, ["bayrak", "gorsel", "sure", "kaydirma", "yakinlik", "not", "yazi", "ses"]);
      movie = define("movies", id, {});
      if (attrs.bayrak) movie.flag = unescape(attrs.bayrak);
      shotFields(movie, attrs);
      extra(movie, attrs);
      return;
    }
    command(text);
  }

  function command(text) {
    if (!scene) throw Error("Komut bir sahne (== ad) içinde olmalı.");
    closeChain();
    const space = text.search(/\s/),
      name = space < 0 ? text : text.slice(0, space);
    let rest = space < 0 ? "" : text.slice(space).trim();
    const steps = scene.value.steps;
    // Friendly forms that expand to engine commands.
    if (name === "yol") return command("harita " + rest);
    if (name === "bekle") {
      const word = rest.split(/[\s|]/)[0].replace(/_(olduruldu|öldürüldü)$/, "");
      if (word === "dusmanlar" || word === "boss") {
        const tag = word === "boss" ? "boss" : "dusman";
        // A scripted boss fight already waits by itself.
        if (word === "boss" && scene.fought && !scene.tags.has("boss")) return;
        if (!scene.tags.has(tag)) throw Error("Bu sahnede beklenecek " + word + " çağrılmadı.");
        const at = rest.indexOf("|");
        return command("bekle-oldur " + tag + (at < 0 ? "" : " " + rest.slice(at)));
      }
    }
    if (name === "dusman" || name === "boss" || name === "npc") {
      const { head: type, attrs } = fields(rest);
      known(attrs, ["x", "y", "etiket", "adet", "kosul"]);
      const count = attrs.adet === undefined ? 1 : number(attrs.adet);
      if (!Number.isInteger(count) || count < 1 || count > 30) throw Error("adet 1–30 arası olmalı.");
      const x = attrs.x === undefined ? 700 : number(attrs.x),
        y = attrs.y === undefined ? 460 : number(attrs.y),
        tag = attrs.etiket ?? (name === "boss" ? "boss" : name === "npc" ? "npc" : "dusman");
      const full = meta.encounters?.[type] ?? meta.encounters?.[type.replace(/^boss\./, "")];
      if (name === "boss" && full) {
        scene.fought = true;
        steps.push(track({ do: "encounter", map: full, ...(attrs.kosul && { if: parseCondition(attrs.kosul) }) }));
        return;
      }
      scene.tags.add(tag);
      for (let i = 0; i < count; i++)
        steps.push(track({ do: "spawn", type, x: x + i * 90, y, tag, ...(attrs.kosul && { if: parseCondition(attrs.kosul) }) }));
      return;
    }
    const c = parseCommand(text);
    if (c.do === "waitKill") c.tag ??= "dusman";
    if (c.do === "title") c.text ??= "";
    if (c.do === "ending") c.title ??= head.baslik ?? c.id;
    if (c.do === "encounter") scene.fought = true;
    steps.push(track(c));
  }

  for (const source of files) {
    file = source.name;
    reset();
    const lines = source.text.replace(/^\uFEFF/, "").split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      line = i + 1;
      raw = "";
      const text = lines[i].trim();
      if (!text || text.startsWith("#") || text.startsWith("//")) continue;
      raw = text.split(/\s/)[0];
      try {
        if (text.startsWith("==")) {
          reset();
          const { head: id, attrs } = fields(text.slice(2).trim());
          known(attrs, ["ad", "bolum"]);
          const value = define("scenes", id, { name: unescape(attrs.ad ?? id), steps: [] });
          if (attrs.bolum) value.chapter = unescape(attrs.bolum);
          extra(value, attrs);
          scene = { id, value, tags: new Set() };
          where.scenes[id] = { file, line, raw: "== " + id };
          auto = 1;
        } else if (text.startsWith("::")) {
          reset();
          block = text.slice(2).trim();
          auto = 2;
        } else if (text.startsWith("@")) {
          quest = movie = null;
          atLine(text.slice(1));
        } else if (text.startsWith("- asama:")) {
          if (!quest) throw Error("- asama: yalnız @gorev altında yazılır.");
          addStage(text.slice(8).trim());
        } else if (text.startsWith("- kare:")) {
          if (!movie) throw Error("- kare: yalnız @sinematik-tanim altında yazılır.");
          addShot(text.slice(7).trim());
        } else if (text.startsWith(">")) choiceLine(text.slice(1).trim());
        else if (text.startsWith("*")) dialogueLine("anlatici: " + text.slice(1).trim());
        else if (text.startsWith("devam:")) {
          if (!scene) throw Error("devam: yalnız sahne içinde yazılır.");
          closeChain();
          ref("scene", (scene.value.next = text.slice(6).trim()), ((s) => (v) => (s.next = v))(scene.value));
        } else if (text.startsWith("etki:")) {
          if (!chain) throw Error("etki: bir repliğin altına yazılır.");
          (pack.nodes[chain].do ??= []).push(...effects(text.slice(5)));
        } else if (/^(~|[a-z_][\w.\-]*)\s*:/i.test(text)) dialogueLine(text);
        else throw Error("Anlaşılamayan satır. Replik için: konusmaci: metin");
      } catch (e) {
        error(e.message);
      }
    }
  }

  // --- references ---------------------------------------------------------------
  const tables = {
    node: () => ({ ...library.nodes, ...pack.nodes }),
    movie: () => ({ ...library.movies, ...pack.movies }),
    quest: () => ({ ...library.quests, ...pack.quests }),
    value: () => ({ ...library.values, ...pack.values }),
    map: () => library.maps,
    type: () => library.types,
    item: () => library.items,
    scene: () => pack.scenes,
    speaker: speakers,
  };
  const names = { node: "diyalog düğümü", movie: "sinematik", quest: "görev", value: "değer", map: "harita", type: "karakter/düşman", item: "eşya", scene: "sahne", speaker: "konuşmacı" };
  const resolve = (kind, id) => {
    const all = tables[kind]() || {};
    if (Object.hasOwn(all, id)) return id;
    const alias = meta.aliases?.[id];
    if (alias && Object.hasOwn(all, alias)) return alias;
    const short = String(id).replace(prefixes, "");
    return Object.hasOwn(all, short) ? short : null;
  };
  const flags = new Set();
  const collect = (c) => c?.do === "flag" && flags.add(c.set);
  Object.values(pack.scenes).forEach((s) => s.steps.forEach(collect));
  for (const n of [...Object.values(library.nodes || {}), ...Object.values(pack.nodes)]) {
    (n.do || []).forEach(collect);
    for (const c of n.choices || []) {
      if (c.flag) flags.add(c.flag);
      (c.do || []).forEach(collect);
    }
  }
  for (const m of Object.values(tables.movie())) if (m.flag) flags.add(m.flag);
  for (const id of Object.keys(pack.quests)) flags.add(id);

  for (const r of refs) {
    ({ file, line, raw } = r);
    const warn = (reason) => issues.push(issue("warning", file, line, raw, reason));
    if (r.kind === "flag") {
      if (!flags.has(r.id) && !r.id.startsWith("seen.") && !r.id.startsWith("ending."))
        warn("Bu bayrak hikâyede hiç kurulmuyor: " + r.id);
    } else if (r.kind === "music") {
      if (meta.music && !meta.music.includes(r.id)) warn("Müzik bulunamadı, sessiz geçilecek: " + r.id);
    } else if (r.kind === "encounter") {
      const id = resolve("map", r.id);
      if (!id || !library.maps[id].encounter) error(r.id + " bir boss savaşı haritası değil.");
      else r.apply(id);
    } else if (r.kind === "target") {
      const scene = resolve("scene", r.id),
        node = resolve("node", r.id);
      if (scene) r.extra.goto = scene;
      else if (node) r.extra.next = node;
      else error("Hedef sahne ya da düğüm yok: " + r.id);
    } else {
      const id = resolve(r.kind, r.id);
      if (id === null) error(names[r.kind] + " bulunamadı: " + r.id);
      else {
        r.apply?.(id);
        const spawn = r.kind === "map" && r.extra?.spawn;
        if (spawn && !Object.hasOwn(library.maps[id].spawns, spawn))
          error("Başlangıç noktası yok: " + spawn + " (" + Object.keys(library.maps[id].spawns).join(", ") + ")");
      }
    }
  }
  raw = "";
  file = files[0]?.name;
  line = 0;
  for (const name of ["format", "hikaye", "baslik", "baslangic"])
    if (!head[name]) error("Başlıkta @" + name + " eksik.");
  if (!issues.some((i) => i.level === "error"))
    for (const g of graph(pack)) {
      const at = where.scenes[g.scene] ?? {};
      issues.push(issue(g.level, at.file, at.line, at.raw, g.reason));
    }
  return {
    pack,
    head,
    errors: issues.filter((i) => i.level === "error"),
    warnings: issues.filter((i) => i.level === "warning"),
  };
}
