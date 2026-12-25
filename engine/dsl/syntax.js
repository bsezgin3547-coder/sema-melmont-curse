// Text forms shared by the story compiler and the exporter. Nothing here is ever evaluated.
export const FORMAT = 1;

export const escape = (v) =>
  String(v).replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll("|", "\\|").replaceAll(";", "\\;");
export const unescape = (v) => v.replace(/\\(.)/g, (_, c) => (c === "n" ? "\n" : c));

// Splits on a separator that is not escaped. Parts stay escaped.
export function split(text, sep) {
  const out = [];
  let part = "";
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\" && i + 1 < text.length) part += text[i] + text[++i];
    else if (text[i] === sep) {
      out.push(part);
      part = "";
    } else part += text[i];
  }
  out.push(part);
  return out;
}

// "head | key: value | flag" -> { head, attrs }. A "veri:" value is raw JSON and ends the line.
export function fields(text) {
  const data = /\|\s*veri:\s*(\{.*\})\s*$/.exec(text);
  if (data) text = text.slice(0, data.index);
  const [head, ...rest] = split(text, "|"),
    attrs = {};
  for (const part of rest) {
    if (!part.trim()) continue;
    const colon = part.indexOf(":"),
      key = (colon < 0 ? part : part.slice(0, colon)).trim();
    if (Object.hasOwn(attrs, key)) throw Error("Alan iki kez yazılmış: " + key);
    attrs[key] = colon < 0 ? null : part.slice(colon + 1).trim();
  }
  if (data) attrs.veri = data[1];
  return { head: head.trim(), attrs };
}

const atom = /^(altin|x)>=(.+)$/,
  compare = /^([a-z_][\w.-]*?)(>=|<=|!=|=|>|<)(-?\d+(?:\.\d+)?)$/i;
const words = { değil: "degil", "&&": "ve", "||": "veya" };

export function parseCondition(text) {
  const tokens = (text.match(/\(|\)|,|[^\s(),]+/g) || []).map((t) => words[t] ?? t);
  let i = 0;
  const next = () => tokens[i++],
    peek = () => tokens[i];
  const fail = () => {
    throw Error("Geçersiz koşul: " + text);
  };
  const or = () => {
    const list = [and()];
    while (peek() === "veya") next(), list.push(and());
    return list.length > 1 ? { any: list } : list[0];
  };
  const and = () => {
    const list = [unary()];
    while (peek() === "ve") next(), list.push(unary());
    return list.length > 1 ? { all: list } : list[0];
  };
  const unary = () => {
    const t = next();
    if (t === undefined || [")", ",", "ve", "veya"].includes(t)) fail();
    if (t === "degil") return { not: unary() };
    if (t === "(") {
      const inner = or();
      if (next() !== ")") fail();
      return inner;
    }
    if ((t === "hepsi" || t === "herhangi") && peek() === "(") {
      next();
      const list = [];
      while (peek() !== ")") {
        list.push(or());
        if (peek() === ",") next();
        else if (peek() !== ")") fail();
      }
      next();
      return { [t === "hepsi" ? "all" : "any"]: list };
    }
    let m = atom.exec(t);
    if (m) {
      const v = m[2][0] === "$" ? m[2] : Number(m[2]);
      if (typeof v === "number" && !Number.isFinite(v)) fail();
      return m[1] === "altin" ? { gold: v } : { x: v };
    }
    if (t.startsWith("harita:")) return { at: t.slice(7) };
    if (t.startsWith("gorev:")) return { quest: t.slice(6) };
    if ((m = compare.exec(t))) return { var: [m[1], m[2], Number(m[3])] };
    if (!/^[\p{L}_][\p{L}\p{N}_.\-]*$/u.test(t)) fail();
    return t;
  };
  const result = or();
  if (i < tokens.length) fail();
  return result;
}

export function formatCondition(c, inner = false) {
  if (typeof c === "string") return c;
  const wrap = (s) => (inner ? "(" + s + ")" : s);
  if (c.not !== undefined) return "degil " + formatCondition(c.not, true);
  for (const [key, joiner, name] of [["all", " ve ", "hepsi"], ["any", " veya ", "herhangi"]])
    if (c[key]) {
      if (c[key].length < 2) return name + "(" + c[key].map((x) => formatCondition(x)).join(", ") + ")";
      return wrap(c[key].map((x) => formatCondition(x, true)).join(joiner));
    }
  if (c.gold !== undefined) return "altin>=" + c.gold;
  if (c.x !== undefined) return "x>=" + c.x;
  if (c.at !== undefined) return "harita:" + c.at;
  if (c.quest !== undefined) return "gorev:" + c.quest;
  if (c.var) return c.var.join("");
  throw Error("Yazılamayan koşul: " + JSON.stringify(c));
}

// Story commands. main = the value before the first "|"; keys = attribute -> data field.
// Types: s text, n number (or $value), b boolean, l list.
export const table = {
  konus: { do: "say", main: ["node", "s"] },
  sirayla: { do: "once", main: ["pool", "l"] },
  sinematik: { do: "movie", main: ["id", "s"] },
  "baslik-ekrani": { do: "title", main: ["text", "s"], keys: { alt: ["sub", "s"], sure: ["seconds", "n"], siyah: ["black", "b"] } },
  "bekle-sure": { do: "pause", main: ["seconds", "n"] },
  harita: { do: "map", main: ["id", "s"], keys: { nokta: ["spawn", "s"] } },
  dusman: { do: "spawn", main: ["type", "s"], keys: { x: ["x", "n"], y: ["y", "n"], etiket: ["tag", "s"] } },
  "bekle-oldur": { do: "waitKill", main: ["tag", "s"], keys: { yazi: ["label", "s"], yenilirsen: ["lose", "s"] } },
  "bekle-konus": { do: "interact", main: ["actor", "s"], keys: { yazi: ["label", "s"] } },
  bekle: { do: "wait", main: ["if", "c"], keys: { yazi: ["label", "s"] } },
  "gorev-baslat": { do: "quest", main: ["id", "s"] },
  bayrak: { do: "flag", main: ["set", "s"] },
  odul: { do: "give", keys: { altin: ["gold", "n"], ruh: ["souls", "n"] } },
  al: { do: "take", keys: { altin: ["gold", "n"] } },
  kese: { do: "purse", keys: { altin: ["gold", "n"], ruh: ["souls", "n"] } },
  hasar: { do: "damage", main: ["amount", "n"], keys: { oran: ["ratio", "n"] } },
  iyilestir: { do: "heal" },
  muzik: { do: "music", main: ["id", "s"] },
  git: { do: "goto", main: ["scene", "s"] },
  son: { do: "ending", main: ["id", "s"], keys: { baslik: ["title", "s"] } },
  esya: { do: "item", main: ["id", "s"], keys: { adet: ["count", "n"] } },
  sayi: { do: "var" },
  "boss-savasi": { do: "encounter", main: ["map", "s"] },
};

export const readValue = (raw, type) => {
  if (type === "c") return parseCondition(raw);
  const v = unescape(raw);
  if (type === "n") {
    if (v[0] === "$") return v;
    const n = Number(v);
    if (v === "" || !Number.isFinite(n)) throw Error("Sayı bekleniyor: " + v);
    return n;
  }
  if (type === "b") {
    if (v === "evet" || v === "true") return true;
    if (v === "hayır" || v === "hayir" || v === "false") return false;
    throw Error("evet ya da hayır bekleniyor: " + v);
  }
  if (type === "l") return v.split(",").map((x) => x.trim()).filter(Boolean);
  return v;
};

// One command without "@". Used for "@..." lines and for "etki:" lists.
export function parseCommand(text) {
  const { head, attrs } = fields(text.trim().replace(/^@/, "")),
    space = head.search(/\s/),
    name = space < 0 ? head : head.slice(0, space);
  let rest = space < 0 ? "" : head.slice(space).trim();
  const take = (key) => {
    const v = attrs[key];
    delete attrs[key];
    return v;
  };
  const condition = take("kosul"),
    extra = take("veri");
  let command;
  if (name === "bayrak-sil") command = { do: "flag", set: unescape(rest), value: false };
  else {
    const spec = Object.hasOwn(table, name) && table[name];
    if (!spec) throw Error("Bilinmeyen komut: @" + name);
    command = { do: spec.do };
    if (spec.do === "var") {
      const m = /^([a-z_][\w.-]*)\s+([+\-=])\s*(-?\d+(?:\.\d+)?)$/i.exec(rest);
      if (!m) throw Error("Yazım: @sayi ad +1  (veya -1, =5)");
      command.id = m[1];
      if (m[2] === "=") command.set = Number(m[3]);
      else command.add = Number(m[2] + m[3]);
      rest = "";
    }
    // "altin:500, ruh:20" may be written without "|".
    if (!spec.main && spec.keys && rest) {
      for (const pair of rest.split(",")) {
        const [key, value] = pair.split(":").map((x) => x.trim());
        attrs[key] = value;
      }
      rest = "";
    }
    if (rest) {
      if (!spec.main) throw Error("@" + name + " bu değeri almaz: " + rest);
      const [field, type] = spec.main;
      command[field] = spec.do === "music" && rest === "kapali" ? null : readValue(rest, type);
    }
    for (const [key, [field, type]] of Object.entries(spec.keys || {})) {
      const v = take(key);
      if (v !== undefined) command[field] = readValue(v ?? "evet", type);
    }
    if (spec.do === "waitKill") {
      const below = take("can-altinda"),
        down = take("oyuncu-yenilirse");
      if (below !== undefined || down !== undefined) {
        command.until = {};
        if (below !== undefined) command.until.below = readValue(below, "n");
        if (down !== undefined) command.until.playerDown = readValue(down ?? "evet", "b");
      }
    }
    if (spec.do === "flag") {
      const v = take("deger");
      if (v !== "yok") command.value = v === undefined ? true : readValue(v ?? "evet", "b");
    }
  }
  if (condition !== undefined) command.if = parseCondition(condition);
  const unknown = Object.keys(attrs);
  if (unknown.length) throw Error("Bilinmeyen alan: " + unknown.join(", "));
  if (extra) Object.assign(command, JSON.parse(extra));
  return command;
}

export function formatCommand(command) {
  const c = { ...command },
    take = (k) => {
      const v = c[k];
      delete c[k];
      return v;
    };
  const kind = take("do");
  let name = Object.keys(table).find((k) => table[k].do === kind);
  if (!name) throw Error("Yazılamayan komut: " + kind);
  const spec = table[name],
    attrs = [];
  let main = "";
  const write = (v, type) =>
    type === "c" ? formatCondition(v) : type === "l" ? v.map(escape).join(", ") : type === "b" ? (v ? "evet" : "hayır") : escape(v);
  if (kind === "var") {
    const id = take("id"),
      set = take("set"),
      add = take("add");
    main = id + " " + (set !== undefined ? "=" + set : (add < 0 ? "" : "+") + add);
  } else if (kind === "flag") {
    main = escape(take("set"));
    const v = take("value");
    if (v === false) name = "bayrak-sil";
    else if (v === undefined) attrs.push("deger: yok");
  } else if (spec.main) {
    const [field, type] = spec.main;
    if (c[field] !== undefined && c[field] !== "") {
      const v = take(field);
      main = v === null ? "kapali" : write(v, type);
    }
  }
  const named = [];
  for (const [key, [field, type]] of Object.entries(spec.keys || {}))
    if (c[field] !== undefined && c[field] !== null) named.push(key + ": " + write(take(field), type));
  // Commands without a main value read "altin:5, ruh:2", which also fits inside "etki:".
  if (!spec.main && named.length) main = named.map((a) => a.replace(": ", ":")).join(", ");
  else attrs.push(...named);
  if (kind === "waitKill" && c.until) {
    const until = take("until");
    if (until.below !== undefined) attrs.push("can-altinda: " + until.below);
    if (until.playerDown !== undefined) attrs.push(until.playerDown ? "oyuncu-yenilirse" : "oyuncu-yenilirse: hayır");
  }
  if (c.if !== undefined) attrs.push("kosul: " + formatCondition(take("if")));
  if (Object.keys(c).length) attrs.push("veri: " + JSON.stringify(c));
  return [name + (main ? " " + main : ""), ...attrs].join(" | ");
}
