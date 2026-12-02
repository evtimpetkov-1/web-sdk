#!/usr/bin/env python3
"""Blast Drop: a winning symbol BREAKS APART in its own pieces (2026-11-24).

Third review: "The symbol disappearance animations could be of better quality."
What it was (spines/goo, build_fx.py rig_shatter): the tile faded out under a generic
13-frame flipbook of grey polygons, the same for every symbol.

What this builds (spines/bsShatter, asset key bsShatter): the symbol's own picture cut
into ten jagged pieces (meshes over the game's static tiles), on four fracture
patterns. White-hot cracks run through the tile, then the pieces are thrown out,
tumbling, falling and shrinking, over a kick of dust, splinters and gold sparks.

Two tracks, so the motion is stored once per pattern and not once per symbol:
  track 0  sym_<symbol>_<pattern>   which picture the ten pieces show (attachment keys)
  track 1  break_<pattern>          the motion (0.62 s, ends empty)
<symbol> = the static frame's name without .png (A K Q J ten h1..h4 wild bomb cloner
mult_symbol_plate bonus); <pattern> = a b c d. Skeleton box = one tile (297x321), so
the component sizes it exactly like the symbol's sprite and the pieces start on the
pixels the tile was drawn on.

    python3 build_shatter.py            build + install into the app
    python3 build_shatter.py --preview  also write preview rigs (one animation each)
The old overlay stays in the app (spines/goo, GooBurst.svelte); SHATTER in
TumbleSymbol.svelte switches between them.
"""
import json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.spatial import Voronoi
from spine_lib import Rig

ROOT = os.path.dirname(os.path.abspath(__file__))
APP = "/Users/evtimpetkov/Desktop/Projects/stake-engine/web-sdk/apps/blast-shaft"
DST = f"{APP}/static/assets/spines/bsShatter"
W, H = 297, 321
T = 0.62            # the whole break
CRACK = 0.07        # the cracks run before the pieces leave
PIECES = 10
PATTERNS = "abcd"
G = 1500.0          # px / s2

clamp = lambda v, a=0.0, b=1.0: a if v < a else (b if v > b else v)
smooth = lambda x: (lambda v: v * v * (3 - 2 * v))(clamp(x))

def statics():
    d = json.load(open(f"{APP}/static/assets/bs/symbols/symbols.json"))
    page = Image.open(f"{APP}/static/assets/bs/symbols/symbols.webp").convert("RGBA")
    out = {}
    for name, fr in d["frames"].items():
        f = fr["frame"]
        out[name[:-4]] = page.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]))
    return out

# ------------------------------------------------------------------ the fracture
def fracture(seed):
    """Ten jagged cells that tile the 297x321 rect exactly. -> [dict(poly=[(x, y) px], c=(x, y))], impact (x, y)"""
    rnd = random.Random(seed)
    impact = (W / 2 + rnd.uniform(-46, 46), H / 2 + rnd.uniform(-50, 50))
    pts = []
    while len(pts) < PIECES:                                   # seeds: spread, a little denser round the impact
        p = (rnd.uniform(14, W - 14), rnd.uniform(14, H - 14))
        if rnd.random() < 0.35: p = (clamp(impact[0] + rnd.gauss(0, 55), 14, W - 14), clamp(impact[1] + rnd.gauss(0, 55), 14, H - 14))
        if all(math.hypot(p[0] - q[0], p[1] - q[1]) > 62 for q in pts): pts.append(p)
    P = np.array(pts)
    mirror = np.vstack([P, P * [-1, 1], P * [-1, 1] + [2 * W, 0], P * [1, -1], P * [1, -1] + [0, 2 * H]])
    vor = Voronoi(mirror)
    V = vor.vertices
    key = lambda v: (round(float(v[0]), 3), round(float(v[1]), 3))
    jag = {}                                                   # one bend per inner edge, shared by both cells
    def bend(a, b):
        k = tuple(sorted((key(a), key(b))))
        if k not in jag:
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            inner = not any((abs(a[i] - e) < 0.5 and abs(b[i] - e) < 0.5) for i, e in ((0, 0), (0, W), (1, 0), (1, H)))
            if inner and L > 34:
                u = rnd.uniform(0.35, 0.65); off = rnd.choice((-1, 1)) * rnd.uniform(0.07, 0.13) * L
                mx, my = k[0][0] + (k[1][0] - k[0][0]) * u, k[0][1] + (k[1][1] - k[0][1]) * u
                nx, ny = -(k[1][1] - k[0][1]) / L, (k[1][0] - k[0][0]) / L
                jag[k] = (mx + nx * off, my + ny * off)
            else: jag[k] = None
        return jag[k]
    cells = []
    for i in range(PIECES):
        reg = [V[j] for j in vor.regions[vor.point_region[i]]]
        cx, cy = np.mean(reg, axis=0)
        reg.sort(key=lambda v: math.atan2(v[1] - cy, v[0] - cx))
        poly = []
        for a, b in zip(reg, reg[1:] + reg[:1]):
            poly.append((clamp(a[0], 0, W), clamp(a[1], 0, H)))
            m = bend(a, b)
            if m: poly.append(m)
        # area centroid: what the piece turns about
        A = cxs = cys = 0
        for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
            cr = x0 * y1 - x1 * y0; A += cr; cxs += (x0 + x1) * cr; cys += (y0 + y1) * cr
        cells.append(dict(poly=poly, c=(cxs / (3 * A), cys / (3 * A)), area=abs(A) / 2))
    cells.sort(key=lambda c: -c["area"])                       # big pieces under, small ones over
    return cells, impact

def crack_tex(cells, impact):
    """The fracture lines as light: drawn additively for the first frames."""
    S = 2
    im = Image.new("L", (W * S, H * S), 0); d = ImageDraw.Draw(im)
    edge = lambda a, b: any(abs(a[i] - e) < 0.6 and abs(b[i] - e) < 0.6 for i, e in ((0, 0), (0, W), (1, 0), (1, H)))
    for c in cells:                                            # the breaks only, not the tile's own outline
        for a, b in zip(c["poly"], c["poly"][1:] + c["poly"][:1]):
            if not edge(a, b): d.line([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], fill=255, width=3 * S)
    core = im.filter(ImageFilter.GaussianBlur(1.2 * S)); glow = im.filter(ImageFilter.GaussianBlur(7 * S))
    yy, xx = np.mgrid[0:H * S, 0:W * S].astype(np.float32)
    near = np.clip(1.25 - np.hypot(xx - impact[0] * S, yy - impact[1] * S) / (190 * S), 0.25, 1)   # hottest at the impact
    a = np.clip(np.asarray(core, np.float32) / 255 * 1.4 + np.asarray(glow, np.float32) / 255 * 1.1, 0, 1) * near
    rgb = np.dstack([np.full_like(a, 255), 200 + 55 * a, 120 + 135 * a ** 2])
    return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8)).resize((W, H), Image.LANCZOS)

# ------------------------------------------------------------------ small textures
def noise(size, seed, octaves=(3, 6, 12, 24)):
    rng = np.random.default_rng(seed); acc = np.zeros((size, size), np.float32); tot = 0
    for i, o in enumerate(octaves):
        w = 1 / (i + 1)
        g = (rng.random((o, o)) * 255).astype(np.uint8)
        acc += np.asarray(Image.fromarray(g).resize((size, size), Image.BICUBIC), np.float32) / 255 * w; tot += w
    n = acc / tot
    return (n - n.min()) / (n.max() - n.min())

def dust_tex(seed, size=128):
    """A ragged puff of rock dust (not a smooth blob): lit from above, torn at its edge."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32); x, y = (xx - size / 2) / (size / 2), (yy - size / 2) / (size / 2)
    n = noise(size, seed); n2 = noise(size, seed + 3, (8, 16, 32))
    r = np.hypot(x, y) + (n - 0.5) * 0.55
    a = np.clip((0.86 - r) / 0.42, 0, 1) ** 1.2 * (0.55 + 0.45 * n2)
    light = np.clip(0.62 - y * 0.3 + (n2 - 0.5) * 0.4, 0, 1)
    rgb = np.dstack([118 + 110 * light, 98 + 100 * light, 76 + 88 * light])
    return Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8))

def streak_tex(w=96, h=20):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    u = xx / (w - 1); v = (yy - h / 2 + 0.5) / (h / 2)
    a = np.exp(-(v / 0.34) ** 2) * np.clip(u * 1.5, 0, 1) ** 1.6 * np.clip((1 - u) * 9, 0, 1)      # a hot head on the right, a tail behind
    head = np.exp(-((u - 0.86) / 0.07) ** 2 - (v / 0.5) ** 2)
    a = np.clip(a + head, 0, 1)
    return Image.fromarray(np.dstack([np.full((h, w), 255), 190 + 65 * head, 90 + 150 * head, a * 255]).astype(np.uint8))

def chip_tex(seed, w=36, h=20):
    """A splinter of timber / rock, outlined like the game's art."""
    rnd = random.Random(seed); S = 4
    im = Image.new("RGBA", (w * S, h * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    n = rnd.choice((4, 5))
    pts = [((w / 2 + math.cos(a) * w * 0.44 * rnd.uniform(0.6, 1)) * S, (h / 2 + math.sin(a) * h * 0.42 * rnd.uniform(0.6, 1)) * S)
           for a in sorted(rnd.uniform(0, 6.283) for _ in range(n))]
    base = rnd.choice(((92, 66, 44), (70, 50, 34), (104, 98, 92), (120, 86, 54)))
    d.polygon(pts, fill=base + (255,), outline=(20, 14, 10, 255))
    d.line(pts[:2], fill=tuple(min(255, v + 70) for v in base) + (255,), width=S)
    d.line(pts + pts[:1], fill=(20, 14, 10, 255), width=S)
    return im.resize((w, h), Image.LANCZOS)

def radial(size, power=2.0):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    a = np.clip(1 - np.hypot(xx - size / 2 + 0.5, yy - size / 2 + 0.5) / (size / 2), 0, 1) ** power
    return Image.fromarray(np.dstack([np.full((size, size, 3), 255, np.uint8), (a * 255).astype(np.uint8)]))

def flare_tex(size=128):
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32); x, y = xx - size / 2 + 0.5, yy - size / 2 + 0.5
    a = np.exp(-(np.hypot(x, y) / 9) ** 2)
    for ang, ln in ((0, 52), (math.pi / 2, 52), (math.pi / 4, 26), (-math.pi / 4, 26)):
        u = x * math.cos(ang) + y * math.sin(ang); v = -x * math.sin(ang) + y * math.cos(ang)
        a += 0.85 * np.exp(-(v / 1.7) ** 2 - (np.abs(u) / ln) ** 1.4 * 2.2)
    return Image.fromarray(np.dstack([np.full((size, size, 3), 255, np.uint8), (np.clip(a, 0, 1) * 255).astype(np.uint8)]))

# ------------------------------------------------------------------ the rig
def sx(x): return x - W / 2          # px -> skeleton (y up)
def sy(y): return H / 2 - y

def build(dst=DST, preview=False):
    art = statics()
    rig = Rig("shatter", W, H)
    for name, im in art.items(): rig.image(name, im)
    rig.image("dust_a", dust_tex(3)); rig.image("dust_b", dust_tex(17)); rig.image("streak", streak_tex())
    for i in range(3): rig.image(f"chip_{i}", chip_tex(40 + i))
    rig.image("glow", radial(96, 1.6)); rig.image("flare", flare_tex())

    # under the pieces: the light in the cracks and the dust; over them: splinters, sparks, the flare
    rig.bone("flash"); rig.slot("flash", "flash", "glow", color="ffd9a000", additive=True); rig.att("flash", "glow", 300, 300)
    NDUST, NCHIP, NSPARK = 3, 6, 6
    for i in range(NDUST):
        rig.bone(f"dust{i}"); rig.slot(f"dust{i}", f"dust{i}", fx=True, attachment="dust")
        rig.att(f"dust{i}", "dust", 128, 128, path=("dust_a", "dust_b")[i % 2])
    patterns = {}
    for p, seed in zip(PATTERNS, (7, 21, 44, 63)):
        cells, impact = fracture(seed)
        patterns[p] = (cells, impact)
        for i, c in enumerate(cells):
            b = f"{p}{i}"
            rig.bone(b, x=round(sx(c["c"][0]), 2), y=round(sy(c["c"][1]), 2)); rig.slot(b, b)
            n = len(c["poly"])
            pts = [(sx(x) - sx(c["c"][0]), sy(y) - sy(c["c"][1])) for x, y in c["poly"]] + [(0, 0)]
            uvs = [(x / W, y / H) for x, y in c["poly"]] + [(c["c"][0] / W, c["c"][1] / H)]
            tris = [(k, (k + 1) % n, n) for k in range(n)]
            for name in art:
                rig.mesh(b, name, name, pts, uvs, tris, n, W, H)
        rig.image(f"crack_{p}", crack_tex(cells, impact))
    rig.bone("crack"); rig.slot("crack", "crack", color="ffffff00", additive=True)
    for p in PATTERNS: rig.att("crack", f"crack_{p}", W, H)
    for i in range(NCHIP):
        rig.bone(f"chip{i}"); rig.slot(f"chip{i}", f"chip{i}", fx=True, attachment="chip")
        rig.att(f"chip{i}", "chip", 30, 17, path=f"chip_{i % 3}")
    for i in range(NSPARK):
        rig.bone(f"spark{i}"); rig.slot(f"spark{i}", f"spark{i}", fx=True, attachment="streak", color="ffc04000", additive=True)
        rig.att(f"spark{i}", "streak", 84, 16)
    rig.bone("flare"); rig.slot("flare", "flare", fx=True, attachment="flare", color="fff0d000", additive=True); rig.att("flare", "flare", 230, 230)

    def motion(a, p, seed):
        cells, impact = patterns[p]
        rnd = random.Random(seed)
        ix, iy = sx(impact[0]), sy(impact[1])
        fly = lambda t: max(0.0, t - CRACK)
        for i, c in enumerate(cells):
            b = f"{p}{i}"
            cx, cy = sx(c["c"][0]), sy(c["c"][1])
            dx, dy = cx - ix, cy - iy; dist = math.hypot(dx, dy) or 1
            ang = math.atan2(dy, dx) + rnd.uniform(-0.3, 0.3)
            speed = rnd.uniform(300, 560) * (1.15 - 0.45 * min(1, dist / 230))          # the pieces by the impact leave fastest
            vx, vy = math.cos(ang) * speed, math.sin(ang) * speed + rnd.uniform(120, 300)
            spin = rnd.choice((-1, 1)) * rnd.uniform(160, 520)
            flip = rnd.uniform(5, 11) if rnd.random() < 0.55 else 0                    # some turn over as they fly
            late = rnd.uniform(0, 0.035)
            def pos(t, vx=vx, vy=vy, dx=dx, dy=dy, dist=dist, late=late):
                k = min(1, t / CRACK); u = max(0.0, fly(t) - late)
                drag = (1 - math.exp(-2.6 * u)) / 2.6
                return (dx / dist * 3.5 * k + vx * drag, dy / dist * 3.5 * k + vy * drag - 0.5 * G * u * u)
            a.move(b, T, pos)
            a.rotate(b, T, lambda t, spin=spin, late=late: spin * max(0.0, fly(t) - late))
            def sc(t, flip=flip, late=late):
                u = max(0.0, fly(t) - late); s = 1 - 0.42 * (u / (T - CRACK)) ** 1.2
                return (s * (math.cos(flip * u) if flip else 1), s)
            a.scale(b, T, sc)
            # gone before the end
            a.rgba(b, (255, 255, 255), T, lambda t: 1 - smooth((t - 0.40) / 0.2))
        a.attach("crack", [(0, f"crack_{p}"), (0.22, None)])
        a.rgba("crack", (255, 244, 220), T, lambda t: min(1, t / 0.035) * (1 - smooth((t - CRACK) / 0.13)))
        a.scale("crack", T, lambda t: 1 + 0.10 * smooth((t - CRACK) / 0.14))
        a.move("flash", T, lambda t: (ix, iy)); a.move("flare", T, lambda t: (ix, iy))
        a.rgba("flash", (255, 217, 160), T, lambda t: 0.95 * min(1, t / 0.04) * (1 - smooth((t - 0.05) / 0.2)))
        a.scale("flash", T, lambda t: 0.45 + 1.0 * smooth(t / 0.2))
        a.rgba("flare", (255, 240, 208), T, lambda t: (1 - abs(t - CRACK) / 0.075) if abs(t - CRACK) < 0.075 else 0)
        a.scale("flare", T, lambda t: 0.5 + 0.9 * smooth(t / 0.13))
        a.rotate("flare", T, lambda t: 20 + 60 * t)
        for i in range(NDUST):
            ang = rnd.uniform(0, 6.283); d = rnd.uniform(18, 60); grow = rnd.uniform(1.0, 1.5); t0 = CRACK + rnd.uniform(-0.02, 0.05); rot = rnd.uniform(-40, 40)
            a.move(f"dust{i}", T, lambda t, ang=ang, d=d, t0=t0: (ix * 0.5 + math.cos(ang) * d * smooth((t - t0) / 0.4), iy * 0.5 + math.sin(ang) * d * smooth((t - t0) / 0.4) + 26 * max(0, t - t0)))
            a.scale(f"dust{i}", T, lambda t, grow=grow, t0=t0: 0.55 + grow * (1 - (1 - clamp((t - t0) / (T - t0))) ** 2))
            a.rotate(f"dust{i}", T, lambda t, rot=rot: rot * t)
            a.rgba(f"dust{i}", (255, 255, 255), T, lambda t, t0=t0: 0.5 * smooth((t - t0) / 0.06) * (1 - smooth((t - 0.2) / 0.3)))
        for i in range(NCHIP):
            ang = rnd.uniform(0, 6.283); speed = rnd.uniform(520, 900); spin = rnd.choice((-1, 1)) * rnd.uniform(500, 1100); s0 = rnd.uniform(0.7, 1.25)
            vx, vy = math.cos(ang) * speed, math.sin(ang) * speed + 220
            def pos(t, vx=vx, vy=vy):
                u = fly(t); drag = (1 - math.exp(-3.0 * u)) / 3.0
                return (ix + vx * drag, iy + vy * drag - 0.5 * G * u * u)
            a.move(f"chip{i}", T, pos); a.rotate(f"chip{i}", T, lambda t, spin=spin: spin * fly(t))
            a.scale(f"chip{i}", T, lambda t, s0=s0: s0 * (1 - 0.5 * fly(t) / (T - CRACK)))
            a.rgba(f"chip{i}", (255, 255, 255), T, lambda t: (1 if t >= CRACK else 0) * (1 - smooth((t - 0.42) / 0.18)))
        for i in range(NSPARK):
            ang = i * 6.283 / NSPARK + rnd.uniform(-0.4, 0.4); reach = rnd.uniform(150, 250); life = rnd.uniform(0.26, 0.4)
            def k(t, life=life): return clamp((t - CRACK) / life)
            a.const(f"spark{i}", T, rotation=round(math.degrees(ang), 1))
            a.move(f"spark{i}", T, lambda t, ang=ang, reach=reach, k=k: (ix + math.cos(ang) * reach * (1 - (1 - k(t)) ** 2.4), iy + math.sin(ang) * reach * (1 - (1 - k(t)) ** 2.4) - 60 * k(t) ** 2))
            a.scale(f"spark{i}", T, lambda t, k=k: (1.25 - 0.95 * k(t), 1.0 - 0.5 * k(t)))
            a.rgba(f"spark{i}", (255, 196, 80), T, lambda t, k=k: 0 if t < CRACK else (1 - k(t)) ** 0.7)

    for n, p in enumerate(PATTERNS):
        cells, _ = patterns[p]
        motion(rig.anim(f"break_{p}"), p, 100 + n)
        for name in art:
            a = rig.anim(f"sym_{name}_{p}")
            for i in range(len(cells)): a.attach(f"{p}{i}", [(0, name)])
    size = rig.save(dst, "shatter", webp=True)

    if preview:                                                # one-track copies, for the viewer
        pv = f"{ROOT}/preview/rigs/shatter_preview"
        for name, p in (("h1", "a"), ("K", "b"), ("h4", "c"), ("wild", "d")):
            a = rig.anim(f"preview_{name}_{p}"); motion(a, p, 100 + PATTERNS.index(p))
            for i in range(PIECES): a.d["slots"].setdefault(f"{p}{i}", {})["attachment"] = [{"time": 0, "name": name}]
        rig.save(pv, "shatter", webp=True)
    # the fracture patterns over a tile, to look at
    sheet = Image.new("RGB", (W * 4, H), (20, 16, 12))
    for n, p in enumerate(PATTERNS):
        cells, impact = patterns[p]
        im = art[("h1", "K", "h4", "wild")[n]].copy(); d = ImageDraw.Draw(im)
        for c in cells: d.line(c["poly"] + c["poly"][:1], fill=(255, 240, 200, 255), width=2)
        d.ellipse((impact[0] - 5, impact[1] - 5, impact[0] + 5, impact[1] + 5), fill=(255, 60, 40, 255))
        sheet.paste(im.convert("RGB"), (n * W, 0))
    os.makedirs(f"{ROOT}/preview/rigs", exist_ok=True)
    sheet.save(f"{ROOT}/preview/rigs/shatter_patterns.jpg", quality=90)
    return size

if __name__ == "__main__":
    size = build(preview="--preview" in sys.argv)
    js = os.path.getsize(f"{DST}/shatter.json") // 1024; wp = os.path.getsize(f"{DST}/shatter.webp") // 1024
    print("bsShatter", size, f"json {js} KB, page {wp} KB")
