export function terrain(c, m) {
  c.fillStyle = "#202039";
  c.strokeStyle = "#bb9780";
  c.lineWidth = 3;
  for (let [x, y, w, h] of [...m.solid, ...m.oneWay]) {
    c.fillRect(x, y, w, h || 9);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + w, y);
    c.stroke();
  }
  for (let [x, y, b, z] of m.slopes) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(b, z);
    c.stroke();
    c.lineTo(b, 540);
    c.lineTo(x, 540);
    c.fill();
  }
}
export function skyline(c, s) {
  let g = c.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, "#17152f");
  g.addColorStop(0.58, "#795270");
  g.addColorStop(1, "#ed9968");
  c.fillStyle = g;
  c.fillRect(0, 0, 960, 540);
  c.fillStyle = "#ffe7bd";
  c.beginPath();
  c.arc(690, 147, 69, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 85; i++)
    c.fillRect((i * 349) % 960, (i * i * 71) % 215, 1.6, 1.6);
  let offset = s.map.travel ? s.elapsed * 320 : s.camera.x;
  for (let [depth, col] of [
    [0.16, "#543955"],
    [0.38, "#372a47"],
    [0.65, "#251e37"],
  ]) {
    c.fillStyle = col;
    for (let j = -1; j < 16; j++) {
      let x = j * 84 - ((offset * depth) % 84),
        y =
          215 +
          depth * 220 +
          Math.sin((j + Math.floor((offset * depth) / 84)) * 41) * 45;
      c.fillRect(x, y, 85, 540 - y);
      c.beginPath();
      c.moveTo(x - 7, y);
      c.lineTo(x + 40, y - 64);
      c.lineTo(x + 92, y);
      c.fill();
      c.fillRect(x + 13, y - 60, 9, 55);
      c.fillStyle = "#e6a56d";
      c.fillRect(x + 24, y + 14, 5, 13);
      c.fillRect(x + 43, y + 14, 5, 13);
      c.fillStyle = col;
    }
  }
  if (s.map.travel) {
    c.fillStyle = "#120f21";
    c.fillRect(320, 325, 200, 103);
    c.fillRect(500, 400, 158, 9);
    for (let x of [360, 480]) {
      c.beginPath();
      c.arc(x, 432, 28, 0, Math.PI * 2);
      c.fill();
      c.save();
      c.translate(x, 432);
      c.rotate(s.elapsed * 8);
      c.fillStyle = "#ae8567";
      c.fillRect(-21, -2, 42, 4);
      c.restore();
    }
    c.font = "78px serif";
    c.fillText("🐎", 640, 442);
  }
}
