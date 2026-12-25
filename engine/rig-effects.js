// Procedural effects from the supplied animation reference. Coordinates are in rig space.
export function drawMotionEffects(g, clip, time, M, sample) {
  for (const e of clip.effects || []) {
    g.save();
    g.setTransform(M);
    if (e.type === "shock") {
      const u = (time - e.t) / e.life;
      if (u >= 0 && u < 1) {
        g.globalAlpha = 1 - u;
        g.strokeStyle = "#d8c9a8";
        g.lineWidth = 16 * (1 - u) + 2;
        g.beginPath();
        g.ellipse(
          e.x,
          e.y,
          e.radius * (0.2 + u),
          e.radius * 0.18 * (0.2 + u),
          0,
          0,
          7,
        );
        g.stroke();
        g.fillStyle = "#b8a888";
        for (let i = 0; i < 22; i++) {
          g.beginPath();
          g.arc(
            e.x + (rnd(i) - 0.5) * 2 * e.radius * (0.3 + u),
            e.y - rnd(i + 40) * 170 * Math.sin(Math.PI * u),
            4 + rnd(i + 9) * 9 * (1 - u),
            0,
            7,
          );
          g.fill();
        }
      }
    }
    if (e.type === "trail" && time > e.t && time < e.end + 0.12) {
      let prev = null;
      for (let i = 0; i < 14; i++) {
        const tt = time - i * 0.012;
        if (tt < e.t || tt > e.end) {
          prev = null;
          continue;
        }
        const q = sample(tt)[e.bone].matrix.transformPoint(
          new DOMPoint(...e.point),
        );
        if (prev) {
          g.globalAlpha = 0.6 * (1 - i / 14);
          g.strokeStyle = "#efe6d2";
          g.lineCap = "butt";
          g.lineWidth = 60 * (1 - i / 14);
          g.beginPath();
          g.moveTo(prev.x, prev.y);
          g.lineTo(q.x, q.y);
          g.stroke();
        }
        prev = q;
      }
    }
    g.restore();
  }
}
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export function drawSurfaceEffects(g, A, t, pose, M, pass) {
  (A.effects || []).forEach((e, n) => {
    const age = t - e.t;
    if (
      age < 0 ||
      (e.type === "pool") !== (pass === "pool") ||
      e.type === "shock" ||
      e.type === "trail"
    )
      return;
    g.save();
    g.setTransform(M);
    const at = () =>
      pose[e.bone].matrix.transformPoint(new DOMPoint(...e.point));
    const dot = (x, y, r, a) => {
      if (A.groundY && y > A.groundY) return;
      g.globalAlpha = Math.max(0, a);
      g.fillStyle = "#5c070d";
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
    if (e.type === "pool") {
      const k =
        Math.min(1, age / 0.3) * Math.max(0, Math.min(1, (e.end - t) / 0.3));
      g.globalAlpha = 0.85 * k;
      g.fillStyle = "#22050a";
      g.beginPath();
      g.ellipse(e.x, e.y, e.radius * k, 20 * k, 0, 0, 7);
      g.fill();
    }
    if (e.type === "burst") {
      const q = at();
      for (let i = 0; i < e.count; i++) {
        const s = n * 97 + i,
          u = age / (e.life * (0.5 + rnd(s) * 0.5));
        if (u > 1) continue;
        const d = ((e.angle + (rnd(s + 1) - 0.5) * e.spread) * Math.PI) / 180,
          v = e.speed * (0.3 + rnd(s + 2) * 0.7);
        dot(
          q.x + Math.cos(d) * v * age,
          q.y + Math.sin(d) * v * age + 0.5 * e.gravity * age * age,
          1.5 + rnd(s + 3) * 4,
          1 - u * u,
        );
      }
    }
    if (e.type === "drip" && t <= e.end) {
      const q = at();
      for (
        let i = Math.max(0, Math.floor((age - e.life) * e.rate));
        i < age * e.rate;
        i++
      ) {
        const d = age - i / e.rate;
        if (d < 0 || d > e.life) continue;
        dot(
          q.x + (rnd(n + i) - 0.5) * 14,
          q.y + 0.5 * e.gravity * d * d,
          2 + rnd(i + 5) * 2,
          1 - d / e.life,
        );
      }
    }
    if (e.type === "wound" && (e.end === undefined || t < e.end)) {
      const q = at(),
        o = e.bone === "body" ? 1 : pose[e.bone].opacity;
      for (let i = 0; i < 9; i++)
        dot(
          q.x + (rnd(n * 9 + i) - 0.5) * e.radius,
          q.y + (rnd(n * 7 + i) - 0.5) * e.radius * 1.7,
          e.radius * (0.2 + rnd(i + n) * 0.3),
          0.95 * o,
        );
    }
    g.restore();
  });
}
