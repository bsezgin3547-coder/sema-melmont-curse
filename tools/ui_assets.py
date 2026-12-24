"""Cuts the sheets in reference/ui into assets/ui. Needs Pillow, numpy and scipy."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
# name: rough rectangle (x0, y0, x1, y1) that holds the centre of every part of one piece
SHEETS = {
    "hud": {
        "portrait-ring": (10, 60, 460, 560),
        "hp-cap-left": (470, 150, 610, 290), "hp-frame": (610, 150, 1378, 290), "hp-cap-right": (1378, 150, 1520, 290),
        "hp-fill": (600, 290, 1380, 370),
        "st-cap-left": (470, 410, 610, 540), "st-frame": (610, 410, 1378, 540), "st-cap-right": (1378, 410, 1520, 540),
        "st-fill": (600, 545, 1380, 630),
        "adrenaline-empty": (1045, 715, 1260, 925), "adrenaline-full": (1265, 715, 1490, 925),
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

portraits = Image.open(ROOT / "reference/ui/portraits.png").convert("RGBA")
middle = portraits.width // 2
for name, box in (("sema", (0, 0, middle, portraits.height)), ("sema-mask", (middle, 0, portraits.width, portraits.height))):
    half = portraits.crop(box)
    save(half.crop(half.getbbox()), name, 640)
