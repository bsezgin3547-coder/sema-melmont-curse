// Ornamented resource bar: fixed end caps, a stretchable middle and an animated fill.
const SOURCE_HEIGHT = 86; // height of the frame art, the unit for every measure below
const END = 44; // source pixels of each frame end that never stretch
const INSET_X = 16, INSET_Y = 11; // thickness of the gold border

// The fill follows quickly. A lost amount stays behind as a pale trail, then drains.
export function ease(bar, target, dt) {
  if (bar.shown === undefined) Object.assign(bar, { shown: target, trail: target, hold: 0, target });
  if (target < bar.target) bar.hold = 0.45;
  bar.target = target;
  bar.shown += (target - bar.shown) * (1 - Math.exp(-dt * (target < bar.shown ? 18 : 7)));
  if (Math.abs(target - bar.shown) < 0.002) bar.shown = target;
  if (bar.shown >= bar.trail) bar.trail = bar.shown;
  else if ((bar.hold -= dt) <= 0) bar.trail = Math.max(bar.shown, bar.trail - dt * 0.7);
  return bar;
}

export function slice3(c, im, x, y, width, height, end = END) {
  const k = height / im.height,
    cap = Math.min(end * k, width / 2);
  c.drawImage(im, 0, 0, end, im.height, x, y, cap, height);
  c.drawImage(im, end, 0, im.width - 2 * end, im.height, x + cap, y, width - 2 * cap, height);
  c.drawImage(im, im.width - end, 0, end, im.height, x + width - cap, y, cap, height);
}

function pointed(c, x, y, width, height) {
  const tip = Math.min(height / 2, width / 2);
  c.beginPath();
  c.moveTo(x, y + height / 2);
  c.lineTo(x + tip * 0.8, y);
  c.lineTo(x + width - tip * 0.8, y);
  c.lineTo(x + width, y + height / 2);
  c.lineTo(x + width - tip * 0.8, y + height);
  c.lineTo(x + tip * 0.8, y + height);
  c.closePath();
}

// x, y is the outer left edge of the left cap. length is the middle frame's width.
export function drawBar(c, media, kind, x, y, length, height, bar, color) {
  const k = height / SOURCE_HEIGHT,
    left = media[`ui-${kind}-cap-left`],
    right = media[`ui-${kind}-cap-right`],
    frame = media[`ui-${kind}-frame`],
    fill = media[`ui-${kind}-fill`],
    capWidth = left ? left.width * k : height,
    middle = x + capWidth - 6 * k;
  if (frame) slice3(c, frame, middle, y, length, height);
  const ix = middle + INSET_X * k,
    iy = y + INSET_Y * k,
    iw = length - 2 * INSET_X * k,
    ih = height - 2 * INSET_Y * k;
  c.save();
  pointed(c, ix, iy, iw, ih);
  c.clip();
  c.fillStyle = "#130b12e8";
  c.fillRect(ix, iy, iw, ih);
  c.fillStyle = "#f4d9a0b0";
  c.fillRect(ix, iy, iw * bar.trail, ih);
  c.beginPath();
  c.rect(ix, iy, iw * bar.shown, ih);
  c.clip();
  if (fill) slice3(c, fill, ix, iy, iw, ih, 48);
  else {
    c.fillStyle = color;
    c.fillRect(ix, iy, iw, ih);
  }
  c.restore();
  const end = middle + length - 6 * k;
  for (const [cap, cx] of [[left, x], [right, end]])
    if (cap) c.drawImage(cap, cx, y + height / 2 - (cap.height * k) / 2, cap.width * k, cap.height * k);
  return end + capWidth - x;
}

// The player's slim bars: a dark trough and fill between two rails, the frame on top.
// x, y is the outer top left corner and width the whole frame, ends included.
const RAILS = { hp: { inset: 100, top: 15, bottom: 53 }, st: { inset: 84, top: 11, bottom: 35 } };
export function slimBar(c, media, kind, x, y, width, height, bar, color) {
  const frame = media[`ui-${kind}-frame`],
    fill = media[`ui-${kind}-fill`],
    art = RAILS[kind],
    source = frame?.height ?? height,
    k = height / source,
    ix = x + art.inset * k,
    iw = width - 2 * art.inset * k,
    iy = y + art.top * k,
    ih = (art.bottom - art.top) * k;
  c.save();
  pointed(c, ix, iy, iw, ih);
  c.clip();
  c.fillStyle = "#130b12e8";
  c.fillRect(ix, iy, iw, ih);
  c.fillStyle = "#f4d9a0b0";
  c.fillRect(ix + iw * bar.shown, iy, iw * (bar.trail - bar.shown), ih);
  c.beginPath();
  c.rect(ix, iy, iw * bar.shown, ih);
  c.clip();
  if (fill) slice3(c, fill, ix, iy, iw, ih, 40);
  else {
    c.fillStyle = color;
    c.fillRect(ix, iy, iw, ih);
  }
  c.restore();
  if (frame) slice3(c, frame, x, y, width, height, 170);
}
