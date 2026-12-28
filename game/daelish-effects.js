// Daelish's spells drawn with plain canvas shapes: no extra assets. A hazard that is
// still warning shows only its mark on the floor.
const colors = {
  wave: "#a12cd0",
  orb: "#b05cff",
  chain: "#8a5cc8",
  column: "#ff3b57",
  nova: "#ff2a2a",
  fog: "#7bbf4a",
  needle: "#e0527a",
  axe: "#9fd8e8",
  hand: "#c9b6ff",
  sky: "#ffb04a",
  wolf: "#8fb8ff",
  crescent: "#ff8aa8",
};

function ellipse(c, x, y, rx, ry) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, 2 * Math.PI);
  c.fill();
}

export function drawHazard(c, h, floor, clock) {
  const color = colors[h.type] ?? "#ffffff",
    { x, y } = h,
    w = h.radius ? 2 * h.radius : h.w,
    tall = h.h,
    dir = Math.sign(h.vx) || h.dir || 1;
  c.save();
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 2;
  if (h.left > 0) {
    c.globalAlpha = 0.35 + 0.3 * Math.sin(clock * 16);
    if (h.vx) {
      // A runner is announced at the wall or hand it comes from.
      c.fillRect(Math.max(0, x - 6) - (dir < 0 ? 24 : 0), floor - 4, 30, 4);
      ellipse(c, x + dir * 6, y - tall / 2, 7, tall / 2);
    } else {
      c.fillRect(x - w / 2, floor - 5, w, 5);
      if (h.radius) {
        c.beginPath();
        c.arc(x, floor, h.radius, Math.PI, 2 * Math.PI);
        c.stroke();
        c.globalAlpha *= 0.3;
        c.fill();
      } else if (tall > 80) {
        c.globalAlpha *= 0.3;
        c.fillRect(x - w / 2, floor - tall, w, tall);
      }
    }
    c.restore();
    return;
  }
  const fade = Math.min(1, (h.life - h.age) * 4);
  c.globalAlpha = 0.85 * Math.max(0, fade);
  if (h.type === "fog")
    for (let i = 0; i < 9; i++) {
      c.globalAlpha = 0.28 * Math.max(0, fade);
      ellipse(c, x - w / 2 + ((i + 0.5) * w) / 9, y - 18 - 8 * Math.sin(clock * 3 + i), 22, 20 + 8 * (i % 3));
    }
  else if (h.type === "orb") {
    ellipse(c, x, y - tall / 2, w / 2, tall / 2);
    c.fillStyle = "#1a0426";
    ellipse(c, x, y - tall / 2, w / 4, tall / 4);
  } else if (h.type === "column" || h.type === "sky") {
    c.fillRect(x - w / 2, floor - tall, w, tall);
    c.fillStyle = "#fff2e8";
    c.fillRect(x - w / 6, floor - tall, w / 3, tall);
  } else if (h.type === "nova") {
    // Saydam dolgu: patlamanın içinde kalan karakterler görünür kalsın.
    const alpha = c.globalAlpha;
    c.beginPath();
    c.arc(x, floor, h.radius * Math.min(1, 0.4 + h.age * 5), Math.PI, 2 * Math.PI);
    c.globalAlpha = alpha * 0.4;
    c.fill();
    c.globalAlpha = alpha;
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 4;
    c.stroke();
  } else if (h.type === "chain") {
    // The flail's chain, lengthened by dark magic.
    for (let i = 0; i <= 14; i++) ellipse(c, x - (dir * w) / 2 + (dir * w * i) / 14, floor - 52 + (44 * i * i) / 196, 7, 4);
    ellipse(c, x + (dir * w) / 2, floor - 12, 14, 14);
  } else if (h.type === "needle") {
    c.beginPath();
    c.moveTo(x, floor);
    c.lineTo(x - 5, floor - tall);
    c.lineTo(x + 5, floor - tall);
    c.fill();
  } else if (h.type === "axe") {
    c.translate(x, y - tall / 2);
    c.rotate(clock * 14 * dir);
    c.fillRect(-2, -tall / 2, 4, tall);
    ellipse(c, 8, -tall / 2 + 8, 11, 9);
  } else if (h.type === "hand") {
    // Fingers bursting from the floor.
    const rise = Math.min(1, h.age * 9) * tall;
    for (let i = -2; i <= 2; i++) c.fillRect(x + i * (w / 5) - 6, floor - rise * (1 - Math.abs(i) * 0.14), 12, rise * (1 - Math.abs(i) * 0.14));
    ellipse(c, x, floor, w / 2, 14);
  } else if (h.type === "wolf") {
    ellipse(c, x, y - tall * 0.55, w / 2, tall * 0.3);
    ellipse(c, x + dir * w * 0.45, y - tall * 0.75, 12, 10);
    for (let i = 0; i < 4; i++) c.fillRect(x - w * 0.34 + i * w * 0.22 + 4 * Math.sin(clock * 22 + i * 2), y - tall * 0.4, 5, tall * 0.4);
    c.globalAlpha *= 0.35;
    ellipse(c, x - dir * w * 0.6, y - tall * 0.55, w * 0.4, tall * 0.2);
  } else if (h.type === "crescent") {
    c.lineWidth = 7;
    c.beginPath();
    c.arc(x - dir * tall / 2, y - tall / 2, tall / 2, dir > 0 ? -1.2 : Math.PI - 1.2, dir > 0 ? 1.2 : Math.PI + 1.2);
    c.stroke();
  } else {
    // A wave running along the floor.
    c.beginPath();
    c.moveTo(x - w / 2, floor);
    c.quadraticCurveTo(x + (dir * w) / 2, floor - tall * 1.7, x + w / 2, floor);
    c.fill();
  }
  c.restore();
}

// Red and black smoke with souls leaking out, in the boss's local space (feet at 0,0).
export function drawAura(c, clock) {
  c.save();
  const glow = c.createRadialGradient(0, -60, 8, 0, -60, 90);
  glow.addColorStop(0, "#7a0810b0");
  glow.addColorStop(0.6, "#1a000470");
  glow.addColorStop(1, "#00000000");
  c.fillStyle = glow;
  c.fillRect(-90, -150, 180, 180);
  c.fillStyle = "#aef5dc";
  for (let i = 0; i < 6; i++) {
    const t = (clock * 0.55 + i / 6) % 1;
    c.globalAlpha = 0.7 * (1 - t);
    ellipse(c, 34 * Math.sin(i * 2.4 + t * 3), -30 - t * 120, 3, 6);
  }
  c.restore();
}
