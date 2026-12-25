import { drawMotionEffects, drawSurfaceEffects } from "./rig-effects.js";
// Shared-artboard rigs transform points around the original artwork pivots.
export const easing = {
  linear: (t) => t,
  step: () => 0,
  inCubic: (t) => t ** 3,
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutCubic: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2),
  inOutSine: (t) => (1 - Math.cos(Math.PI * t)) / 2,
};

export function sampleKeys(keys, time, clip) {
  const i = keys.findLastIndex((k) => k.t <= time + 1e-9);
  if (!clip.loop && (i < 0 || i === keys.length - 1))
    return keys[Math.max(0, i)].v;
  const a = keys.at(i),
    b = keys[(i + 1) % keys.length];
  const start = a.t - (i < 0 ? clip.duration : 0);
  const end = b.t + (i === keys.length - 1 ? clip.duration : 0);
  const u = Math.min(1, Math.max(0, (time - start) / (end - start || 1)));
  return a.v + (b.v - a.v) * easing[a.ease](u);
}

export function pivotPose(rig, clip, elapsed) {
  const time = clip.loop
    ? elapsed % clip.duration
    : Math.min(elapsed, clip.duration);
  const state = {};
  for (const bone of rig.bones) {
    const values = {
      x: 0,
      y: 0,
      rotation: 0,
      flip: 1,
      opacity: bone.opacity ?? 1,
      front: 0,
    };
    for (const [channel, keys] of Object.entries(
      clip.pivotTracks[bone.id] || {},
    ))
      values[channel] = sampleKeys(keys, time, clip);
    const parent = state[bone.parent],
      [x, y] = bone.pivot,
      axis = bone.flipAxis || 0;
    const local = new DOMMatrix()
      .translate(values.x, values.y)
      .translate(x, y)
      .rotate(values.rotation)
      .rotate(axis)
      .scale(1, values.flip)
      .rotate(-axis)
      .translate(-x, -y);
    state[bone.id] = {
      matrix: parent ? parent.matrix.multiply(local) : local,
      opacity: values.opacity * (parent?.opacity ?? 1),
      front: parent?.front || values.front,
    };
  }
  return state;
}

export function worldAnchor(rig, pose, name, placement) {
  const {
    bone,
    point: [x, y],
  } = rig.anchors[name];
  return placement.multiply(pose[bone].matrix).transformPoint({ x, y });
}

export function drawPivot(ctx, rig, clip, time, media, placement, afterPart, onlyPart) {
  const pose = pivotPose(rig, clip, time);
  ctx.save();
  ctx.setTransform(placement);
  function crop(left, bottom) {
    ctx.beginPath();
    ctx.rect(left, -6000, 12000, bottom + 6000);
    ctx.clip();
  }
  crop(clip.clipMinX ?? -6000, clip.groundClip ?? 6000);
  const elapsed = clip.loop
    ? time % clip.duration
    : Math.min(time, clip.duration);
  if (clip.effects)
    drawSurfaceEffects(ctx, clip, elapsed, pose, placement, "pool");
  let drawn = false;
  for (const front of [false, true])
    for (const part of rig.parts) {
      const bone = pose[part.bone];
      if (Boolean(bone.front) !== front || (onlyPart && part.id !== onlyPart)) continue;
      if (
        media[part.image] &&
        bone.opacity > 0.01 &&
        !clip.hideBones?.includes(part.bone)
      ) {
        ctx.save();
        if (front && clip.groundY !== undefined) crop(-6000, clip.groundY);
        ctx.setTransform(
          placement
            .multiply(bone.matrix)
            .translate(part.x, part.y)
            .rotate(part.rotation)
            .scale(...part.scale),
        );
        ctx.globalAlpha *= bone.opacity;
        ctx.drawImage(media[part.image], 0, 0);
        ctx.restore();
        drawn = true;
      }
      afterPart?.(part.id, pose);
    }
  if (clip.effects)
    drawSurfaceEffects(ctx, clip, elapsed, pose, placement, "blood");
  ctx.restore();
  if (clip.effects)
    drawMotionEffects(ctx, clip, elapsed, placement, (t) =>
      pivotPose(rig, clip, t),
    );
  return drawn;
}
