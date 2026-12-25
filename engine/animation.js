import { assetUrl } from "./url.js";
import { drawPivot } from "./pivot-rig.js";
import { body } from "./core.js";
export function entity(data, type, x, y) {
  let t = data.types[type];
  // `size` enlarges a rigged actor: body and hurtbox here, art and attacks where they are used.
  const n = t.size ?? 1;
  return {
    ...structuredClone(t),
    ...(t.hurtbox && { hurtbox: t.hurtbox.map((v) => v * n) }),
    ...body(x, y, t.w && t.w * n, t.h && t.h * n),
    type,
    origin: x,
    max: t.hp,
    cool: 0,
    immune: 0,
    bound: 0,
    phase: 1,
    state: "idle",
    age: 0,
    combo: 1,
  };
}
export function play(p, clip) {
  p.clip = clip;
  p.time = 0;
  p.started = false;
  p.hidden = new Set();
}
export const duration = (c) => c.duration ?? c.frames.length / c.fps;
// A keyed channel is a constant or a flat [time, value, ...] list. null hides the part.
export function channel(keys, time) {
  if (!Array.isArray(keys)) return keys;
  let i = 0;
  while (i + 2 < keys.length && keys[i + 2] <= time) i += 2;
  let [t0, v0, t1, v1] = keys.slice(i, i + 4);
  if (t1 === undefined || time <= t0 || v0 === null || v1 === null) return v0;
  return v0 + ((v1 - v0) * (time - t0)) / (t1 - t0);
}
export function sampleTracks(rig, clip, time) {
  const t = clip.loop ? time % clip.duration : Math.min(time, clip.duration),
    result = {};
  for (let b of rig.bones) {
    const track = clip.tracks[b.id];
    const [x, y, a] = track ? track.map((k) => channel(k, t)) : b.transform;
    if (x !== null) result[b.id] = { x, y, a: (a * Math.PI) / 180 };
  }
  return result;
}
export function advance(p, dt, emit) {
  let c = p.clip;
  if (!c) return;
  let len = duration(c),
    end = p.time + dt * (c.speed ?? 1);
  for (
    let n = Math.floor(p.time / len);
    n <= Math.floor(end / len) && (n === 0 || c.loop);
    n++
  ) {
    for (let e of c.events) {
      let t = n * len + e.time;
      if ((!p.started || t > p.time) && t <= end) {
        if (e.kind === "hidePart") p.hidden.add(e.slot);
        else if (e.kind === "showPart") p.hidden.delete(e.slot);
        else emit(e);
      }
    }
  }
  p.started = true;
  p.time = c.loop ? end : Math.min(len, end);
}
export function pose(bones, frame) {
  let result = {};
  for (let b of bones) {
    let parent = b.parent ? result[b.parent] : { x: 0, y: 0, a: 0 };
    if (!parent || Object.hasOwn(result, b.id))
      throw Error("Kemik sırası / döngü");
    let [x, y, a] = frame[b.id] ?? b.transform;
    result[b.id] = {
      x: parent.x + x * Math.cos(parent.a) - y * Math.sin(parent.a),
      y: parent.y + x * Math.sin(parent.a) + y * Math.cos(parent.a),
      a: parent.a + (a * Math.PI) / 180,
    };
  }
  return result;
}
// Pose sampling has no event side effects. Baked tracks store world-space
// bone transforms relative to the entity, unlike local joint keyframes.
export function sampleRig(rig, frame, time) {
  if (frame.baked)
    return Object.fromEntries(
      Object.entries(frame.baked).map(([k, [x, y, a]]) => [
        k,
        { x, y, a: (a * Math.PI) / 180 },
      ]),
    );
  let local = { ...frame.pose };
  for (let wave of rig.waves || []) {
    let bone = rig.bones.find((b) => b.id === wave.bone);
    let v = [...(local[wave.bone] || bone.transform)];
    v[wave.axis] += Math.sin(time * wave.hz * 2 * Math.PI) * wave.amount;
    local[wave.bone] = v;
  }
  return pose(rig.bones, local);
}
const tints = new WeakMap();
function tinted(mask, color) {
  let cache = tints.get(mask);
  if (!cache) {
    cache = new Map();
    tints.set(mask, cache);
  }
  if (cache.has(color)) return cache.get(color);
  let layer = document.createElement("canvas");
  layer.width = mask.width;
  layer.height = mask.height;
  let ctx = layer.getContext("2d");
  ctx.drawImage(mask, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, mask.width, mask.height);
  cache.set(color, layer);
  return layer;
}
export function visual(c, p, data, media, mode, runFps) {
  // Locomotion artwork is sampled independently of the combat event timeline.
  if (mode === "auto") mode = p.idleClip ? "sprite" : (p.brain || p.clip?.pivotTracks) ? "rig" : "box";
  if (mode === "box") return false;
  const locomotion = mode === "sprite" && p.runClip;
  const running = locomotion && p.runTime > 0;
  const clip = locomotion
    ? data.clips[running ? p.runClip : p.idleClip]
    : p.clip || data.clips[p.idleClip] || data.clips.idle;
  if (!clip) return false;
  if (clip.pivotTracks) {
    const rig = data.rigs[clip.rig];
    const base = c.getTransform().scale(clip.scale).translate(-rig.canvas[0] / 2, -rig.groundY);
    return drawPivot(c, rig, clip, p.time ?? p.age, media, base);
  }
  if (clip.tracks) return mode !== "box" && drawTracks(c, p, data, media, clip);
  const time = locomotion ? p.runTime || 0 : p.clip ? p.time : p.age;
  const index = Math.floor(time * (running ? runFps ?? clip.fps : clip.fps));
  let f =
    clip.frames[
      clip.loop
        ? index % clip.frames.length
        : Math.min(index, clip.frames.length - 1)
    ];
  if (mode === "sprite") {
    let im = media[f.image || clip.image];
    if (
      !im ||
      im.width < f.rect[0] + f.rect[2] ||
      im.height < f.rect[1] + f.rect[3]
    )
      return false;
    c.save();
    let pivot = f.pivot || f.foot;
    c.translate(
      (pivot[0] - f.foot[0]) * clip.scale,
      (pivot[1] - f.foot[1]) * clip.scale,
    );
    c.rotate(((f.rotation || 0) * Math.PI) / 180);
    c.drawImage(
      im,
      ...f.rect,
      -pivot[0] * clip.scale,
      -pivot[1] * clip.scale,
      f.rect[2] * clip.scale,
      f.rect[3] * clip.scale,
    );
    c.restore();
    return true;
  }
  if (mode !== "rig") return false;
  let rig = data.rigs?.[p.rig] || data.rig,
    b = sampleRig(rig, f, p.clip ? p.time : p.age);
  let parts = rig.parts.map((a) => ({
    ...a,
    ...a.variants?.[p.parts?.[a.slot]],
  }));
  if (parts.some((s) => !media[s.image] || !b[s.bone])) return false;
  for (let s of parts.sort((a, b) => a.z - b.z)) {
    if (p.hidden?.has(s.slot)) continue;
    let t = b[s.bone];
    c.save();
    c.translate(t.x, t.y);
    c.rotate(t.a);
    if (s.scale) c.scale(...s.scale);
    c.drawImage(
      media[s.image],
      ...s.rect,
      -s.pivot[0],
      -s.pivot[1],
      s.rect[2],
      s.rect[3],
    );
    if (media[s.colorMask] && s.tint)
      c.drawImage(
        tinted(media[s.colorMask], s.tint),
        ...s.rect,
        -s.pivot[0],
        -s.pivot[1],
        s.rect[2],
        s.rect[3],
      );
    c.restore();
  }
  return true;
}
function drawTracks(c, p, data, media, clip) {
  const rig = data.rigs?.[clip.rig];
  if (!rig || (p.rig && p.rig !== clip.rig)) return false;
  const chosen = rig.parts.map((a) => ({ ...a, ...a.variants?.[p.parts?.[a.slot]] }));
  if (chosen.some((s) => !media[s.image])) return false;
  const bones = sampleTracks(rig, clip, p.time || 0);
  c.save();
  if (clip.clipGround !== undefined) {
    c.beginPath();
    c.rect(-2000, -2000, 4000, 2000 + clip.clipGround);
    c.clip();
  }
  for (let s of chosen.sort((a, b) => a.z - b.z)) {
    const t = bones[s.bone];
    if (!t || p.off?.includes(s.slot) || p.hidden?.has(s.slot) || clip.hide?.includes(s.slot))
      continue;
    c.save();
    c.translate(t.x, t.y);
    c.rotate(t.a);
    if (s.scale) c.scale(...s.scale);
    c.drawImage(media[s.image], ...s.rect, -s.pivot[0], -s.pivot[1], s.rect[2], s.rect[3]);
    c.restore();
  }
  c.restore();
  return true;
}
export async function loadMedia(list) {
  let media = Object.create(null);
  await Promise.all(
    list
      .filter((a) => a.type === "image")
      .map(async (a) => {
        let im = new Image();
        im.src = assetUrl(a.path);
        try {
          await im.decode();
          media[a.id] = im;
        } catch {
          console.warn("Eksik görsel", a.id);
        }
      }),
  );
  return media;
}
