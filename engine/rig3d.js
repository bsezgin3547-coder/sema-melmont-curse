// Live 3D characters ("rig3d"): playback state, events and anchors. Three.js is only the
// picture: it loads on first use, and physics, AI and combat never depend on it.
import { play, advance } from "./animation.js";

let view, loading;
export const ready3d = () =>
  (loading ??= import("./rig3d-view.js").then(
    (m) => (view = m),
    (e) => console.warn("3D görüntüleyici yüklenemedi", e),
  ));

// Loads and warms the given rigs before they are needed. Settles even when a model is
// missing: the game then carries on with its placeholder boxes.
export const preload3d = (data, ids) =>
  ready3d().then(() => view && Promise.all(ids.map((id) => view.preload(id, data.rig3d[id]))));

export function play3d(data, actor, name, { hold = true, fade } = {}) {
  const rig = data.rig3d[actor.rig3d],
    clip = rig.clips[name];
  if (!clip) return false;
  const a = (actor.anim3d ??= { speed: 1 }),
    total = fade ?? rig.crossfade ?? 0;
  // Restarting the same clip is a hard cut; only a change of clip is blended.
  a.fade = a.name && a.name !== name && total > 0 ? { name: a.name, time: a.time, left: total, total } : null;
  play(a, clip);
  a.name = name;
  a.hold = hold;
  // "Stay on the last pose" belongs to the playback that asked for it, not to the actor.
  delete a.next;
  return true;
}
function state(data, actor) {
  if (!actor.anim3d) play3d(data, actor, data.rig3d[actor.rig3d].states.idle, { hold: false });
  return actor.anim3d;
}
export function advance3d(data, actor, dt, emit = () => {}) {
  const rig = data.rig3d[actor.rig3d],
    states = actor.states3d ?? rig.states, // a boss phase may swap its stance clips
    a = state(data, actor),
    wanted = Math.abs(actor.vx) > 1 ? states.move : states.idle;
  if (!a.hold && a.name !== wanted) play3d(data, actor, wanted, { hold: false });
  const step = dt * a.speed,
    name = a.name;
  advance(a, step, (e) => emit({ ...e, clip: name }));
  if (a.fade) {
    a.fade.time += step;
    if ((a.fade.left -= dt) <= 0) a.fade = null;
  }
  const clip = rig.clips[a.name];
  if (!clip.loop && a.next !== false && a.time >= clip.duration && clip.next)
    play3d(data, actor, clip.next, { hold: clip.next !== states.idle });
}
// The clips to blend right now, as plain data.
export function poses(rig, a) {
  const at = (name, time, weight) => {
    const c = rig.clips[name];
    return { name, time: c.loop ? time % c.duration : Math.min(time, c.duration), weight };
  };
  if (!a.fade) return [at(a.name, a.time, 1)];
  const old = a.fade.left / a.fade.total;
  return [at(a.name, a.time, 1 - old), at(a.fade.name, a.fade.time, old)];
}
// Mesh nodes (e.g. a thrown weapon) that are not drawn: by the running clip, or by the actor.
export const hidden3d = (rig, actor, clip) => [...(rig.clips[clip].hide ?? []), ...(actor.hidden3d ?? [])];
// World position of a named anchor, or null until the model is loaded.
export function anchor3d(data, actor, name) {
  const rig = data.rig3d[actor.rig3d],
    at = view?.anchor(actor.rig3d, rig, poses(rig, state(data, actor)), name);
  if (!at) return null;
  const n = actor.size ?? 1;
  return [actor.x + at[0] * n * actor.face, actor.y + at[1] * n];
}
// Draws in the actor's local space (feet at 0,0, facing right), like the 2D rigs.
// False while loading or after a failed load, so the caller shows its placeholder box.
export function draw3d(c, actor, data) {
  const rig = data.rig3d?.[actor.rig3d];
  if (!rig) return false;
  if (!view) {
    ready3d();
    return false;
  }
  const a = state(data, actor);
  return view.draw(c, actor.rig3d, rig, poses(rig, a), hidden3d(rig, actor, a.name));
}

export function checkRig3d(all, check) {
  const num = Number.isFinite,
    positive = (n) => num(n) && n > 0;
  for (const [id, r] of Object.entries(all)) {
    check(typeof r.model === "string" && /^assets\/[\w./-]+\.glb$/.test(r.model) && !r.model.includes(".."), id + ".model");
    check(positive(r.pixelsPerMeter) && positive(r.view?.width) && positive(r.view?.height) && num(r.view?.below), id + ".view");
    check(num(r.camera?.azimuth) && num(r.camera?.elevation) && num(r.yaw ?? 0) && num(r.ground ?? 0), id + ".camera");
    check(num(r.crossfade ?? 0) && r.states?.idle && r.states?.move, id + ".states");
    for (const name of Object.values(r.states)) check(Object.hasOwn(r.clips, name), id + ".states " + name);
    for (const [name, clip] of Object.entries(r.clips)) {
      check(positive(clip.duration) && Array.isArray(clip.events), id + "." + name);
      check(!clip.next || Object.hasOwn(r.clips, clip.next), id + "." + name + ".next");
      let last = 0;
      const seen = new Set();
      for (const e of clip.events) {
        check(
          e.id && !seen.has(e.id) && e.kind === "marker" && num(e.time) && e.time >= last && e.time <= clip.duration &&
            (!e.anchor || Object.hasOwn(r.anchors ?? {}, e.anchor)),
          id + "." + name + ".events",
        );
        seen.add(e.id);
        last = e.time;
      }
    }
  }
}
