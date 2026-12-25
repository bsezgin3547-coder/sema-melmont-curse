// Story sections of content packs -> TXT. compile(exportStory(x)) gives back the same records.
import { escape, formatCommand, formatCondition, FORMAT } from "./syntax.js";
import { defaults, narrator } from "./compile.js";

const side = { left: "sol", right: "sag" };
const data = (rest) => (Object.keys(rest).length ? ["veri: " + JSON.stringify(rest)] : []);
const line = (head, attrs) => [head, ...attrs].join(" | ");

// story = { scenes, nodes, quests, movies, speakers, values }; speakers = every known speaker.
export function exportStory(story, { id, title, start, player, speakers = story.speakers } = {}) {
  const out = [
    "# " + (title ?? id) + " — motorun dışa aktardığı hikâye",
    "@format " + FORMAT,
    "@hikaye " + id,
    "@baslik " + (title ?? id),
    ...(player ? ["@oyuncu " + player] : []),
    "@baslangic " + start,
  ];
  for (const [key, v] of Object.entries(story.values || {})) out.push("@deger " + key + " " + v);
  const world = story.world ?? {};
  for (const id of world.empty ?? []) out.push("@harita-bos " + id);
  for (const d of world.doors ?? []) out.push("@kapi " + d.map + " " + d.target + " | kosul: " + formatCondition(d.requires));
  for (const [npc, node] of Object.entries(world.npcs ?? {})) out.push("@npc-diyalog " + npc + " " + node);
  for (const [key, s] of Object.entries(story.speakers || {})) {
    const { name, side: at, facing, portrait, ...rest } = s;
    out.push(
      line("@konusmaci " + key, [
        "ad: " + escape(name),
        "yan: " + (side[at] ?? at),
        "bakis: " + (side[facing] ?? facing),
        ...(portrait ? ["portre: " + escape(portrait)] : []),
        ...data(rest),
      ]),
    );
  }
  for (const [key, q] of Object.entries(story.quests || {})) {
    const { name, stages, gold, reward, ...rest } = q;
    out.push(
      "",
      line("@gorev-tanim " + key, [
        "ad: " + escape(name),
        ...(gold !== undefined ? ["odul-altin: " + gold] : []),
        ...(reward !== undefined ? ["odul-ruh: " + reward] : []),
        ...data(rest),
      ]),
    );
    for (const stage of stages) {
      const { kind, target, amount, label, requires, ...more } = stage;
      out.push(
        line("- asama: " + kind + " " + target + " " + amount, [
          "yazi: " + escape(label ?? ""),
          ...(requires !== undefined ? ["kosul: " + formatCondition(requires)] : []),
          ...data(more),
        ]),
      );
    }
  }
  const shot = (f) => {
    const { image, note, textTr, audio, seconds, pan, zoom, ...rest } = f,
      attrs = [];
    for (const [key, v] of [["gorsel", image], ["sure", seconds], ["kaydirma", pan], ["yakinlik", zoom], ["not", note], ["yazi", textTr], ["ses", audio]])
      if (v !== undefined) attrs.push(key + ": " + escape(v));
    return { attrs, rest };
  };
  for (const [key, m] of Object.entries(story.movies || {})) {
    const { flag, frames, ...own } = m,
      { attrs, rest } = shot(own);
    out.push("", line("@sinematik-tanim " + key, [...(flag ? ["bayrak: " + flag] : []), ...attrs, ...data(rest)]));
    for (const f of frames || []) {
      const { id: frame, ...body } = f,
        { attrs, rest } = shot(body);
      out.push(line("- kare: " + escape(frame ?? ""), [...attrs, ...data(rest)]));
    }
  }

  let chapter;
  for (const [key, scene] of Object.entries(story.scenes || {})) {
    const { name, chapter: own, steps, next, ...rest } = scene;
    if (own !== chapter) out.push("", "# " + (chapter = own));
    out.push(
      "",
      line("== " + key, [...(name !== undefined ? ["ad: " + escape(name)] : []), ...(own !== undefined ? ["bolum: " + escape(own)] : []), ...data(rest)]),
    );
    for (const c of steps) out.push("@" + formatCommand(c));
    if (next) out.push("devam: " + next);
  }

  out.push("", "# ---- Diyaloglar ----");
  const nodes = story.nodes || {},
    incoming = {};
  for (const n of Object.values(nodes)) if (n.next) incoming[n.next] = (incoming[n.next] || 0) + 1;
  const done = new Set();
  // A straight run of lines shares one block; everything else starts its own.
  const follows = (id) => {
    const n = nodes[id];
    return n.next && nodes[n.next] && !n.choices && incoming[n.next] === 1 ? n.next : null;
  };
  const chained = new Set(Object.keys(nodes).map(follows).filter(Boolean));
  const write = (id, first) => {
    const n = nodes[id];
    done.add(id);
    const { speaker, speakerId, textTr, textJa, audio, emotion, portrait, side: at, facing, next, else: other, if: cond, do: effects, choices, ...rest } = n;
    const def = speakerId !== undefined ? speakers?.[speakerId] : null,
      token = def ? (speakerId === narrator ? "anlatici" : speakerId) : "~",
      base = defaults(speakerId, def, id, emotion ?? "normal"),
      attrs = first ? [] : ["id: " + id];
    for (const [k, v, field, map] of [["ad", speaker, "speaker"], ["duygu", emotion, "emotion"], ["portre", portrait, "portrait"], ["yan", at, "side", side], ["bakis", facing, "facing", side], ["ja", textJa, "textJa"], ["ses", audio, "audio"]]) {
      if (v === base[field]) continue;
      if (v === undefined) attrs.push(k + ": yok");
      else attrs.push(k + ": " + (map?.[v] ?? escape(v)));
    }
    if (!def && speakerId !== undefined) rest.speakerId = speakerId;
    if (cond !== undefined) attrs.push("kosul: " + formatCondition(cond));
    if (other) attrs.push("degilse: " + other);
    const tail = follows(id);
    if (next && !tail) attrs.push("sonraki: " + next);
    out.push(line(token + ": " + escape(textTr), [...attrs, ...data(rest)]));
    if (effects) out.push("etki: " + effects.map(formatCommand).join(" ; "));
    for (const c of choices || []) {
      const { text, next, goto, requires, do: does, tone, audio, textJa, flag, accept, movie, ...more } = c;
      out.push(
        line("> " + escape(text), [
          ...(goto || next ? ["git: " + (goto ?? next)] : ["git: -"]),
          ...(requires !== undefined ? ["kosul: " + formatCondition(requires)] : []),
          ...(does ? ["etki: " + does.map(formatCommand).join(" ; ").replaceAll("|", "\\|")] : []),
          ...[["ton", tone], ["ses", audio], ["ja", textJa], ["bayrak", flag], ["kabul", accept], ["sinematik", movie]]
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => k + ": " + escape(v)),
          ...data(more),
        ]),
      );
    }
    if (tail) write(tail, false);
  };
  for (const id of [...Object.keys(nodes).filter((k) => !chained.has(k)), ...Object.keys(nodes)])
    if (!done.has(id)) {
      out.push("", ":: " + id);
      write(id, true);
    }
  return out.join("\n") + "\n";
}
