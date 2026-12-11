"""Kit de marca Traevoo: marca, wordmark y lockups en SVG."""
import json, os

BASE = r"C:\Users\Jose\Documents\traevoo\brand"
SRC = os.path.join(BASE, "src")
W = json.load(open(os.path.join(SRC, "wordmark.json"), encoding="utf-8"))

INK, PAPER = "#15171A", "#F7F4EE"
ACCENT, ACCENT_LIGHT = "#5B79E6", "#A8BCF5"

# --- marca: T con brazo azul, remates redondeados (grid 32) ---
BAR = "M6 9H26V15H6Z"                      # se dibuja con radio via path redondeado
BAR_R = "M9 9H23A3 3 0 0 1 26 12A3 3 0 0 1 23 15H9A3 3 0 0 1 6 12A3 3 0 0 1 9 9Z"
STEM = "M13.2 9H18.8V22.4A2.8 2.8 0 0 1 13.2 22.4Z"
CAP = "M21 9H23A3 3 0 0 1 26 12A3 3 0 0 1 23 15H21Z"
BOX = (6, 9, 26, 25.2)
MW, MH = BOX[2] - BOX[0], BOX[3] - BOX[1]


def write(name, content):
    path = os.path.join(BASE, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8").write(content)
    print("  ", name, len(content))


def mark_svg(main, accent, mono=False, size=32):
    ox = (size - MW) / 2 - BOX[0]
    oy = (size - MH) / 2 - BOX[1]
    acc = main if mono else accent
    g = '<g transform="translate(%.3f %.3f)">' % (ox, oy)
    g += '<path d="%s" fill="%s"/><path d="%s" fill="%s"/><path d="%s" fill="%s"/>' % (
        BAR_R, main, STEM, main, CAP, acc)
    g += '</g>'
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %d %d" role="img" aria-label="Traevoo">%s</svg>'
            % (size, size, g))


def wm_group(scale, x, y, color):
    """Coloca el wordmark con su bbox en (x, y); `scale` sobre el tamano 100."""
    vb = W["viewBox"]
    # bbox en coordenadas del wordmark a tamano 100: (vb[0], vb[1]) .. (+vb[2], +vb[3])
    tx = x - vb[0] * scale
    ty = y - vb[1] * scale
    return '<g transform="translate(%.4f %.4f) scale(%.6f)"><path d="%s" fill="%s"/></g>' % (
        tx, ty, scale, W["d"], color)


def mark_group(x, y, h, main, accent):
    k = h / MH
    return '<g transform="translate(%.4f %.4f) scale(%.6f)"><path d="%s" fill="%s"/><path d="%s" fill="%s"/><path d="%s" fill="%s"/></g>' % (
        x - BOX[0] * k, y - BOX[1] * k, k, BAR_R, main, STEM, main, CAP, accent)


def lockup_h(main, accent, mono=False):
    H = 100.0
    mark_h = H * 0.96
    mark_w = MW / MH * mark_h
    gap = H * 0.22
    wm_h = H * 0.80
    s = wm_h / W["viewBox"][3]
    wm_w = W["width"] * s
    total_w = mark_w + gap + wm_w
    acc = main if mono else accent
    g = mark_group(0, (H - mark_h) / 2, mark_h, main, acc)
    g += wm_group(s, mark_w + gap, (H - wm_h) / 2, main)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.2f %.2f" role="img" aria-label="Traevoo">%s</svg>'
            % (total_w, H, g))


def lockup_s(main, accent, mono=False):
    mark_h = 100.0
    mark_w = MW / MH * mark_h
    gap = 30.0
    wm_h = 26.0
    s = wm_h / W["viewBox"][3]
    wm_w = W["width"] * s
    total_w = max(mark_w, wm_w)
    acc = main if mono else accent
    g = mark_group((total_w - mark_w) / 2, 0, mark_h, main, acc)
    g += wm_group(s, (total_w - wm_w) / 2, mark_h + gap, main)
    total_h = mark_h + gap + wm_h
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %.2f %.2f" role="img" aria-label="Traevoo">%s</svg>'
            % (total_w, total_h, g))


print("marca:")
write("isotype.svg", mark_svg(INK, ACCENT))
write("isotype-inverse.svg", mark_svg(PAPER, ACCENT_LIGHT))
write("isotype-mono.svg", mark_svg(INK, INK, mono=True))
write("isotype-mono-inverse.svg", mark_svg(PAPER, PAPER, mono=True))

print("wordmark:")
write("wordmark.svg", ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" role="img" aria-label="traevoo">'
                       '<path d="%s" fill="%s"/></svg>') % (" ".join("%.2f" % v for v in W["viewBox"]), W["d"], INK))
write("wordmark-inverse.svg", ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" role="img" aria-label="traevoo">'
                               '<path d="%s" fill="%s"/></svg>') % (" ".join("%.2f" % v for v in W["viewBox"]), W["d"], PAPER))

print("lockups:")
write("logo-horizontal.svg", lockup_h(INK, ACCENT))
write("logo-horizontal-inverse.svg", lockup_h(PAPER, ACCENT_LIGHT))
write("logo-horizontal-mono.svg", lockup_h(INK, INK, mono=True))
write("logo-stacked.svg", lockup_s(INK, ACCENT))
write("logo-stacked-inverse.svg", lockup_s(PAPER, ACCENT_LIGHT))
