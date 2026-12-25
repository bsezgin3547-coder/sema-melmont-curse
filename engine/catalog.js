// The content catalog a story writer (human or AI) reads. Built from the records themselves,
// so a new boss or map shows up without editing anything here.
import { mechanics } from "./features.js";
import { table } from "./dsl/syntax.js";
import { encounterInfo } from "./encounters.js";

export function contentList(data, meta = {}) {
  const status = (id, t) =>
    meta.status?.[id] ??
    (t.brain || t.idleClip || t.rig ? "tamam" : "geçici: yer tutucu kutu görseli, temel davranış");
  const about = (id, t) => meta.descriptions?.[id] ?? t.name ?? id;
  const arenas = encounterInfo(data.maps).encounters;
  const types = Object.entries(data.types).map(([id, t]) => ({
    id,
    role: t.role,
    group: t.role !== "enemy" ? t.role : /^boss(\.|$)/.test(id) || t.phases ? "boss" : "enemy",
    text: about(id, t),
    info: "can " + t.hp + (t.damage ? ", hasar " + t.damage : ""),
    status: status(id, t),
  }));
  const encounters = Object.entries(arenas).map(([id, map]) => ({
    id,
    group: "boss",
    text: about(id, {}),
    info: "arena " + map + ", can " + data.maps[map]?.encounter?.bossHP,
    status: status(id, { rig: true }),
  }));
  const maps = Object.entries(data.maps).map(([id, m]) => ({
    id,
    text: meta.descriptions?.[id] ?? m.name ?? id,
    spawns: Object.keys(m.spawns),
    doors: m.doors.map((d) => d.target),
    people: m.entities.map((e) => e[0]),
    ride: !!(m.ride || m.travel),
    status: meta.status?.[id] ?? "tamam (zemin ve geçitler; arka plan görseli olmayabilir)",
  }));
  return { types: [...encounters, ...types.filter((t) => !arenas[t.id])], maps };
}

export function catalog(data, meta = {}, assets = []) {
  const { types, maps } = contentList(data, meta),
    out = ["İÇERİK KATALOĞU — Ghost Engine", "Bu dosya motor kayıtlarından otomatik üretilir.", ""];
  const section = (title, rows) => {
    out.push("== " + title + " ==", ...(rows.length ? rows : ["(yok)"]), "");
  };
  const group = (g) => types.filter((t) => t.group === g).map((t) => `${t.id} — ${t.text} [${t.info}] <${t.status}>`);
  section("OYNANABİLİR KARAKTERLER (@oyuncu)", group("player").map((r) => {
    const alias = Object.entries(meta.aliases ?? {}).find(([, id]) => r.startsWith(id + " "));
    return alias ? "character." + alias[0] + " (" + alias[1] + ")" + r.slice(alias[1].length) : r;
  }));
  section("BOSSLAR (@boss)", group("boss"));
  section("DÜŞMANLAR (@dusman)", group("enemy"));
  section("NPC'LER (@npc, @bekle-konus)", group("npc"));
  section(
    "HARİTALAR (@harita)",
    maps.map(
      (m) =>
        `${m.id} — ${m.text}; noktalar: ${m.spawns.join(", ")}` +
        (m.doors.length ? "; kapılar: " + m.doors.join(", ") : "") +
        (m.people.length ? "; içindekiler: " + m.people.join(", ") : "") +
        (m.ride ? "; yolculuk sahnesi (oyuncu yürüyemez)" : ""),
    ),
  );
  section("EŞYALAR (@esya)", Object.entries(data.items).map(([id, a]) => `${id} — ${a.name}${a.slot ? " (kuşanılır: " + a.slot + ")" : ""}`));
  section("YETENEKLER (perk ağacı)", Object.entries(data.perks).map(([id, a]) => `${id} — ${a.name}${a.requires ? " (gerekli: " + a.requires + ")" : ""}`));
  section("MEKANİKLER", [
    ...Object.entries(mechanics).map(([id, m]) => `${id} — ${m.name}${m.needs ? " (gerekli: " + m.needs.join(", ") + ")" : ""} <tamam>`),
    "adrenaline — Adrenalin <henüz uygulanmadı>",
  ]);
  section("MÜZİKLER (@muzik)", assets.filter((a) => a.type === "music").map((a) => a.id));
  const speakers = Object.entries(data.speakers ?? {});
  section("HAZIR KONUŞMACILAR", ["anlatici — anlatıcı", ...speakers.filter(([id]) => id !== "note").map(([id, s]) => `${id} — ${s.name}${s.portrait ? " (portre: " + s.portrait + ")" : ""}`)]);
  section("PORTRE GÖRSELLERİ", assets.filter((a) => a.type === "image" && a.id.startsWith("portrait.")).map((a) => a.id));
  section("HAZIR SİNEMATİKLER (@sinematik)", Object.keys(data.movies ?? {}));
  section("HİKÂYE KOMUTLARI", [...Object.keys(table), "bayrak-sil", "boss", "dusman", "npc", "yol", "gorev", "gorev-tanim", "sinematik-tanim", "konusmaci", "deger", "npc-diyalog", "kapi", "harita-bos"].filter((v, i, a) => a.indexOf(v) === i).map((k) => "@" + k));
  return out.join("\n");
}
