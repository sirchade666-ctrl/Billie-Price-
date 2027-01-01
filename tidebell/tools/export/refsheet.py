"""Lays the stills from reference.js out as a master sheet with a palette.

python3 tools/export/refsheet.py <stills dir> <output dir>
"""
import glob
import json
import os
import shutil
import sys

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

SRC, OUT = sys.argv[1:3]
ROOT = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
INK, EDGE = (24, 38, 44, 255), (244, 240, 228, 255)
# name, colour in the model, and where to sample the shaded colour: (still, x, y) as fractions of the picture
PALETTE = [
    ("Skin", "#e8b994", ("body/front", 0.464, 0.228)), ("Hair", "#c3cad4", ("body/front", 0.456, 0.138)), ("Hair, shaded locks", "#9aa5b6", None),
    ("Eye, dark", "#9a5a22", None), ("Eye, light", "#e0a850", None), ("Eyebrows", "#6f7886", None),
    ("Scarf", "#c4552f", ("body/front", 0.496, 0.287)), ("Scarf fringe", "#9c3f24", None),
    ("Coat", "#2b5c66", ("body/front", 0.411, 0.618)), ("Coat lapels, bracers", "#1f444e", ("body/front", 0.378, 0.513)), ("Coat trim", "#9c7c44", ("body/front", 0.407, 0.69)),
    ("Linen shirt", "#d9cfb8", ("body/front", 0.407, 0.35)), ("Shirt placket", "#b9ae97", None), ("Trousers", "#39404f", ("body/front", 0.452, 0.618)),
    ("Brass", "#a27c42", ("body/front", 0.594, 0.301)), ("Leather", "#7a5334", ("body/front", 0.456, 0.423)), ("Straps", "#5f3d27", None), ("Gloves", "#5b3c28", ("body/front", 0.373, 0.57)),
    ("Boots", "#6a4630", ("body/front", 0.447, 0.854)), ("Boot cuffs", "#50331f", ("body/front", 0.452, 0.785)), ("Boot soles", "#2e221b", None),
    ("Blade steel", "#d8ecf5", None), ("Hilt, bow grip", "#e0b24a", None), ("Echo glow", "#7fd6d8", None), ("Sword grip", "#5b3a2a", None), ("Hammer steel", "#9aa4b4", None),
    ("Hammer bands", "#d9a441", None), ("Hammer glow", "#7fe0d8", None), ("Hammer haft", "#7a4a2c", None), ("Bow wood", "#a5653a", None), ("Bow string", "#f5f0dc", None),
]


def font(name, size):
    ttf = f"/tmp/{name}.ttf"
    if not os.path.exists(ttf):
        t = TTFont(glob.glob(f"{ROOT}/web/assets/font/{name}*.woff2")[0])
        t.flavor = None
        t.save(ttf)
    return ImageFont.truetype(ttf, size)


HEAD, TEXT = "marcellus-latin-400", "alegreya-sans-latin-500"


def label(im, xy, s, size, face=TEXT, anchor="mm"):
    ImageDraw.Draw(im).text(xy, s, font=font(face, size), fill=INK, anchor=anchor, stroke_width=max(3, size // 14), stroke_fill=EDGE)


def still(n):
    im = Image.open(f"{SRC}/{n}.png").convert("RGBA")
    return im, json.load(open(f"{SRC}/{n}.json"))


def place(im, n, cx, base, height=None, scale=None, width=None):
    """Draws the still cropped to its picture, standing on `base`, centred on cx."""
    a, j = still(n)
    a = a.crop(a.getbbox())
    k = scale or min((height or 1e9) / a.height, (width or 1e9) / a.width)
    a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
    im.alpha_composite(a, (round(cx - a.width / 2), round(base - a.height)))


def shaded(at):
    if not at:
        return None
    a, _ = still(at[0])
    x, y = round(at[1] * a.width), round(at[2] * a.height)
    px = sorted(p for p in a.crop((x - 12, y - 12, x + 12, y + 12)).convert("RGBA").getdata() if p[3] > 200)
    return "#%02x%02x%02x" % px[len(px) // 2][:3] if px else None


def palette(im, x0, y0, cols, cw, ch):
    d = ImageDraw.Draw(im)
    for i, (name, flat, at) in enumerate(PALETTE):
        x, y, s = x0 + i % cols * cw, y0 + i // cols * ch, shaded(at)
        d.rounded_rectangle((x, y, x + cw - 40, y + ch - 150), 18, fill=flat, outline=INK, width=4)
        if s:
            d.rounded_rectangle((x + (cw - 40) // 2, y, x + cw - 40, y + ch - 150), 18, fill=s, outline=INK, width=4)
        label(im, (x, y + ch - 112), name, 40, anchor="lm")
        label(im, (x, y + ch - 64), flat + (f"  /  {s}" if s else ""), 34, anchor="lm")


def main():
    os.makedirs(OUT, exist_ok=True)
    im = Image.new("RGBA", (8192, 8900))
    label(im, (4096, 130), "Ivo", 210, HEAD)
    label(im, (4096, 290), "Master reference: Tidebell, The Unrung King", 72)
    views = [("front", "Front"), ("three_quarter_right", "Three-quarter, facing right"), ("side_right", "Side, facing right"), ("three_quarter_rear", "Three-quarter rear"), ("rear", "Rear"), ("side_left", "Side, facing left"), ("three_quarter_left", "Three-quarter, facing left")]
    for i, (v, t) in enumerate(views):
        place(im, "body/" + v, 620 + i * 1160, 3240, scale=0.95)
        label(im, (620 + i * 1160, 3340), t, 62)
    for y in range(3):  # shared height guides at the feet, belt and crown
        ImageDraw.Draw(im).line((60, [3240, 1925, 574][y], 8132, [3240, 1925, 574][y]), fill=(24, 38, 44, 70), width=3)
    label(im, (4096, 3530), "Face, hair and clothing", 110, HEAD)
    rows = [[("head_front", "Head, front"), ("head_three_quarter", "Head, three-quarter"), ("head_side", "Head, side"), ("head_rear", "Head, rear"), ("face", "Face")],
            [("scarf_and_chest", "Scarf, lapels, shoulder guard"), ("belt_and_coat", "Belts and buckles"), ("coat_back", "Coat back and sword strap"), ("glove_and_sleeve", "Bracer, glove, pouch"), ("boots", "Boots")]]
    for r, row in enumerate(rows):
        for i, (n, t) in enumerate(row):
            a, _ = still("detail/" + n)
            a = a.resize((1200, 1200), Image.LANCZOS)
            x, y = 200 + i * 1600 + 100, 3640 + r * 1380
            im.alpha_composite(a, (x, y))
            label(im, (x + 600, y + 1260), t, 58)
    label(im, (4096, 6480), "Equipment", 110, HEAD)
    for i, (n, t) in enumerate([("sword_front", "Sword, front"), ("sword_side", "Sword, side"), ("hammer_front", "Hammer, end"), ("hammer_side", "Hammer, side"), ("bow_front", "Bow, side"), ("bow_side", "Bow, edge"), ("ivo_with_sword", "With sword"), ("ivo_with_hammer", "With hammer"), ("ivo_with_bow", "With bow"), ("quiver", "Quiver")]):
        x = [330, 830, 1420, 2130, 2760, 3200, 4030, 5100, 6230, 7480][i]
        place(im, "equipment/" + n, x, 7640, height=1060, width=1000)
        label(im, (x, 7710), t, 54)
    label(im, (4096, 7860), "Colour palette", 110, HEAD)
    label(im, (4096, 7960), "First value: flat model colour. Second value: the same area as drawn in the front view.", 44)
    palette(im, 90, 8030, 16, 502, 400)
    im.save(f"{OUT}/Ivo_master_reference_sheet.png", compress_level=6)
    bg = Image.new("RGBA", im.size, (206, 211, 203, 255))
    bg.alpha_composite(im)
    bg.convert("RGB").resize((4096, 4450), Image.LANCZOS).save(f"{OUT}/Ivo_master_reference_preview.jpg", quality=90)
    p = Image.new("RGBA", (4200, 1750))
    palette(p, 60, 60, 8, 510, 410)
    p.save(f"{OUT}/palette/Ivo_palette.png") if os.path.isdir(f"{OUT}/palette") else (os.makedirs(f"{OUT}/palette"), p.save(f"{OUT}/palette/Ivo_palette.png"))
    json.dump([{"name": n, "flat": f, "shaded": shaded(a)} for n, f, a in PALETTE], open(f"{OUT}/palette/Ivo_palette.json", "w"), indent=2)
    with open(f"{OUT}/palette/Ivo_palette.gpl", "w") as f:
        f.write("GIMP Palette\nName: Ivo (Tidebell)\nColumns: 8\n#\n" + "".join("%3d %3d %3d\t%s\n" % (*bytes.fromhex(c[1:]), n) for n, c, _ in PALETTE))
    for d in ("body", "detail", "equipment"):
        shutil.copytree(f"{SRC}/{d}", f"{OUT}/{d}", ignore=shutil.ignore_patterns("*.json"), dirs_exist_ok=True)


main()
