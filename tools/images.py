"""
Genera versiones WebP (640 y 1024) de las imágenes locales y un manifiesto
con las dimensiones, para usar srcset en la tienda.
Uso: python tools/images.py
"""
import json
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "assets", "img")
WIDTHS = [640, 1024]
QUALITY = 78

manifest = {}
if os.path.isdir(IMG_DIR):
    for name in sorted(os.listdir(IMG_DIR)):
        if not name.lower().endswith((".jpg", ".jpeg", ".png")):
            continue
        src = os.path.join(IMG_DIR, name)
        base, _ = os.path.splitext(name)
        try:
            with Image.open(src) as im:
                im = im.convert("RGB")
                w, h = im.size
                entry = {"w": w, "h": h, "sources": {}}
                for target in WIDTHS:
                    if w <= target:
                        continue
                    ratio = target / float(w)
                    out = im.resize((target, int(round(h * ratio))), Image.LANCZOS)
                    out_name = f"{base}-{target}.webp"
                    out.save(os.path.join(IMG_DIR, out_name), "WEBP", quality=QUALITY, method=6)
                    entry["sources"][target] = out_name
                manifest[name] = entry
        except Exception as exc:
            print(f"omitida {name}: {exc}")

with open(os.path.join(IMG_DIR, "manifest.json"), "w", encoding="utf-8") as fh:
    json.dump(manifest, fh, ensure_ascii=False, indent=1)

with open(os.path.join(IMG_DIR, "manifest.js"), "w", encoding="utf-8") as fh:
    fh.write("window.ML_IMG = " + json.dumps(manifest, ensure_ascii=False) + ";\n")

total = sum(len(v["sources"]) for v in manifest.values())
print(f"{len(manifest)} imágenes · {total} versiones WebP generadas")
