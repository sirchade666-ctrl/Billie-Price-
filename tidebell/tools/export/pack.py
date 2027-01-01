"""Adds sheet definitions, textures, source and documents to an export folder.

python3 tools/export/pack.py <export dir> <dir of lossless PNG sheets>
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys

from PIL import Image

OUT, PNG = sys.argv[1:3]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.realpath(os.path.join(HERE, "../.."))
STYLES = ["refined", "painted", "storybook", "inked", "weathered", "gilded"]
DIRS = ["front", "front_right", "right", "back_right", "back", "back_left", "left", "front_left"]
# frames per second and looping, as the game plays them
FPS = {
    "hero": {"idle": (5, 1), "run": (13, 1), "jump": (4, 0), "dash": (4, 0), "atk1": (11, 0), "atk2": (11, 0), "atk3": (9, 0), "cast": (6, 0), "hurt": (4, 0), "die": (4, 0)},
    "npc": {"idle": (3, 1)},
    "mon": {"idle": (4, 1), "walk": (6, 1), "atk": (5.5, 0), "hurt": (4, 0)},
    "boss": {"idle": (4, 1), "walk": (7, 1), "atk": (4.5, 0), "cast": (3, 0), "hurt": (2, 0)},
}


def write(path, text):
    path = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(text)


def kind(name, meta):
    return "hero" if name.startswith("hero") else "npc" if name.startswith("npc") else "boss" if "cast" in meta["anims"] else "mon"


def sheets():
    text = open(f"{ROOT}/web/js/sprites.meta.js").read()
    spr = json.loads(re.sub(r"^const SPR = |;\s*$", "", text))
    full = {}
    for name, m in sorted(spr.items()):
        rate = FPS[kind(name, m)]
        clips = {a: {"first": s, "frames": n, "fps": rate[a][0], "loop": bool(rate[a][1])} for a, (s, n) in m["anims"].items()}
        full[name] = {"cell": m["px"], "columns": m["cols"], "rows": m["rows"], "framesPerDirection": m["n"], "worldSize": m["w"], "footLine": m["foot"], "clips": clips}
        frames, tags, i = {}, [], 0
        res, subs, anims = [], [], []
        for d in range(8):
            for a, (s, n) in m["anims"].items():
                tags.append({"name": f"{a}_{DIRS[d]}", "from": i, "to": i + n - 1, "direction": "forward"})
                refs = []
                for f in range(n):
                    k = d * m["n"] + s + f
                    x, y = k % m["cols"] * m["px"], k // m["cols"] * m["px"]
                    frames[f"{a}_{DIRS[d]}_{f}"] = {"frame": {"x": x, "y": y, "w": m["px"], "h": m["px"]}, "rotated": False, "trimmed": False, "sourceSize": {"w": m["px"], "h": m["px"]}, "pivot": {"x": 0.5, "y": m["foot"]}, "duration": round(1000 / rate[a][0])}
                    rid = f"f{d}_{a}_{f}"
                    subs.append(f'[sub_resource type="AtlasTexture" id="{rid}"]\natlas = ExtResource("1")\nregion = Rect2({x}, {y}, {m["px"]}, {m["px"]})\n')
                    refs.append(f'{{\n"duration": 1.0,\n"texture": SubResource("{rid}")\n}}')
                    i += 1
                anims.append(f'{{\n"frames": [{", ".join(refs)}],\n"loop": {"true" if rate[a][1] else "false"},\n"name": &"{a}_{d}",\n"speed": {float(rate[a][0])}\n}}')
        size = {"w": m["cols"] * m["px"], "h": m["rows"] * m["px"]}
        write(f"sprites/atlas/{name}.json", json.dumps({"frames": frames, "meta": {"app": "Tidebell export", "version": "1.0", "image": f"{name}.png", "format": "RGBA8888", "size": size, "scale": "1", "frameTags": tags}}, indent=1))
        write(f"sprites/godot/{name}.tres", f'[gd_resource type="SpriteFrames" load_steps={len(subs) + 2} format=3]\n\n[ext_resource type="Texture2D" path="res://sprites/refined/{name}.png" id="1"]\n\n' + "\n".join(subs) + "\n[resource]\nanimations = [" + ", ".join(anims) + "]\n")
    write("sprites/animations.json", json.dumps({
        "frameIndex": "direction * framesPerDirection + clip.first + frame", "cellPosition": "x = index % columns * cell, y = floor(index / columns) * cell (pixels from the top left)",
        "directions": DIRS, "directionNote": "0 faces the camera. Each step turns 45 degrees; right means the right side of the picture.", "worldSize": "width and height of one cell in world units", "footLine": "how far down the cell the feet stand, 0 top to 1 bottom; use as the pivot",
        "attackTiming": "fps is a good default. The game stretches attack clips to weapon speed and enemy wind-ups.", "styles": {"refined": "New in 1.3 and 1.4", "painted": "Original look", "storybook": "", "inked": "", "weathered": "", "gilded": ""}, "sheets": full}, indent=2) + "\n")
    missing = []
    for st in STYLES:
        os.makedirs(f"{OUT}/sprites/{st}/portraits", exist_ok=True)
        want = list(spr) + [os.path.basename(f)[:-5] for f in glob.glob(f"{ROOT}/web/assets/spr/{st}/face_*.webp")]
        for n in want:
            src = f"{PNG}/{st}/{n}.png"
            if not os.path.exists(src):
                missing.append(f"{st}/{n}")
                continue
            dst = f"{OUT}/sprites/{st}/" + (f"portraits/{n[5:]}.png" if n.startswith("face_") else f"{n}.png")
            shutil.copyfile(src, dst)
            if n in spr:
                assert Image.open(dst).size == (spr[n]["cols"] * spr[n]["px"], spr[n]["rows"] * spr[n]["px"]), dst
        if st != "refined":
            write(f"sprites/{st}/.gdignore", "")
    print("sheets", len(spr), "x", len(STYLES), "styles; missing:", missing or "none")


def textures():
    os.makedirs(f"{OUT}/textures", exist_ok=True)
    for f in glob.glob(f"{ROOT}/web/assets/tex/*.webp"):
        im = Image.open(f)
        alpha = im.mode == "RGBA" and im.getextrema()[3][0] < 255
        im.convert("RGBA" if alpha else "RGB").save(f"{OUT}/textures/{os.path.basename(f)[:-5]}.png", optimize=True)
    shutil.copytree(f"{ROOT}/web/assets/font", f"{OUT}/fonts", dirs_exist_ok=True)
    print("textures", len(os.listdir(f"{OUT}/textures")))


def audio():
    import array
    import wave

    base = f"{OUT}/audio/sfx"
    idx = json.load(open(f"{base}/index.json"))
    os.makedirs(f"{base}/ogg", exist_ok=True)
    for n, info in idx.items():
        f = f"{base}/wav/{n}.wav"
        if info["peak"] < 0.03 and "gain" not in info:  # very quiet by design: store it louder and note the gain
            with wave.open(f) as w:
                par, pcm = w.getparams(), array.array("h", w.readframes(w.getnframes()))
            g = 0.1 / info["peak"]
            with wave.open(f, "wb") as w:
                w.setparams(par)
                w.writeframes(array.array("h", (max(-32768, min(32767, round(v * g))) for v in pcm)).tobytes())
            info.update(peak=0.1, gain=round(1 / g, 3))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f, "-c:a", "libvorbis", "-q:a", "5", f"{base}/ogg/{n}.ogg"], check=True)
    json.dump(idx, open(f"{base}/index.json", "w"), indent=2)
    shutil.copytree(f"{ROOT}/web/assets/mus", f"{OUT}/audio/music/mp3_game", dirs_exist_ok=True)
    print("effects", len(idx), "music ogg", len(glob.glob(f"{OUT}/audio/music/ogg/*.ogg")))


def source():
    dst = f"{OUT}/source"
    shutil.rmtree(dst, ignore_errors=True)
    os.makedirs(dst)
    files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "."], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split("\n")
    for f in filter(None, files):
        if "/docs/" in f and f.startswith("tools/export"):
            continue
        os.makedirs(os.path.dirname(f"{dst}/{f}") or dst, exist_ok=True)
        shutil.copy(f"{ROOT}/{f}", f"{dst}/{f}")
    write("source/.gdignore", "")
    js = [f for p in ("web/js", "forge", "tools", "test", "tools/export") for f in glob.glob(f"{dst}/{p}/*.js")] + [f"{dst}/web/style.css", f"{dst}/web/index.html"]
    subprocess.run(["npx", "--yes", "prettier@3", "--write", "--log-level", "warn", "--single-quote", "--print-width", "140"] + js, check=True)
    subprocess.run([sys.executable, "-m", "black", "-q", "-l", "140"] + glob.glob(f"{dst}/tools/*.py"), check=True)
    print("source files", len(files), "| longest code line", max(len(x) for f in js if not f.endswith("sprites.meta.js") for x in open(f)))


def starter():
    shutil.copytree(f"{HERE}/godot", OUT, dirs_exist_ok=True)
    for f in glob.glob(f"{HERE}/docs/*"):
        name = os.path.basename(f)
        shutil.copy(f, f"{OUT}/{name}" if name == "README.md" else f"{OUT}/docs/{name}") if name == "README.md" or not os.makedirs(f"{OUT}/docs", exist_ok=True) else None


for step in sys.argv[3:] or ["sheets", "textures", "audio", "source", "starter"]:
    globals()[step]()
