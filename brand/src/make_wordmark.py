"""Wordmark 'traevoo' con shaping real (HarfBuzz) y salida SVG en paths."""
import json
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONT = r"C:\Users\Jose\Documents\traevoo\brand\src\Fraunces.ttf"
OUT = r"C:\Users\Jose\Documents\traevoo\brand\src"
TEXT = "traevoo"
SIZE = 100.0
TRACK = -0.018  # em

blob = hb.Blob.from_file_path(FONT)
face = hb.Face(blob)
hbfont = hb.Font(face)
hbfont.set_variations({"wght": 500, "opsz": 72, "SOFT": 0, "WONK": 0})

buf = hb.Buffer()
buf.add_str(TEXT)
buf.guess_segment_properties()
hb.shape(hbfont, buf, {"kern": True, "liga": False})

font = TTFont(FONT)
font = instantiateVariableFont(font, {"wght": 500, "opsz": 72, "SOFT": 0, "WONK": 0}, updateFontNames=False)
upem = font["head"].unitsPerEm
gs = font.getGlyphSet()
order = font.getGlyphOrder()
s = SIZE / upem

x = 0.0
parts = []
box = None
for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
    gname = order[info.codepoint]
    ox = (pos.x_offset) * s
    oy = (pos.y_offset) * s
    pen = SVGPathPen(gs)
    gs[gname].draw(TransformPen(pen, (s, 0, 0, -s, x + ox, -oy)))
    parts.append(pen.getCommands())

    b = BoundsPen(gs)
    gs[gname].draw(TransformPen(b, (s, 0, 0, -s, x + ox, -oy)))
    if b.bounds:
        x0, y0, x1, y1 = b.bounds
        box = [x0, y0, x1, y1] if box is None else [min(box[0], x0), min(box[1], y0), max(box[2], x1), max(box[3], y1)]
    x += pos.x_advance * s + TRACK * SIZE

width = x - TRACK * SIZE
x0, y0, x1, y1 = box
pad = 3.0
vb = [x0 - pad, y0 - pad, (x1 - x0) + pad * 2, (y1 - y0) + pad * 2]

d = " ".join(parts)
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" role="img" aria-label="traevoo">'
       '<path d="%s" fill="currentColor"/></svg>') % (" ".join("%.2f" % v for v in vb), d)
open(OUT + r"\wordmark.svg", "w", encoding="utf-8").write(svg)
open(OUT + r"\wordmark.json", "w", encoding="utf-8").write(json.dumps({
    "viewBox": [round(v, 2) for v in vb], "width": round(width, 2), "d": d
}))
print(json.dumps({"viewBox": [round(v, 2) for v in vb], "width": round(width, 2), "d_bytes": len(d)}))
