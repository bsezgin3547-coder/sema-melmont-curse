// Converts the legacy "parts + 24 fps tracks" rig packages into engine rig packs.
// Usage: node tools/convert-rig.js <scale> <rigId>=<dir>/<rig.json> ...
import fs from "node:fs";
import { basename, dirname } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const round = (v) => Math.round(v * 1000) / 1000;
const HIDDEN = 4500; // legacy marker: x = 9000 means "do not draw"
const LEGACY_FPS = 24;

// Drops keys that linear interpolation reproduces within the tolerance.
export function reduce(keys, tolerance = 0.02) {
  if (keys.every(([, v]) => v === keys[0][1])) return keys[0][1];
  const keep = [keys[0]];
  let anchor = 0;
  for (let i = 2; i < keys.length; i++) {
    const [t0, v0] = keys[anchor],
      [t1, v1] = keys[i];
    const fits = keys.slice(anchor + 1, i).every(([t, v]) =>
      v === null || v0 === null || v1 === null
        ? v === v0 && v === v1
        : Math.abs(v - (v0 + ((v1 - v0) * (t - t0)) / (t1 - t0))) <= tolerance,
    );
    if (!fits) {
      anchor = i - 1;
      keep.push(keys[anchor]);
    }
  }
  keep.push(keys.at(-1));
  return keep.flat();
}

function pngSize(buffer) {
  if (buffer.toString("ascii", 1, 4) !== "PNG") throw Error("PNG değil");
  return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
}

export function convert(source, rigId, k, images) {
  const [fx, fy] = source.feetCenter;
  const bones = [],
    parts = [],
    groups = {};
  const channels = (p) => [
    (d) => (p.rest.x + d > HIDDEN ? null : round((p.pivot[0] + d - fx) * k)),
    (d) => round((p.pivot[1] + d - fy) * k),
    (d) => round(p.rest.rot + d),
  ];
  for (const p of source.parts) {
    const [ch0, ch1, ch2] = channels(p);
    bones.push({ id: p.id, transform: [ch0(0) ?? 0, ch1(0), ch2(0)] });
    const { image, size } = images(p);
    const s = p.rest.scale ?? 1;
    const part = {
      image,
      bone: p.id,
      slot: p.id,
      rect: [0, 0, ...size],
      pivot: [round((p.pivot[0] - p.rest.x) / s), round((p.pivot[1] - p.rest.y) / s)],
      scale: [round(s * k * 1000) / 1000, round(s * k * 1000) / 1000],
      z: p.z,
    };
    if (p.group) (groups[p.group] ??= []).push(part);
    else parts.push(part);
  }
  // Equipment groups become one slot with data-selectable variants.
  for (const [slot, list] of Object.entries(groups))
    parts.push({
      ...list[0],
      slot,
      variants: Object.fromEntries(
        list.map(({ slot: _, ...v }) => [v.bone, v]),
      ),
    });
  const scaled = ["radius", "distance", "on_dx", "arka_dx"];
  const clips = {};
  for (const [name, a] of Object.entries(source.animations)) {
    const tracks = {};
    for (const p of source.parts) {
      const track = a.tracks?.[p.id];
      if (!track) continue;
      const out = ["x", "y", "rot"].map((key, i) => {
        if (!track[key]?.length) return undefined;
        const map = channels(p)[i];
        return reduce(track[key].map(([t, v]) => [round(t), map(v)]));
      });
      if (out.some((v) => v !== undefined))
        tracks[p.id] = out.map((v, i) =>
          v === undefined ? bones.find((b) => b.id === p.id).transform[i] : v,
        );
    }
    const events = (a.events || [])
      .map((e, index) => {
        const data = {};
        for (const [key, v] of Object.entries(e)) {
          if (["t", "type"].includes(key)) continue;
          if (["x", "x1", "x2"].includes(key)) data[key] = round((v - fx) * k);
          else if (["y", "groundY"].includes(key)) data[key] = round((v - fy) * k);
          else if (scaled.includes(key)) data[key] = round(v * k);
          else if (key === "vx") data[key] = round(v * k);
          else data[key] = v;
        }
        const base = {
          id: e.type + "." + index,
          time: round(Math.min(e.t, a.dur - 0.001)),
        };
        if (e.type === "hit") {
          const r = data.radius;
          return { ...base, kind: "hit", ...data, rect: [round(data.x - r), round(data.y - r), round(2 * r), round(2 * r)] };
        }
        return { ...base, ...data, kind: "effect", name: e.type };
      })
      .sort((x, y) => x.time - y.time);
    const clip = {
      rig: rigId,
      duration: a.dur,
      fps: LEGACY_FPS,
      scale: 1,
      loop: !!a.loop,
      tracks,
      events,
    };
    if (a.moveSpeed) clip.moveSpeed = round(a.moveSpeed * k);
    if (a.rootMove) clip.rootMove = round(a.rootMove * k);
    if (a.clipGround) clip.clipGround = round(4 * k);
    // Built-in acid drawings are replaced by engine projectiles while spitting.
    if (events.some((e) => /^spit_/.test(e.name)))
      clip.hide = (source.effectParts || []).filter((id) => /^(asit|top|iz|golet|patlama)/.test(id));
    clips[rigId + "." + name] = clip;
  }
  const rig = { bones, parts };
  if (source.severable) rig.severable = source.severable;
  return { rig, clips };
}

// Pivot packages use a shared artboard and per-channel easing.
function convertPivot(source, directory, rigId, worldScale, image) {
  const parts = source.parts.map(({file, scale, sx = 1, ...part}) => {
    const { image: id, size } = image({ img: file });
    return { ...part, image: id, rect: [0, 0, ...size], pivot: [0, 0], scale: [scale * sx, scale] };
  });
  const bones = source.bones.map(b => ({ ...b, transform: [0, 0, 0] }));
  const rig = { ...source, bones, parts, worldScale, previewRig: true };
  const clips = {};
  for (const file of fs.readdirSync(directory + "/animations").filter(f => f.endsWith(".json"))) {
    const { tracks: pivotTracks, eventTimes, ...clip } = JSON.parse(fs.readFileSync(directory + "/animations/" + file));
    const events = Object.entries(eventTimes || {}).map(([id, time]) => ({id, time, kind: "marker"}))
      .sort((a, b) => a.time - b.time);
    clips[rigId + "." + clip.name] = { ...clip, pivotTracks, events, rig: rigId, fps: 60, scale: worldScale };
  }
  return { rig, clips };
}

export function build(sourceDir, rigFile, rigId, scale, seen = new Map()) {
  const source = JSON.parse(fs.readFileSync(sourceDir + "/" + rigFile));
  const out = "assets/enemies";
  fs.mkdirSync(out, { recursive: true });
  fs.mkdirSync("game/packs", { recursive: true });
  const loadImage = (p) => {
    if (!/^[a-zA-Z0-9_/-]+\.png$/.test(p.img) || p.img.includes(".."))
      throw Error("Geçersiz parça yolu " + p.img);
    const bytes = fs.readFileSync(sourceDir + "/" + p.img);
    const hash = createHash("sha256").update(bytes).digest("hex");
    if (!seen.has(hash)) {
      const id = "en." + rigId + "." + p.img.split("/").at(-1).toLowerCase().replace(".png", "");
      fs.writeFileSync(out + "/" + id + ".png", bytes);
      seen.set(hash, id);
    }
    return { image: seen.get(hash), size: pngSize(bytes) };
  };
  const { rig, clips } = source.bones && source.drawOrder
    ? convertPivot(source, sourceDir, rigId, scale, loadImage)
    : convert(source, rigId, scale, loadImage);
  const id = "rig." + rigId;
  fs.writeFileSync(
    "game/packs/" + id + ".json",
    JSON.stringify({ schemaVersion: 1, id, type: "pack", rigs: { [rigId]: rig }, clips }) + "\n",
  );
  return seen;
}

// Rigs converted in one run share identical images.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [scale, ...sources] = process.argv.slice(2);
  if (!(Number(scale) > 0) || !sources.length)
    throw Error("Kullanım: <ölçek> <kimlik>=<klasör>/<rig.json> ...");
  const seen = new Map();
  for (const source of sources) {
    const [id, path] = source.split("=");
    build(dirname(path), basename(path), id, Number(scale), seen);
  }
}
