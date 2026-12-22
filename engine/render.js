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
