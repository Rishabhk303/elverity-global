"""Illustrative product renders for the website (Blender / Cycles, CPU).

  docker build -t elverity-render tools/render
  docker run --rm -v "<project>/tools/render:/work" -v "<project>/public/images:/out" elverity-render python render.py [scene ...]

These are generic CG images, not photographs of any supplier's goods.
"""
import bpy, math, os, random, sys, time
from mathutils import Vector, noise, Matrix
from PIL import Image

OUT = os.environ.get("OUT", "/out")
SCALE = float(os.environ.get("SCALE", "1"))
SAMPLES = int(os.environ.get("SAMPLES", "48"))
S = lambda h: tuple(((c / 255) / 12.92 if c / 255 <= .04045 else ((c / 255 + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) for i in (0, 2, 4)))

# ---------- scene ----------
def reset(bg="E9EFE8"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(7)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 7
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.95, .97, 1, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = .55
    # seamless backdrop
    prof = [(-14, 0), (5, 0)] + [(5 + 4 * math.sin(a), 4 - 4 * math.cos(a)) for a in [i * math.pi / 32 for i in range(1, 17)]] + [(9, 18)]
    vs = [(x, y, z) for y, z in prof for x in (-26, 26)]
    fs = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
    add_mesh("backdrop", vs, fs, plain(bg, .95), smooth=180)
    light((-5, -5, 7), 5, 620, (1, .96, .9)); light((6, -3, 4), 5, 190, (.9, .95, 1)); light((0, 2, 8), 4, 190, (1, 1, 1))

def light(loc, size, power, col):
    d = bpy.data.lights.new("l", "AREA"); d.energy = power; d.size = size; d.color = col
    o = bpy.data.objects.new("l", d); o.location = loc
    o.rotation_euler = (Vector((0, 0, .8)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)

def camera(loc, target, lens=70):
    d = bpy.data.cameras.new("c"); d.lens = lens
    o = bpy.data.objects.new("c", d); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o); bpy.context.scene.camera = o

def save(name, w, h):
    r = bpy.context.scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, int(100 * SCALE)
    r.filepath = f"/tmp/{name}.png"; bpy.ops.render.render(write_still=True)
    os.makedirs(OUT, exist_ok=True)
    Image.open(r.filepath).convert("RGB").save(f"{OUT}/{name}.webp", quality=88, method=6)

# ---------- materials ----------
def base(rough=.6, metal=0):
    m = bpy.data.materials.new("m"); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    return m, m.node_tree, b

def plain(h, rough=.6, metal=0):
    m, _, b = base(rough, metal); b.inputs["Base Color"].default_value = (*S(h), 1); return m

def coords(t, scale=(1, 1, 1)):
    c = t.nodes.new("ShaderNodeTexCoord"); mp = t.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale
    t.links.new(c.outputs["Object"], mp.inputs[0]); return c, mp

def bump(t, b, src, strength, dist=.02):
    n = t.nodes.new("ShaderNodeBump"); n.inputs["Strength"].default_value = strength; n.inputs["Distance"].default_value = dist
    t.links.new(src, n.inputs["Height"]); t.links.new(n.outputs[0], b.inputs["Normal"])

def mix(t, fac, a, b):
    n = t.nodes.new("ShaderNodeMix"); n.data_type = "RGBA"
    for sock, v in ((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b)):
        if hasattr(v, "links"): t.links.new(v, sock)
        else: sock.default_value = v
    return n.outputs[2]

def mth(t, op, a, b=0.0):
    n = t.nodes.new("ShaderNodeMath"); n.operation = op
    for i, v in enumerate((a, b)):
        if hasattr(v, "links"): t.links.new(v, n.inputs[i])
        else: n.inputs[i].default_value = v
    return n.outputs[0]

def paper(h="BFA17F", vary=.16, pattern=None, ink="4F6B58", ink2="F3EFE6"):
    """Fibrous paper; optional printed geometry in object space."""
    m, t, b = base(.86)
    _, mp = coords(t, (14, 14, 46)); n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3; n.inputs["Detail"].default_value = 8
    t.links.new(mp.outputs[0], n.inputs["Vector"])
    c = S(h); dark = tuple(x * (1 - vary * 1.6) for x in c); lite = tuple(min(1, x * (1 + vary)) for x in c)
    col = mix(t, n.outputs[0], (*dark, 1), (*lite, 1))
    if pattern:
        cc = t.nodes.new("ShaderNodeTexCoord"); s = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(cc.outputs["Object"], s.inputs[0])
        for kind, *a in pattern:
            use = ink if kind[-1] != "2" else ink2
            k = kind.rstrip("2")
            if k == "band": f = mth(t, "MULTIPLY", mth(t, "GREATER_THAN", s.outputs[2], a[0]), mth(t, "LESS_THAN", s.outputs[2], a[1]))
            elif k == "disc":
                dx = mth(t, "SUBTRACT", s.outputs[0], a[0]); dz = mth(t, "SUBTRACT", s.outputs[2], a[1])
                f = mth(t, "LESS_THAN", mth(t, "SQRT", mth(t, "ADD", mth(t, "MULTIPLY", dx, dx), mth(t, "MULTIPLY", dz, dz))), a[2])
            elif k == "stripes":  # vertical, by angle
                ang = mth(t, "ARCTAN2", s.outputs[1], s.outputs[0])
                f = mth(t, "GREATER_THAN", mth(t, "SINE", mth(t, "MULTIPLY", ang, a[2])), .0)
                f = mth(t, "MULTIPLY", f, mth(t, "MULTIPLY", mth(t, "GREATER_THAN", s.outputs[2], a[0]), mth(t, "LESS_THAN", s.outputs[2], a[1])))
            col = mix(t, f, col, (*S(use), 1))
    t.links.new(col, b.inputs["Base Color"]); bump(t, b, n.outputs[0], .22, .012)
    return m

def foil(rough=.24, crinkle=.35, scale=5):
    m, t, b = base(rough, 1); b.inputs["Base Color"].default_value = (.86, .87, .88, 1)
    _, mp = coords(t); v = t.nodes.new("ShaderNodeTexVoronoi"); v.inputs["Scale"].default_value = scale; v.feature = "SMOOTH_F1"
    n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale * 1.6; n.inputs["Detail"].default_value = 3
    t.links.new(mp.outputs[0], v.inputs["Vector"]); t.links.new(mp.outputs[0], n.inputs["Vector"])
    bump(t, b, mth(t, "ADD", v.outputs[0], n.outputs[0]), crinkle, .05); return m

def wood():
    m, t, b = base(.45); _, mp = coords(t, (1, 7, 7)); n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 2.2; n.inputs["Detail"].default_value = 6
    t.links.new(mp.outputs[0], n.inputs["Vector"]); t.links.new(mix(t, n.outputs[0], (*S("7A5534"), 1), (*S("C79B6B"), 1)), b.inputs["Base Color"]); return m

KRAFT = lambda: paper()
WHITE = lambda: paper("E7E4DC", .04)
SAGE = lambda: paper("B4C0B1", .06)

# ---------- geometry ----------
def add_mesh(name, vs, fs, mat, smooth=35, solid=0, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.validate()
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.update()
    if smooth < 180: me.set_sharp_from_angle(angle=math.radians(smooth))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler, o.scale = loc, [math.radians(r) for r in rot], (scale,) * 3
    me.materials.append(mat)
    if solid: md = o.modifiers.new("s", "SOLIDIFY"); md.thickness = solid; md.offset = 0
    if bevel: md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "ANGLE"
    return o

def group(objs, loc, rz=0, scale=1, rx=0, ry=0):
    e = bpy.data.objects.new("g", None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = [math.radians(a) for a in (rx, ry, rz)]; e.scale = (scale,) * 3; return e

def rings(name, loops, mat, close_bottom=False, close_top=False, **k):
    n = len(loops[0]); vs = [p for l in loops for p in l]; fs = []
    for i in range(len(loops) - 1):
        for j in range(n): a, b = i * n + j, i * n + (j + 1) % n; fs.append((a, b, b + n, a + n))
    if close_bottom: fs.append(tuple(range(n))[::-1])
    if close_top: fs.append(tuple(range((len(loops) - 1) * n, len(loops) * n)))
    return add_mesh(name, vs, fs, mat, **k)

def lathe(prof, mat, segs=128, mod=None, **k):
    f = mod or (lambda a, r, z: (r, z)); loops = []
    for r, z in prof:
        l = []
        for j in range(segs):
            a = 2 * math.pi * j / segs; rr, zz = f(a, r, z); l.append((rr * math.cos(a), rr * math.sin(a), zz))
        loops.append(l)
    return rings("lathe", loops, mat, **k)

def curve(paths, r, mat):
    c = bpy.data.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 3; c.use_fill_caps = True
    for p in paths:
        s = c.splines.new("POLY"); s.points.add(len(p) - 1)
        for i, q in enumerate(p): s.points[i].co = (*q, 1)
        s.use_smooth = True
    o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.materials.append(mat); return o

def arch(a, z0, z1, y, n=160, sq=3.2):
    """Inverted-U handle path in the xz plane."""
    pts = []
    for i in range(n + 1):
        t = math.pi * i / n; c, s = math.cos(t), math.sin(t)
        x = -a * math.copysign(abs(c) ** (2 / sq), c); z = z0 + (z1 - z0) * abs(s) ** (2 / sq); pts.append(Vector((x, y, z)))
    # resample evenly
    L = [0]
    for i in range(n): L.append(L[-1] + (pts[i + 1] - pts[i]).length)
    out = []; j = 0
    for i in range(n + 1):
        d = L[-1] * i / n
        while j < n - 1 and L[j + 1] < d: j += 1
        out.append(pts[j].lerp(pts[j + 1], (d - L[j]) / max(1e-6, L[j + 1] - L[j])))
    return out

def bag(w=1.6, d=.8, h=2.1, mat=None, handles=None, serrated=False, gus=.34, hmat=None, seed=0, hh=.62):
    mat = mat or KRAFT(); nx, ns, nz = 48, 16, 50; loops = []
    for k in range(nz + 1):
        u = k / nz; z = h * u; g = gus * d * u ** 1.6; pinch = 1 - .16 * u ** 2
        dy = d / 2 * pinch; ring = []
        def P(x, y, z=z):
            q = noise.noise(Vector((x * 1.5 + seed, y * 1.5, z * 1.3))) * .035 * min(1, u * 5)
            q2 = noise.noise(Vector((x * 5 + seed, y * 4, z * 4 + 9))) * .008 * min(1, u * 5)
            return (x + q * .4, y + (q + q2) * (1 if y > 0 else -1), z)
        for i in range(nx): x = -w / 2 + w * i / nx; ring.append(P(x, -dy))
        for i in range(ns): v = i / ns; ring.append(P(w / 2 - g * (1 - abs(2 * v - 1)), -dy + 2 * dy * v))
        for i in range(nx): x = w / 2 - w * i / nx; ring.append(P(x, dy))
        for i in range(ns): v = i / ns; ring.append(P(-w / 2 + g * (1 - abs(2 * v - 1)), dy - 2 * dy * v))
        if serrated and k == nz: ring = [(x, y, z + (.022 if i % 2 else -.022)) for i, (x, y, z) in enumerate(ring)]
        loops.append(ring)
    o = [rings("bag", loops, mat, close_bottom=True, smooth=28, solid=.011)]
    if not serrated:  # folded top hem line
        pass
    yb = d / 2 * .84 - .035
    if handles == "twist":
        for sgn in (-1, 1):
            p = arch(w * .2, h - .32, h + hh, sgn * yb); st = [[], []]
            for i, c in enumerate(p):
                t = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); n = t.cross(Vector((0, 1, 0)))
                lean = Vector((0, sgn * -.10 * max(0, c.z - h) / hh, 0))
                for s in (0, 1): f = i * .62 + s * math.pi; st[s].append(c + lean + (n * math.cos(f) + Vector((0, 1, 0)) * math.sin(f)) * .017)
            o.append(curve(st, .021, hmat or paper("CBAE8E")))
    if handles == "flat":
        for sgn in (-1, 1):
            p = arch(w * .19, h - .3, h + hh * .85, sgn * yb, sq=5); vs = []; W = .062
            for i, c in enumerate(p):
                t = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); n = t.cross(Vector((0, 1, 0)))
                l = Vector((0, sgn * -.06 * max(0, c.z - h) / hh, 0)); vs += [c + n * W + l, c - n * W + l]
            o.append(add_mesh("strip", vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(p) - 1)], hmat or paper("CBAE8E"), smooth=0, solid=.014))
    return o

def cup(kind="single", h=1.1, mat=None, rt=.43, rb=.295, sleeve=None):
    mat = mat or WHITE(); r = lambda z: rb + (rt - rb) * z / h; th = .012
    prof = [(0, .05), (rb - .02, .05), (rb - .012, 0), (rb, 0)] + [(r(h * i / 24), h * i / 24) for i in range(1, 25)]
    prof += [(rt + .022 * math.sin(a), h + .02 - .022 * math.cos(a)) for a in [i * math.pi / 8 for i in range(1, 9)]]
    prof += [(rt - .008 - .01 * i / 3, h + .03 - .02 * i / 3) for i in range(4)] + [(r(h * i / 24) - th, h * i / 24) for i in range(24, 1, -1)] + [(0, h / 24)]
    o = [lathe(prof, mat, 160, smooth=50)]
    if kind in ("double", "ripple"):
        z0, z1 = (.05, h * .9) if kind == "double" else (.06, h * .86); amp = 0 if kind == "double" else .013; off = .03
        def m(a, rr, z): return (rr + amp * math.sin(a * 46), z)
        p = [(r(z0) + .001, z0)] + [(r(z0 + (z1 - z0) * i / 20) + off, z0 + (z1 - z0) * i / 20) for i in range(21)] + [(r(z1) + .001, z1)]
        o.append(lathe(p, sleeve or KRAFT(), 46 * 10, m, smooth=50))
    return o

def rrect(hx, hy, rad, n=24, m=30):
    """Rounded rectangle, evenly walked, with outward normals."""
    pts = []
    for (cx, cy, a0, (dx, dy), L) in ((hx - rad, hy - rad, 0, (-1, 0), 2 * (hx - rad)), (-hx + rad, hy - rad, 90, (0, -1), 2 * (hy - rad)), (-hx + rad, -hy + rad, 180, (1, 0), 2 * (hx - rad)), (hx - rad, -hy + rad, 270, (0, 1), 2 * (hy - rad))):
        for i in range(n): a = math.radians(a0 + 90 * i / n); pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a), math.cos(a), math.sin(a)))
        a = math.radians(a0 + 90); sx, sy = cx + rad * math.cos(a), cy + rad * math.sin(a)
        for i in range(m): pts.append((sx + dx * L * i / m, sy + dy * L * i / m, math.cos(a), math.sin(a)))
    return pts

def tray(hx=.95, hy=.65, h=.42, mat=None, wrinkle=.011):
    mat = mat or foil(.27, .12, 7); base_ = rrect(hx, hy, .2, 24, 60)
    def loop(off, z, wr=0): return [(x + nx * (off + wr * math.sin(i * 1.57)), y + ny * (off + wr * math.sin(i * 1.57)), z) for i, (x, y, nx, ny) in enumerate(base_)]
    L = [loop(.09, h - .035), loop(.105, h - .015), loop(.09, h), loop(.02, h), loop(0, h - .01)]
    L += [loop(-.16 * t, h - .01 - (h - .04) * t, wrinkle) for t in [i / 14 for i in range(1, 15)]] + [loop(-.2, .008), loop(-.28, 0), loop(-.3, .012)]
    c = [(x * .55, y * .5, .012) for x, y, _, _ in base_]; L.append(c)
    return [rings("tray", L, mat, close_top=True, smooth=60, solid=.006)]

def plate(R=1.0, mat=None, ribs=36, amp=.012):
    p = [(0, .04), (R * .58, .04), (R * .64, .05), (R * .7, .1), (R * .74, .135), (R * .8, .15), (R * .97, .19), (R, .185), (R * 1.0, .17)]
    fine = []
    for (a, b), (c, d) in zip(p, p[1:]): fine += [(a + (c - a) * i / 6, b + (d - b) * i / 6) for i in range(6)]
    def m(a, r, z): k = max(0, min(1, (r / R - .76) / .08)); return (r, z + k * amp * math.sin(a * ribs))
    return [lathe(fine + [p[-1]], mat or WHITE(), 432, m, smooth=60, solid=.014)]

def compartment(mat=None, hx=1.2, hy=.9):
    wells = [(-.02, -.36, .99, .36), (-.54, .42, .46, .3), (.52, .42, .46, .3)]
    def H(x, y):
        z = .2
        for cx, cy, wx, wy in wells:
            r = .16; qx, qy = abs(x - cx) - wx + r, abs(y - cy) - wy + r
            sd = math.hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r
            t = max(0, min(1, -sd / .13 + .12)); z = min(z, .22 - .20 * t * t * (3 - 2 * t))
        return z
    b = rrect(hx, hy, .24, 20, 50); L = [[(x * 1.0 + nx * .012, y + ny * .012, .15) for x, y, nx, ny in b]]
    for i in range(110): s = 1 - i / 110; L.append([(x * s, y * s, H(x * s, y * s)) for x, y, _, _ in b])
    return [rings("comp", L, mat or WHITE(), close_top=True, smooth=70, solid=.014)]

def boxy(sx, sy, sz, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.008):
    x, y = sx / 2, sy / 2; vs = [(a, b, c) for c in (0, sz) for a, b in ((-x, -y), (x, -y), (x, y), (-x, y))]
    return add_mesh("box", vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, loc=loc, rot=rot, bevel=bevel)

def foodbox(mat=None, w=1.3, d=1.0, h=.5, lid=118):
    mat = mat or KRAFT(); t = .1; q = lambda s, z: [(-w / 2 + s, -d / 2 + s, z), (w / 2 - s, -d / 2 + s, z), (w / 2 - s, d / 2 - s, z), (-w / 2 + s, d / 2 - s, z)]
    vs = q(t, 0) + q(0, h); o = [add_mesh("fb", vs, [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, solid=.016, bevel=.006)]
    # lid hinged on the back edge, with short folded sides
    L = [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, -d, 0), (-w / 2, -d, 0), (w / 2 - .02, -.05, -.16), (w / 2 - .02, -d + .05, -.16), (-w / 2 + .02, -.05, -.16), (-w / 2 + .02, -d + .05, -.16), (-w / 2 + .12, -d - .03, -.2), (w / 2 - .12, -d - .03, -.2)]
    o.append(add_mesh("lid", L, [(0, 1, 2, 3), (1, 4, 5, 2), (0, 3, 7, 6), (3, 2, 9, 8)], mat, solid=.016, loc=(0, d / 2, h), rot=(-lid, 0, 0), bevel=.006)); return o

def bowl(R=.62, h=.42, mat=None):
    p = [(0, .03), (R * .62, .03), (R * .64, 0), (R * .67, 0)] + [(R * (.67 + .33 * (i / 12) ** .85), h * i / 12) for i in range(1, 13)] + [(R + .02, h + .01), (R + .01, h + .028), (R - .015, h + .02)] + [(R * (.67 + .33 * (i / 12) ** .85) - .016, h * i / 12) for i in range(12, 0, -1)] + [(0, .045)]
    return [lathe(p, mat or KRAFT(), 160, smooth=50)]

def roll(L=2.0, R=.27, sheet=1.5, fm=None):
    fm = fm or foil(.2, .1, 3); o = []
    f = lathe([(R * .45, -L / 2), (R, -L / 2), (R, L / 2), (R * .45, L / 2)], fm, 160, smooth=30); core = lathe([(R * .36, -L / 2 - .05), (R * .46, -L / 2 - .05), (R * .46, L / 2 + .05), (R * .36, L / 2 + .05), (R * .36, -L / 2 - .05)], paper("A98360"), 96, smooth=30)
    for q in (f, core): q.rotation_euler = (0, math.pi / 2, 0); q.location = (0, 0, R)
    n, m = 90, 70; vs = []
    for i in range(n + 1):
        u = i / n
        for j in range(m + 1):
            x = -L / 2 + L * j / m; y = -sheet * u; z = .006 + max(0, (noise.noise(Vector((x * 2.2, y * 2.2, 3))) + .25) * .06 * u) + (.10 * max(0, u - .82) / .18) ** 1.4
            vs.append((x, y, z))
    s = add_mesh("sheet", vs, [(i * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j + 1, (i + 1) * (m + 1) + j) for i in range(n) for j in range(m)], foil(.2, .22, 4), smooth=180)
    return [f, core, s]

def sheets(n=22, w=1.5, d=1.2):
    o = []; m = foil(.2, .05, 2)
    for i in range(n): o.append(boxy(w, d, .008, m, (random.uniform(-.018, .018), random.uniform(-.018, .018), i * .0125), (0, 0, random.uniform(-.9, .9)), 0))
    N = 80; vs = []
    for i in range(N + 1):
        for j in range(N + 1):
            x, y = -w / 2 + w * i / N, -d / 2 + d * j / N; c = max(0, (x / w + .5) + (-y / d + .5) - 1.25)
            vs.append((x - c * .25, y + c * .2, n * .0125 + .012 + c * c * .95 + (noise.noise(Vector((x * 3, y * 3, 1))) + .4) * .018))
    o.append(add_mesh("top", vs, [(i * (N + 1) + j, (i + 1) * (N + 1) + j, (i + 1) * (N + 1) + j + 1, i * (N + 1) + j + 1) for i in range(N) for j in range(N)], foil(.19, .25, 4), smooth=180)); return o

def heap(R, h, n, col, size, z0, rough=.5):
    m = plain(col, rough); segs = 10; o = []
    vs = []; fs = []
    for i in range(7):
        for j in range(segs): a, b = math.pi * i / 6, 2 * math.pi * j / segs; vs.append((size[0] * math.cos(a), size[1] * math.sin(a) * math.cos(b), size[1] * math.sin(a) * math.sin(b)))
    for i in range(6):
        for j in range(segs): fs.append((i * segs + j, i * segs + (j + 1) % segs, (i + 1) * segs + (j + 1) % segs, (i + 1) * segs + j))
    first = add_mesh("g", vs, fs, m, smooth=180); me = first.data; o.append(first)
    for k in range(n):
        q = first if k == 0 else bpy.data.objects.new("g", me)
        if k: bpy.context.collection.objects.link(q); o.append(q)
        r = R * math.sqrt(random.random()); a = random.random() * 6.283
        q.location = (r * math.cos(a), r * math.sin(a), z0 + h * (1 - (r / R) ** 2) + random.uniform(-.02, .01)); q.rotation_euler = (random.uniform(-.5, .5), random.uniform(-.5, .5), random.random() * 6.28)
    o.append(lathe([(0, z0 + h - .03)] + [(R * i / 10, z0 + h * (1 - (i / 10) ** 2) - .03) for i in range(1, 11)], m, 48, smooth=180)); return o

def hexprism(r, h, mat, hole=0):
    pr = lambda R, z: [(R * math.cos(math.pi / 3 * (j // 8) + math.pi / 3 * (j % 8) / 8) if False else 0, 0, z) for j in range(48)]
    def hx(R, z):
        l = []
        for j in range(48):
            a = 2 * math.pi * j / 48; k = (a % (math.pi / 3)) - math.pi / 6; q = R * math.cos(math.pi / 6) / math.cos(k); l.append((q * math.cos(a), q * math.sin(a), z))
        return l
    ci = lambda R, z: [(R * math.cos(2 * math.pi * j / 48), R * math.sin(2 * math.pi * j / 48), z) for j in range(48)]
    if hole: return rings("nut", [ci(hole, 0), ci(r * .84, 0), hx(r, h * .12), hx(r, h * .88), ci(r * .84, h), ci(hole, h), ci(hole, 0)], mat, smooth=25)
    return rings("hex", [hx(r, 0), hx(r, h * .85), ci(r * .84, h)], mat, close_bottom=True, close_top=True, smooth=25)

def bolt(mat, r=.16, L=1.2):
    p = [(0, 0), (r * .8, 0)]; n = 26
    for i in range(n): z = .05 + (L * .65) * i / n; p += [(r, z), (r * .84, z + L * .65 / n / 2)]
    p += [(r, L * .7), (r, L)]
    a = lathe(p, mat, 64, smooth=20); b = hexprism(r * 1.9, r * 1.2, mat); b.location = (0, 0, L); return [a, b]

def spanner(mat, L=3.0):
    def flat(polys, ext=.07):
        c = bpy.data.curves.new("s", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = ext; c.bevel_depth = .025; c.bevel_resolution = 3
        for p in polys:
            s = c.splines.new("POLY"); s.points.add(len(p) - 1); s.use_cyclic_u = True
            for i, q in enumerate(p): s.points[i].co = (*q, 0, 1)
        o = bpy.data.objects.new("s", c); bpy.context.collection.objects.link(o); c.materials.append(mat); return o
    R, g = .42, .2; a0 = math.asin(g / R); arc = [(R * math.cos(a), R * math.sin(a)) for a in [a0 + (2 * math.pi - 2 * a0) * i / 60 for i in range(61)]]
    head = flat([arc + [(-.06, -g), (-.16, -g * .5), (-.16, g * .5), (-.06, g)]]); head.rotation_euler = (0, 0, math.radians(15))
    ring = flat([[(-L + .36 * math.cos(i * math.pi / 32), .36 * math.sin(i * math.pi / 32)) for i in range(64)], [(-L + .22 * math.cos(i * math.pi / 3), .22 * math.sin(i * math.pi / 3)) for i in range(6)]])
    shaft = flat([[(-L + .3, -.13), (-.3, -.17), (-.3, .17), (-L + .3, .13)]], .04)
    return [head, ring, shaft]

def bearing(R=.6):
    st = plain("C9CDD0", .16, 1); o = [lathe([(R * .82, 0), (R, .02), (R, .28), (R * .82, .3), (R * .8, .15), (R * .82, 0)], st, 128, smooth=30), lathe([(R * .42, .02), (R * .6, 0), (R * .62, .15), (R * .6, .3), (R * .42, .28), (R * .42, .02)], st, 128, smooth=30), lathe([(R * .6, .1), (R * .82, .1)], plain("3A4643", .5), 96)]
    for i in range(11):
        a = 2 * math.pi * i / 11; o.append(lathe([(.085 * math.sin(t), -.085 * math.cos(t)) for t in [j * math.pi / 16 for j in range(17)]], plain("E3E6E8", .07, 1), 32, smooth=180, loc=(R * .71 * math.cos(a), R * .71 * math.sin(a), .2)))
    return o

def carton(w=2.5, d=1.8, h=1.05):
    m = paper("C6A985", .1); T = .05; o = [boxy(w, d, .04, m), boxy(w, T, h, m, (0, -d / 2, 0)), boxy(w, T, h, m, (0, d / 2, 0)), boxy(T, d, h, m, (-w / 2, 0, 0)), boxy(T, d, h, m, (w / 2, 0, 0))]
    f = .62
    o += [boxy(w - .04, f, .035, m, (0, -d / 2 - f / 2 * .80, h - .23), (40, 0, 0)), boxy(w - .04, f, .035, m, (0, d / 2 + f / 2 * .7, h + .22), (42, 0, 0)), boxy(f, d - .04, .035, m, (-w / 2 - f / 2 * .88, 0, h - .16), (0, -28, 0)), boxy(f, d - .04, .035, m, (w / 2 + f / 2 * .88, 0, h - .16), (0, 28, 0))]
    return o

PRINT = lambda: paper("F0EDE4", .03, [("band", 0, .62), ("disc", 0, .62, .5), ("disc2", 0, .62, .27)], "7D9084", "D8BFA2")
PCUP = lambda: paper("F1EFE9", .03, [("stripes", .16, .84, 14)], "9DB0A2")

# ---------- scenes ----------
BG = {"sage": "DFE9DE", "blue": "E1EAEE", "cream": "F0EBE2"}
def cam_product(z=.95, dist=8.6, lens=72, up=2.6): camera((0, -dist, up), (0, 0, z), lens)
def sc_hero():
    reset("E4ECE3")
    group(bag(1.7, .85, 2.3, handles="twist"), (-1.35, .75, 0), 16); group(bag(1.25, .7, 1.65, PRINT(), "flat", seed=4, hmat=WHITE()), (.35, 1.15, 0), -12)
    group(cup("ripple"), (.38, -.42, 0), 0, .86); group(cup("single", mat=PCUP()), (1.12, -.08, 0), 0, .8); group(cup("double", sleeve=SAGE()), (-.32, -.75, 0), 0, .68)
    group(tray(), (2.25, .35, 0), -20, .72); group(tray(), (2.25, .35, .13), -17, .72); group(tray(), (2.25, .35, .26), -21, .72)
    group(roll(1.5, .2, .9), (1.75, -1.05, 0), 22, .9)
    group(plate(), (-1.75, -.95, 0), 0, .62); group(plate(), (-1.75, -.95, .05), 9, .62); group(plate(), (-1.74, -.95, .1), 4, .62)
    camera((.2, -11, 3.5), (.22, 0, 1.08), 66); save("hero", 1600, 1200)
    c = bpy.context.scene.camera.data; c.lens = 42; c.shift_x = -.2; c.shift_y = .02; save("hero-wide", 2400, 1200)
def sc_sample_box():
    reset(BG["blue"]); group(carton(), (0, 0, 0), 24)
    group(bag(1.0, .5, 1.5, handles="twist", hh=.4), (-.5, .42, .06), 26); group(bag(.75, .45, 1.25, SAGE(), serrated=True, seed=3), (.42, .72, .06), 14)
    group(cup("ripple"), (.62, .02, .45), 0, .85); group(cup("single"), (-.12, -.32, .4), 0, .85); group(tray(), (.2, -1.95, 0), 14, .62); group(cup("double", sleeve=SAGE()), (1.75, -1.5, 0), 0, .72)
    camera((0, -10.2, 4.5), (.08, -.3, .75), 68); save("sample-box", 1500, 1200)
def sc_cat_paper_bags():
    reset(BG["sage"]); group(bag(1.6, .8, 2.2, handles="twist"), (-.95, .5, 0), 18); group(bag(1.15, .65, 1.6, SAGE(), "flat", seed=5, hmat=WHITE()), (.65, .15, 0), -14); group(bag(.8, .5, 1.25, WHITE(), serrated=True, seed=2), (-.12, -.75, 0), 8)
    camera((0, -9.4, 2.9), (-.08, 0, 1.12), 66); save("category-paper-bags", 1200, 960)
def sc_cat_paper_cups():
    reset(BG["cream"]); group(cup("ripple"), (-.75, .1, 0), 0, 1.35); group(cup("double", sleeve=SAGE()), (.42, .35, 0), 0, 1.15); group(cup("single"), (.05, -.75, 0), 0, .95); group(cup("single", mat=PCUP()), (1.25, -.4, 0), 0, .85)
    camera((0, -8.2, 2.7), (.18, 0, .66), 72); save("category-paper-cups", 1200, 960)
def sc_cat_food():
    reset(BG["blue"])
    for i in range(6): group(plate(), (-1.0, .5, .045 * i), i * 7, .92)
    group(compartment(), (1.0, -.5, 0), -14, .82); group(bowl(), (-.75, -1.05, 0), 0, .72); group(foodbox(), (1.0, 1.15, 0), -14, .9)
    camera((0, -8.6, 4.6), (.02, 0, .34), 66); save("category-food-packaging", 1200, 960)
def sc_cat_foil():
    reset(BG["sage"]); group(roll(2.0, .29, 1.4), (-.75, .3, 0), 16); 
    for i in range(4): group(tray(), (1.5, .75, .12 * i), -18 + i, .78)
    group(tray(), (1.05, -.85, 0), 12, .62); camera((0, -8.8, 3.7), (.12, 0, .32), 70); save("category-aluminium-foil", 1200, 960)
def sc_agri():
    reset(BG["cream"]); w = wood()
    def bw(R, loc, col, sz, n, rough=.5):
        o = [lathe([(0, 0), (R * .55, 0), (R * .85, .2 * R), (R, .55 * R), (R * .97, .6 * R), (R * .92, .56 * R), (R * .78, .25 * R), (0, .1 * R)], w, 128, smooth=60)] + heap(R * .9, R * .32, n, col, sz, R * .48, rough); group(o, loc)
    bw(1.0, (-.85, .35, 0), "EFE6D2", (.062, .02), 2600, .4); bw(.78, (.95, .55, 0), "B47B54", (.036, .03), 2300); bw(.62, (.3, -.95, 0), "7F8A66", (.04, .034), 1500)
    for k in range(40): o = heap(.01, 0, 1, "EFE6D2", (.062, .02), .022, .4); [setattr(q, "location", (random.uniform(-1.9, -.4), random.uniform(-1.5, -.95), .02)) for q in o[:1]]; bpy.data.objects.remove(o[-1])
    camera((0, -8.4, 4.7), (.03, 0, .3), 72); save("category-agricultural", 1200, 960)
def sc_tools():
    reset(BG["blue"]); st = plain("B9BFC2", .24, 1); br = plain("C2A67E", .28, 1)
    group(spanner(st), (1.35, .85, .1), 24, .95); group(bearing(), (.95, -.45, 0), 0, .95); group(bearing(.4), (.5, -1.35, 0), 0, .9)
    group(bolt(st), (-1.35, -1.4, .29), 112, 1, 90); group(bolt(br, .13, .9), (-1.55, .5, .24), 100, 1, 90)
    for x, y, r, m in ((1.75, .35, .27, br), (-.1, -.35, .3, st), (1.9, -.75, .2, st), (-.7, -.55, .22, br)): group([hexprism(r, r * .75, m, r * .55)], (x, y, 0), x * 40)
    camera((0, -8.4, 5), (.02, -.05, .1), 72); save("category-industrial", 1200, 960)

def product(name, bg, objs_fn, z=.95, dist=8.6, up=2.6, lens=72):
    def f(): reset(BG[bg]); objs_fn(); cam_product(z, dist, lens, up); save(name, 1000, 1000)
    return f
G = group
SC = {
 "hero": sc_hero, "sample-box": sc_sample_box, "category-paper-bags": sc_cat_paper_bags, "category-paper-cups": sc_cat_paper_cups, "category-food-packaging": sc_cat_food, "category-aluminium-foil": sc_cat_foil, "category-agricultural": sc_agri, "category-industrial": sc_tools,
 "kraft-paper-bags": product("kraft-paper-bags", "sage", lambda: (G(bag(1.7, .8, 2.0, handles="twist", seed=1), (-.2, .3, 0), 20), G(bag(.95, .5, 1.2, serrated=True, seed=8), (.85, -.55, 0), -10)), 1.15, 10.4),
 "twisted-handle-paper-bags": product("twisted-handle-paper-bags", "sage", lambda: G(bag(1.7, .85, 2.0, WHITE(), "twist", hmat=WHITE()), (0, 0, 0), 24), 1.25, 10.2),
 "flat-handle-paper-bags": product("flat-handle-paper-bags", "blue", lambda: G(bag(1.7, 1.0, 1.75, handles="flat", seed=6), (0, 0, 0), -24), 1.1, 9.8),
 "sos-paper-bags": product("sos-paper-bags", "sage", lambda: (G(bag(1.1, .7, 2.0, serrated=True, seed=2), (-.4, .3, 0), 24), G(bag(.85, .55, 1.4, WHITE(), serrated=True, seed=9), (.6, -.35, 0), 12)), .98, 9.2),
 "takeaway-paper-bags": product("takeaway-paper-bags", "cream", lambda: (G(bag(1.9, 1.15, 1.5, handles="flat", seed=3), (-.1, .4, 0), 16), G(cup("double", sleeve=SAGE()), (.95, -.75, 0), 0, .72)), .95, 10),
 "custom-printed-paper-bags": product("custom-printed-paper-bags", "sage", lambda: G(bag(1.6, .8, 2.0, PRINT(), "twist", hmat=WHITE(), seed=5), (0, 0, 0), 20), 1.25, 10.2),
 "retail-shopping-bags": product("retail-shopping-bags", "blue", lambda: (G(bag(1.4, .6, 1.8, SAGE(), "twist", hmat=WHITE(), seed=7), (-.45, .3, 0), 18), G(bag(1.0, .5, 1.25, paper("EADFCB", .04), "twist", hmat=WHITE(), seed=3, hh=.45), (.7, -.45, 0), -12)), 1.1, 10),
 "single-wall-paper-cups": product("single-wall-paper-cups", "blue", lambda: (G(cup("single"), (-.45, .2, 0), 0, 1.5), G(cup("single"), (.6, -.35, 0), 0, 1.1)), .8, 8.2),
 "double-wall-paper-cups": product("double-wall-paper-cups", "sage", lambda: (G(cup("double"), (-.45, .2, 0), 0, 1.5), G(cup("double", sleeve=WHITE()), (.62, -.35, 0), 0, 1.1)), .8, 8.2),
 "ripple-wall-paper-cups": product("ripple-wall-paper-cups", "cream", lambda: (G(cup("ripple"), (-.45, .2, 0), 0, 1.5), G(cup("ripple", sleeve=paper("4A5B50", .08)), (.62, -.35, 0), 0, 1.1)), .8, 8.2),
 "custom-printed-paper-cups": product("custom-printed-paper-cups", "blue", lambda: (G(cup("single", mat=PCUP()), (-.45, .2, 0), 0, 1.5), G(cup("single", mat=paper("F1EFE9", .03, [("band", 0, .42), ("band2", .47, .52)], "C4AB8D", "C4AB8D")), (.62, -.35, 0), 0, 1.1)), .8, 8.2),
 "thermoformed-plates": product("thermoformed-plates", "blue", lambda: [G(compartment(), (0, .1, .06 * i), -16 + i, 1.0) for i in range(4)], .12, 6.9, 4.2),
 "disposable-food-plates": product("disposable-food-plates", "sage", lambda: ([G(plate(), (-.25, .35, .045 * i), i * 5, 1.05) for i in range(9)], G(plate(), (.62, -.75, 0), 0, .72)), .22, 7.4, 3.9),
 "food-service-packaging": product("food-service-packaging", "blue", lambda: (G(foodbox(), (-.35, .5, 0), 20, 1.15), G(bowl(), (.75, -.4, 0), 0, 1), G(bowl(mat=WHITE()), (-.45, -.95, 0), 0, .75)), .42, 7.8, 3.4),
 "takeaway-food-packaging": product("takeaway-food-packaging", "cream", lambda: (G(foodbox(lid=108), (-.1, 0, 0), -24, 1.5),), .62, 8.4, 3.4),
 "aluminium-foil-rolls": product("aluminium-foil-rolls", "blue", lambda: G(roll(2.1, .3, 1.5), (-.05, .5, 0), 24), .15, 6.9, 3.2),
 "aluminium-foil-sheets": product("aluminium-foil-sheets", "sage", lambda: G(sheets(), (0, 0, 0), 26, 1.25), .18, 6.3, 3.4),
 "foil-containers": product("foil-containers", "cream", lambda: ([G(tray(), (-.35, .45, .13 * i), 22 + i, .95) for i in range(4)], G(tray(.65, .65, .36), (.72, -.65, 0), 12, .85)), .3, 7.2, 3.4),
 "food-service-foil-products": product("food-service-foil-products", "blue", lambda: (G(roll(1.6, .24, .9), (-.45, .75, 0), 18), G(tray(), (.55, -.45, 0), -18, .85), G(tray(.5, .5, .3), (-.75, -.95, 0), 10, .75)), .18, 7.4, 3.6),
}
if __name__ == "__main__":
    for n in (sys.argv[1:] or SC):
        t = time.time(); SC[n](); print("DONE", n, round(time.time() - t, 1), flush=True)
