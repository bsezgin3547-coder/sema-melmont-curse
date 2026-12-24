// Writes docs/HIKAYE_ASSET_LISTESI.md from the story packs, so the list never drifts.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fill } from "../engine/condition.js";

const dir = new URL("../game/packs/", import.meta.url);
const packs = readdirSync(dir)
  .filter((f) => f.startsWith("story.") && f.endsWith(".json"))
  .sort()
  .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")));
const core = packs.find((p) => p.id === "story.core");
const out = [];
const add = (...lines) => out.push(...lines);
const uniq = (list) => [...new Set(list.filter(Boolean))].sort();
const code = (list) => (list.length ? list.map((x) => "`" + x + "`").join(", ") : "—");
const names = (text) => uniq(["Sema", "Sera"].map((name) => fill({ name }, text ?? "")));
const cell = (t) => (t ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

add(
  "# Hikâye asset ihtiyaç listesi",
  "",
  "`node tools/story_assets.js` ile hikâye paketlerinden üretilir; elle düzenleme. Buradaki kimlikler veride kullanılan kimliklerdir; dosya hazır olunca aynı kimlikle eklenir, akış değişmez. Eksik dosya oyunu durdurmaz.",
  "",
  "## Portre ifade havuzu",
  "",
  "Aşağıdaki bölümlerde yalnız veride geçen portreler listelenir. Önerilen tam havuz:",
  "",
  "- Sema/Sera: normal, neşeli, öfkeli, alaycı, bıkkın, ciddi, şaşkın, üzgün",
  "- Arnin: normal, neşeli, üzgün, meraklı, şaşkın, korkmuş, endişeli, öfkeli",
  "",
);

for (const p of packs) {
  const nodes = Object.entries(p.nodes ?? {});
  const scenes = Object.values(p.scenes ?? {});
  const maps = Object.entries(p.maps ?? {});
  const movies = Object.entries(p.movies ?? {});
  const steps = scenes.flatMap((s) => s.steps);
  const chapter = scenes[0]?.chapter ?? (p.id === "story.han" ? "Ortak · hanlar" : "Ortak · çekirdek");
  add(`## ${chapter} (\`${p.id}\`)`, "");

  if (maps.length) {
    add("### Haritalar", "", "| Kimlik | Ad | Ortam sesi | Nesne görselleri |", "|---|---|---|---|");
    for (const [id, m] of maps)
      add(`| \`${id}\` | ${cell(m.name)} | ${code(uniq([m.ambient]))} | ${code(uniq((m.props ?? []).map((x) => x.image)))} |`);
    add("");
  }

  const portraits = uniq(nodes.map(([, n]) => n.portrait).flatMap((x) => names(x)));
  const music = uniq([...steps.filter((c) => c.do === "music").map((c) => c.id), ...maps.map(([, m]) => m.music)]);
  const bosses = uniq(steps.filter((c) => c.do === "spawn").map((c) => c.type));
  const creatures = uniq(maps.flatMap(([, m]) => (m.entities ?? []).map((e) => e[0])));
  if (nodes.length || scenes.length)
    add(
      `- **Portreler:** ${code(portraits)}`,
      `- **Müzik:** ${code(music)}`,
      `- **Boss / özel karşılaşma:** ${code(bosses)}`,
      `- **Harita varlıkları:** ${code(creatures)}`,
      "",
    );

  if (movies.length) {
    add("### Sinematikler", "", "| Sinematik | Görsel | Ses | Sahne notu |", "|---|---|---|---|");
    for (const [id, m] of movies)
      for (const f of m.frames ?? [m])
        add(`| \`${id}\` | \`${f.image ?? id}\` | ${code(names(f.audio).filter(Boolean))} | ${cell(f.note || f.textTr)} |`);
    const near = new Set();
    for (const s of scenes)
      if (s.steps.some((c) => c.do === "movie"))
        for (const c of s.steps)
          for (const id of [c.node, ...(c.pool ?? [])])
            for (const x of names(p.nodes?.[id]?.portrait)) if (x) near.add(x);
    add("", `Sinematik içeren sahnelerde kullanılan portreler: ${code([...near].sort())}`, "");
  }

  const voice = [];
  for (const [, n] of nodes) {
    if (n.audio && n.textTr)
      for (const name of ["Sema", "Sera"]) {
        const id = fill({ name }, n.audio);
        if (!voice.some((v) => v[0] === id))
          voice.push([id, fill({ name }, n.speaker), fill({ name }, n.textTr), fill({ name }, n.textJa)]);
      }
    for (const c of n.choices ?? [])
      if (c.audio)
        for (const id of names(c.audio))
          if (!voice.some((v) => v[0] === id)) {
            const name = id.endsWith("sera") ? "Sera" : "Sema";
            voice.push([id, name + " (seçenek)", fill({ name }, c.text), fill({ name }, c.textJa)]);
          }
  }
  if (voice.length) {
    add(`### Ses replikleri (${voice.length})`, "", "| Kimlik | Konuşan | Türkçe altyazı | Japonca (taslak) |", "|---|---|---|---|");
    for (const v of voice) add("| `" + v[0] + "` | " + v.slice(1).map(cell).join(" | ") + " |");
    add("");
  }
}
add("## Geçici boss tanımları", "", "| Kimlik | Ad |", "|---|---|");
for (const [id, t] of Object.entries(core.types)) add(`| \`${id}\` | ${cell(t.name)} |`);
add("");
writeFileSync(new URL("../docs/HIKAYE_ASSET_LISTESI.md", import.meta.url), out.join("\n"));
console.log("lines", out.length);
