export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export class Clock {
  rest = 0;
  dropped = 0;
  constructor(step = 1 / 60) {
    this.step = step;
  }
  advance(dt, update, paused = false) {
    if (paused) {
      this.rest = 0;
      return;
    }
    this.dropped += Math.max(0, dt - 0.2);
    this.rest += Math.min(0.2, dt);
    while (this.rest + 1e-10 >= this.step) {
      this.rest -= this.step;
      if (update(this.step) === false) {
        this.rest = 0;
        break;
      }
    }
  }
}
export class Camera {
  zoom = 2.1;
  width = 960;
  shake = 0;
  follow(p, m, dt) {
    let limit = m.width - this.width / this.zoom;
    this.x = limit < 0 ? limit / 2 : clamp(p.x - this.width / (2 * this.zoom), 0, limit);
    const height = 540 / this.zoom;
    this.y = clamp(p.y - height * 0.72, 0, Math.max(0, 540 - height));
    this.shake = Math.max(0, this.shake - dt * 45);
    this.offset = this.shake * Math.sin(this.shake * 4);
  }
  world(x, y) {
    return [(x - this.offset) / this.zoom + this.x, y / this.zoom + this.y];
  }
  apply(c) {
    c.translate(this.offset, 0);
    c.scale(this.zoom, this.zoom);
    c.translate(-this.x, -this.y);
  }
}
export function body(x, y, w = 32, h = 60) {
  return { x, y, w, h, vx: 0, vy: 0, ground: false, face: 1, jumps: 0 };
}
export const inside = (x, y, [l, t, w, h]) =>
  x >= l && x <= l + w && y >= t && y <= t + h;
export function rect(p) {
  let [dx, dy, w, h] = p.hurtbox ?? [-p.w / 2, -p.h, p.w, p.h];
  return [p.x + (p.face === -1 ? -dx - w : dx), p.y + dy, w, h];
}
export function overlap([x, y, w, h], [l, t, a, b]) {
  return x + w >= l && x <= l + a && y + h >= t && y <= t + b;
}
// Sweep each axis from the feet to the nearest blocking edge.
export function move(p, m, dt, g) {
  p.vy += g * dt;
  let r = p.w / 2,
    x = clamp(p.x + p.vx * dt, r, m.width - r),
    y = p.y + p.vy * dt;
  for (let [l, t, w, h] of m.solid) {
    if (p.y <= t || p.y - p.h >= t + h) continue;
    // A ramp that meets this upper corner supports the feet during approach.
    if (
      m.slopes.some(
        ([x1, y1, x2, y2]) =>
          (x2 === l &&
            y2 === t &&
            p.x <= l &&
            p.x >= x1 &&
            p.y <= y1 + ((y2 - y1) * (p.x - x1)) / (x2 - x1) + 0.01) ||
          (x1 === l + w &&
            y1 === t &&
            p.x >= x1 &&
            p.x <= x2 &&
            p.y <= y1 + ((y2 - y1) * (p.x - x1)) / (x2 - x1) + 0.01),
      )
    )
      continue;
    if (p.x + r <= l) x = Math.min(x, l - r);
    if (p.x - r >= l + w) x = Math.max(x, l + w + r);
  }
  if (x !== p.x + p.vx * dt) p.vx = 0;
  let floor = Infinity;
  for (let [l, t, w, h] of [...m.solid, ...m.oneWay]) {
    if (x + r <= l || x - r >= l + w) continue;
    if (p.y <= t) floor = Math.min(floor, t);
    else if (h && p.y - p.h >= t + h && y - p.h < t + h) {
      y = t + h + p.h;
      p.vy = 0;
    }
  }
  for (let [l, a, b, z] of m.slopes) {
    if (x < l || x > b) continue;
    let height = (u) => a + ((z - a) * (u - l)) / (b - l);
    if (p.y <= height(clamp(p.x, l, b)) + 0.01) {
      floor = Math.min(floor, height(x));
      if (p.ground && p.vy >= 0 && Math.abs(p.y - height(p.x)) < 0.1)
        y = Math.max(y, height(x));
    }
  }
  p.x = x;
  p.ground = y >= floor && p.vy >= 0;
  if (p.ground) {
    y = floor;
    p.vy = 0;
    p.jumps = 0;
  }
  p.y = y;
}
