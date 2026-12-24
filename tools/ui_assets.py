"""Cuts the sheets in reference/ui into assets/ui. Needs Pillow, numpy and scipy."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage, optimize

ROOT = Path(__file__).resolve().parent.parent
# name: rough rectangle (x0, y0, x1, y1) that holds the centre of every part of one piece
SHEETS = {
    "boss-bar": {
        "boss-cap-left": (470, 150, 610, 290), "boss-frame": (610, 150, 1378, 290), "boss-cap-right": (1378, 150, 1520, 290),
        "boss-fill": (600, 290, 1380, 370),
    },
    "hud-player": {
        "portrait-ring": (520, 20, 830, 320),
        "hp-left": (60, 320, 495, 410), "hp-right": (850, 320, 1290, 410), "hp-fill": (500, 410, 850, 450),
        "st-left": (60, 468, 495, 532), "st-right": (850, 468, 1290, 532), "st-fill": (500, 532, 850, 575),
        "adrenaline-empty": (520, 590, 670, 735), "adrenaline-full": (670, 590, 830, 735),
    },
    "items": {
        "slot": (90, 180, 310, 400), "slot-selected": (320, 170, 550, 400),
        "potion": (600, 180, 750, 400), "purify": (840, 180, 990, 400), "oil": (1070, 180, 1220, 400),
        "coin": (490, 450, 640, 600), "soul": (710, 440, 850, 610),
    },
    "menu": {
        "panel": (60, 60, 490, 690), "button": (500, 200, 950, 310), "button-selected": (500, 320, 950, 430),
        "button-disabled": (500, 440, 950, 550), "divider": (970, 220, 1290, 300), "pointer": (1080, 400, 1190, 520),
    },
    "dialogue": {
        "dialog": (50, 100, 1300, 400), "nameplate": (60, 450, 380, 550), "choice": (400, 450, 840, 550),
        "choice-selected": (845, 440, 1290, 550), "continue": (610, 600, 740, 690),
    },
    "growth": {
        "node-locked": (140, 40, 360, 250), "node-open": (420, 40, 640, 250),
        "node-learned": (700, 40, 920, 250), "node-selected": (980, 30, 1210, 260),
        "link-off": (430, 280, 630, 330), "link-on": (700, 280, 920, 330),
        "wheel-ring": (90, 360, 290, 730), "slice-locked": (370, 380, 580, 570),
        "slice-open": (605, 380, 815, 570), "slice-selected": (840, 370, 1060, 580),
        "wheel-hub": (1090, 390, 1260, 560), "lock-closed": (420, 600, 540, 720),
        "lock-open": (650, 600, 800, 720), "up": (890, 610, 1010, 710), "down": (1110, 610, 1230, 710),
    },
}


def save(image, name, width=None):
    if width and image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    image.save(ROOT / "assets/ui" / f"ui-{name}.png", optimize=True)
    print(name, image.size)


for sheet, pieces in SHEETS.items():
    pixels = np.array(Image.open(ROOT / f"reference/ui/{sheet}.png").convert("RGBA"))
    pixels[pixels[:, :, 3] <= 8] = 0  # invisible haze would widen every crop
    labels, count = ndimage.label(pixels[:, :, 3] > 0)
    centres = ndimage.center_of_mass(labels > 0, labels, range(1, count + 1))
    for name, (x0, y0, x1, y1) in pieces.items():
        ids = [i + 1 for i, (y, x) in enumerate(centres) if x0 <= x < x1 and y0 <= y < y1]
        mask = np.isin(labels, ids)
        assert mask.any(), name
        ys, xs = np.nonzero(mask)
        part = np.where(mask[:, :, None], pixels, 0)[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        save(Image.fromarray(part.astype(np.uint8)), name)

# The player frames are drawn as two ends with loose rails between them: join the ends.
for name in ("hp", "st"):
    ends = [ROOT / f"assets/ui/ui-{name}-{side}.png" for side in ("left", "right")]
    left, right = (Image.open(path).convert("RGBA") for path in ends)
    # The loose rail ends are soft; trim them so no seam shows at the joint.
    left, right = left.crop((0, 0, left.width - 3, left.height)), right.crop((3, 0, right.width, right.height))
    whole = Image.new("RGBA", (left.width + right.width, max(left.height, right.height)))
    whole.paste(left, (0, 0))
    whole.paste(right, (left.width, 0))
    save(whole, f"{name}-frame")
    for path in ends:
        path.unlink()

portraits = Image.open(ROOT / "reference/ui/portraits.png").convert("RGBA")
middle = portraits.width // 2
for name, box in (("sema", (0, 0, middle, portraits.height)), ("sema-mask", (middle, 0, portraits.width, portraits.height))):
    half = portraits.crop(box)
    save(half.crop(half.getbbox()), name, 640)


def sector(shape, cx, cy, r0, r1, a0, a1):
    y, x = np.indices(shape)
    r, a = np.hypot(x - cx, cy - y), np.arctan2(cy - y, x - cx)
    return (r >= r0) & (r <= r1) & (a >= a0) & (a <= a1)


def wheel_wedges(slots=7, edge=15, pad=16):
    """Re-bends the slice art to 180/slots degrees. The borders keep their width."""
    base = np.array(Image.open(ROOT / "assets/ui/ui-slice-open.png"))[:, :, 3] > 128
    start = [-11, 193, 106, 192, np.radians(18), np.radians(83)]
    miss = lambda q: (sector(base.shape, *q) ^ base).sum()
    fit = start
    for _ in range(3):
        fit = optimize.minimize(miss, fit, method="Nelder-Mead", options={"maxiter": 4000, "xatol": 1e-4}).x
    cx, cy, r0, r1, a0, a1 = fit
    print("slice fit", np.round(fit, 3), "mismatched pixels", miss(fit), "of", base.sum())
    half, source_half, middle = np.pi / slots / 2, (a1 - a0) / 2, (a0 + a1) / 2
    side = int(2 * (r1 + pad)) + 1
    y, x = np.indices((side, side))
    dx, dy = x - side / 2, side / 2 - y
    r = np.maximum(np.hypot(dx, dy), 1)
    angle = np.arctan2(dy, -dx)  # zero points left, the middle of the visible arc
    border = np.minimum(edge / r, half * 0.6)
    inner = np.abs(angle) / np.maximum(half - border, 1e-6) * (source_half - edge / r)
    outer = source_half - (half - np.abs(angle)) * np.maximum(1, (edge / r) / border)
    source = middle + np.sign(angle) * np.where(np.abs(angle) <= half - border, inner, outer)
    for state in ("locked", "open", "selected"):
        art = np.array(Image.open(ROOT / f"assets/ui/ui-slice-{state}.png").convert("RGBA")).astype(float)
        dh, dw = (art.shape[0] - base.shape[0]) / 2, (art.shape[1] - base.shape[1]) / 2  # glow margin
        at = [cy + dh - r * np.sin(source), cx + dw + r * np.cos(source)]
        art[:, :, :3] *= art[:, :, 3:] / 255
        out = np.stack([ndimage.map_coordinates(art[:, :, i], at, order=1) for i in range(4)], axis=2)
        out[:, :, :3] /= np.maximum(out[:, :, 3:] / 255, 1e-6)
        out[(r > r1 + pad) | (r < r0 - pad) | (np.abs(angle) > half + pad / r)] = 0
        save(Image.fromarray(out.clip(0, 255).astype(np.uint8)), f"wedge-{state}")
    return r0, r1


wheel_wedges()
for state in ("off", "on"):
    save(Image.open(ROOT / f"assets/ui/ui-link-{state}.png").transpose(Image.ROTATE_90), f"link-{state}-v")
