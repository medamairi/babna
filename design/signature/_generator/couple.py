"""Sahara (SG16): a Tunisian bride and groom seen from behind, modelled in Blender, later painted in watercolour.

The groom wears a white jebba over a white shirt and serwal, a red chechia with its black tassel and
cream balgha slippers; the bride wears a long emerald velvet kaftan with gold embroidery and a gold belt,
her dark hair in a low chignon under a gold ssaba headband. They hold hands, faces turned away, so no
face is ever shown. No photograph, no AI.

Run: python3 couple.py <out.png> [scale]   (env SAMPLES, default 96)
Then: python3 figure_wc.py <out.png> <couple.webp>
"""
import math, os, sys
import bpy, bmesh
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/couple/couple.png"
SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
os.makedirs(os.path.dirname(OUT) or ".", exist_ok=True)

KAFTAN = os.environ.get("KAFTAN", "#174238")


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("SAMPLES", 96))
    sc.cycles.use_denoising = True
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.resolution_x, sc.render.resolution_y = int(1000 * SCALE), int(1300 * SCALE)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F3EEE4")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.3
    return sc


def link(o):
    bpy.context.collection.objects.link(o)
    return o


def mat(name, color, rough=0.6, sheen=0.0, metallic=0.0, stripes=None, sparkle=None):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    if sheen:
        b.inputs["Sheen Weight"].default_value = sheen
        b.inputs["Sheen Roughness"].default_value = 0.35
    if stripes:  # woven vertical stripes of the jebba silk
        tc = nt.nodes.new("ShaderNodeTexCoord")
        wv = nt.nodes.new("ShaderNodeTexWave")
        wv.wave_type = "BANDS"
        wv.bands_direction = "X"
        wv.inputs["Scale"].default_value = stripes[1]
        nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["A"].default_value = srgb(color)
        mix.inputs["B"].default_value = srgb(stripes[0])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.45
        ramp.color_ramp.elements[1].position = 0.55
        nt.links.new(wv.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], mix.inputs["Factor"])
        nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    if sparkle:  # gold thread scattered on velvet
        tc = nt.nodes.new("ShaderNodeTexCoord")
        vo = nt.nodes.new("ShaderNodeTexVoronoi")
        vo.inputs["Scale"].default_value = sparkle
        nt.links.new(tc.outputs["Object"], vo.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].position = 0.03
        ramp.color_ramp.elements[0].color = (1, 1, 1, 1)
        ramp.color_ramp.elements[1].position = 0.05
        ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
        nt.links.new(vo.outputs["Distance"], ramp.inputs["Fac"])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs["A"].default_value = srgb(color)
        mix.inputs["B"].default_value = srgb("#D8B866")
        nt.links.new(ramp.outputs["Color"], mix.inputs["Factor"])
        nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
        nt.links.new(ramp.outputs["Color"], b.inputs["Metallic"])
    return m


def lathe(name, rings, m, seg=64, folds=None, cap=True):
    """Revolved surface; rings = (z, rx, ry[, cx, cy]); folds(z) -> fold depth for skirt pleats."""
    bm = bmesh.new()
    prev = None
    first = last = None
    for r in rings:
        z, rx, ry = r[:3]
        cx, cy = (r[3], r[4]) if len(r) > 3 else (0.0, 0.0)
        ring = []
        f = folds(z) if folds else 0.0
        for i in range(seg):
            t = 2 * math.pi * i / seg
            k = 1 + f * (0.6 * math.sin(9 * t + 0.7) + 0.4 * math.sin(14 * t + 2.1))
            ring.append(bm.verts.new((cx + rx * k * math.cos(t), cy + ry * k * math.sin(t), z)))
        if prev:
            for i in range(seg):
                bm.faces.new((prev[i], prev[(i + 1) % seg], ring[(i + 1) % seg], ring[i]))
        else:
            first = ring
        prev = ring
        last = ring
    if cap:
        if cap != "top":
            bm.faces.new(list(reversed(first)))
        bm.faces.new(last)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    o = link(bpy.data.objects.new(name, me))
    o.data.materials.append(m)
    if cap == "top":  # an open hem: cloth with a little thickness
        so = o.modifiers.new("t", "SOLIDIFY")
        so.thickness = 0.008
    sub = o.modifiers.new("s", "SUBSURF")
    sub.levels = sub.render_levels = 1
    return o


def ell(name, loc, r, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=loc, rotation=rot, segments=48, ring_count=24)
    o = bpy.context.object
    o.name = name
    o.scale = r
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def tube(name, pts, m, res=16):
    """pts = (x, y, z, radius): a sleeve or an arm, smooth and tapered."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = res
    cu.bevel_depth = 1.0
    cu.bevel_resolution = 8
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (c[0], c[1], c[2], 1)
        p.radius = c[3]
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pts))
    o = link(bpy.data.objects.new(name, cu))
    o.data.materials.append(m)
    return o


def area(name, loc, size, energy, color="#FFF6EA", target=(0, 0, 0.9)):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    l.color = srgb(color)[:3]
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


sc = reset()
skin = mat("skin", "#B98A6C", 0.5)
hair = mat("hair", "#2A1E18", 0.45, sheen=0.4)
white = mat("jebba", "#E4DDCE", 0.65, sheen=0.25, stripes=("#E6DECD", 160))
shirt = mat("shirt", "#EFECE5", 0.7, sheen=0.3)
cream = mat("trim", "#E3D2A6", 0.35, metallic=0.5)
red = mat("chechia", "#A3202B", 0.85, sheen=0.6)
black = mat("tassel", "#151314", 0.5, sheen=0.5)
balgha = mat("balgha", "#E9DCB8", 0.5)
velvet = mat("kaftan", KAFTAN, 0.7, sheen=0.9, sparkle=38)
gold = mat("gold", "#D2B060", 0.28, metallic=1.0)

# ---------- groom (left) ----------
G = -0.27
for s in (-1, 1):  # serwal legs, wide at the ankle, and balgha slippers (heels show from behind)
    lathe(f"leg{s}", [(0.03, 0.078, 0.072, G + s * 0.095, 0), (0.2, 0.082, 0.076, G + s * 0.092, 0),
                      (0.45, 0.09, 0.085, G + s * 0.09, 0)], shirt, seg=32)
    ell(f"shoe{s}", (G + s * 0.095, 0.06, 0.02), (0.05, 0.12, 0.022), balgha)
fold_j = lambda z: 0.02 * max(0.0, (0.9 - z) / 0.55)
lathe("jebba", [(0.34, 0.255, 0.19, G, 0), (0.36, 0.255, 0.19, G, 0), (0.5, 0.25, 0.185, G, 0), (0.8, 0.24, 0.175, G, 0), (0.98, 0.225, 0.16, G, 0),
                (1.08, 0.22, 0.155, G, 0), (1.25, 0.235, 0.155, G, 0), (1.36, 0.225, 0.14, G, 0),
                (1.43, 0.18, 0.12, G, 0), (1.48, 0.11, 0.095, G, 0), (1.5, 0.07, 0.07, G, 0)], white, folds=fold_j, cap="top")
lathe("jebba-hem", [(0.335, 0.258, 0.193, G, 0), (0.365, 0.257, 0.192, G, 0)], cream, folds=fold_j, cap=False)
for s in (-1, 1):  # side braid and the embroidered neck opening
    tube(f"seam{s}", [(G + s * 0.252, 0.0, 0.36, 0.006), (G + s * 0.235, 0.0, 0.9, 0.006), (G + s * 0.235, 0.0, 1.28, 0.006)], cream)
tube("neck-trim", [(G - 0.075, -0.02, 1.485, 0.008), (G, -0.09, 1.47, 0.008), (G + 0.075, -0.02, 1.485, 0.008)], cream)
lathe("neck", [(1.48, 0.052, 0.052, G, 0.005), (1.58, 0.05, 0.052, G, 0.005)], skin, seg=32)
ell("head", (G, 0.01, 1.655), (0.104, 0.115, 0.128), hair)
for s in (-1, 1):
    ell(f"ear{s}", (G + s * 0.103, 0.0, 1.645), (0.014, 0.025, 0.034), skin)
# chechia: soft red felt cap set on the crown, its black silk tassel falling to the back
lathe("chechia", [(1.7, 0.108, 0.118, G, 0.005), (1.77, 0.107, 0.117, G, 0.005), (1.82, 0.1, 0.11, G, 0.005),
                  (1.826, 0.07, 0.077, G, 0.005)], red, seg=48)
for i in range(7):  # the black silk tassel: one bundle from the crown, over the back edge, down to the nape
    a = (i - 3) * 0.006
    tube(f"tassel{i}", [(G + a * 0.4, 0.0, 1.83, 0.005), (G + a * 0.6, -0.06, 1.828, 0.005),
                        (G + a * 0.8, -0.115, 1.8, 0.005), (G + a, -0.126, 1.74, 0.0045), (G + a * 1.3, -0.128, 1.69, 0.004)],
         black, res=8)
# arms: the left hangs, the right reaches across to the bride's hand
tube("armL", [(G - 0.19, 0.0, 1.37, 0.05), (G - 0.27, 0.0, 1.2, 0.05), (G - 0.27, 0.02, 1.0, 0.045),
              (G - 0.25, 0.03, 0.86, 0.04)], shirt)
ell("handL", (G - 0.245, 0.035, 0.8), (0.03, 0.028, 0.06), skin)
tube("armR", [(G + 0.19, 0.0, 1.37, 0.05), (G + 0.25, 0.02, 1.2, 0.05), (G + 0.22, 0.05, 1.02, 0.045),
              (-0.03, 0.07, 0.92, 0.04)], shirt)

# ---------- bride (right) ----------
B = 0.27
fold_k = lambda z: 0.05 * max(0.0, (0.95 - z) / 0.95)
KAFTAN_RINGS = [(0.0, 0.36, 0.33, B, -0.06), (0.03, 0.355, 0.32, B, -0.05), (0.3, 0.29, 0.24, B, -0.02),
                (0.6, 0.235, 0.18, B, 0), (0.85, 0.2, 0.15, B, 0), (0.98, 0.16, 0.12, B, 0),
                (1.05, 0.155, 0.115, B, 0), (1.17, 0.18, 0.125, B, 0), (1.28, 0.19, 0.12, B, 0),
                (1.34, 0.16, 0.105, B, 0)]


def on_back(rings, x, z, out=0.012):
    """y of the garment's back surface (facing the camera, -Y) at (x, z), from its lathe rings."""
    for a, b in zip(rings, rings[1:]):
        if a[0] <= z <= b[0]:
            t = (z - a[0]) / (b[0] - a[0])
            rx, ry, cx, cy = [a[i] + (b[i] - a[i]) * t for i in (1, 2, 3, 4)]
            u = min(0.999, abs(x - cx) / rx)
            return cy - ry * math.sqrt(1 - u * u) * (1 + out / ry)
    raise ValueError(z)


lathe("kaftan", [(0.0, 0.36, 0.33, B, -0.06), (0.03, 0.355, 0.32, B, -0.05), (0.3, 0.29, 0.24, B, -0.02),
                 (0.6, 0.235, 0.18, B, 0), (0.85, 0.2, 0.15, B, 0), (0.98, 0.16, 0.12, B, 0),
                 (1.05, 0.155, 0.115, B, 0), (1.17, 0.18, 0.125, B, 0), (1.28, 0.19, 0.12, B, 0),
                 (1.34, 0.16, 0.105, B, 0), (1.375, 0.09, 0.075, B, 0), (1.4, 0.055, 0.05, B, 0)], velvet, folds=fold_k, cap="top")
lathe("kaftan-hem", [(0.0, 0.365, 0.335, B, -0.06), (0.025, 0.362, 0.33, B, -0.055), (0.05, 0.357, 0.324, B, -0.05)],
      gold, folds=fold_k, cap=False)
lathe("belt", [(0.97, 0.167, 0.127, B, 0), (1.0, 0.163, 0.124, B, 0), (1.06, 0.162, 0.122, B, 0),
               (1.08, 0.165, 0.125, B, 0)], gold, cap=False)
# gold embroidery on the back: a yoke from shoulder to shoulder, a braid down the middle, scrolls on the skirt
yoke = [(B + x, on_back(KAFTAN_RINGS, B + x, z), z, 0.0075) for x, z in
        ((-0.15, 1.3), (-0.1, 1.24), (-0.05, 1.205), (0.0, 1.195), (0.05, 1.205), (0.1, 1.24), (0.15, 1.3))]
tube("yoke", yoke, gold)
tube("back-braid", [(B, on_back(KAFTAN_RINGS, B, z), z, 0.008) for z in (1.19, 1.1, 1.02)], gold)
tube("skirt-braid", [(B, on_back(KAFTAN_RINGS, B, z, 0.02), z, 0.009) for z in (0.95, 0.7, 0.45, 0.2, 0.06)], gold)
for side in (-1, 1):  # paired scrolls either side of the braid, like a fetla embroidery
    for z0 in (0.75, 0.45, 0.18):
        pts = []
        for k in range(13):
            t = k / 12
            ang = 5.2 * t
            r = 0.055 * (1 - 0.7 * t)
            x = B + side * (0.018 + 0.06 * t + r * math.sin(ang))
            z = z0 + 0.03 * t + r * math.cos(ang) * 0.8
            pts.append((x, on_back(KAFTAN_RINGS, x, z, 0.02), z, 0.0045))
        tube(f"scroll{side}{z0}", pts, gold)
lathe("neck-b", [(1.38, 0.044, 0.046, B, 0.005), (1.46, 0.042, 0.045, B, 0.005)], skin, seg=32)
ell("head-b", (B, 0.01, 1.545), (0.094, 0.105, 0.118), hair)
ell("chignon", (B, -0.088, 1.49), (0.075, 0.058, 0.064), hair)
lathe("ssaba", [(1.595, 0.088, 0.098, B, 0.01), (1.62, 0.084, 0.094, B, 0.01)], gold, cap=False)
for i in range(7):  # little gold drops hanging from the headband at the back
    t = math.pi * (1.25 + 0.5 * i / 6)
    ell(f"drop{i}", (B + 0.092 * math.cos(t), 0.01 + 0.102 * math.sin(t), 1.582), (0.007, 0.007, 0.012), gold)
# wide kaftan sleeves: the right hangs, the left reaches to the groom
tube("sleeveR", [(B + 0.15, 0.0, 1.29, 0.05), (B + 0.22, 0.0, 1.12, 0.06), (B + 0.22, 0.02, 0.95, 0.075),
                 (B + 0.2, 0.03, 0.86, 0.085)], velvet)
lathe("cuffR", [(0.84, 0.088, 0.088, B + 0.2, 0.03), (0.875, 0.087, 0.087, B + 0.2, 0.03)], gold, seg=32, cap=False)
ell("handR-b", (B + 0.2, 0.035, 0.79), (0.026, 0.024, 0.055), skin)
tube("sleeveL", [(B - 0.15, 0.0, 1.29, 0.05), (B - 0.22, 0.03, 1.12, 0.06), (B - 0.2, 0.06, 0.98, 0.072),
                 (0.06, 0.075, 0.93, 0.08)], velvet)
ell("hands", (0.0, 0.08, 0.92), (0.06, 0.035, 0.035), skin)

# a little life: the two lean towards each other
groom_names = ("leg", "shoe", "jebba", "seam", "neck-trim", "neck", "head", "ear", "chechia", "tassel", "armL", "handL", "armR")
for o in list(bpy.data.objects):
    if o.type not in ("MESH", "CURVE"):
        continue
    is_groom = o.name.startswith(groom_names) and not o.name.startswith(("neck-b", "head-b"))
    pivot = Vector((G if is_groom else B, 0, 0))
    ang = math.radians(1.2 if is_groom else -2.2)
    rot = __import__("mathutils").Matrix.Rotation(ang, 4, "Y")
    o.matrix_world = __import__("mathutils").Matrix.Translation(pivot) @ rot @ __import__("mathutils").Matrix.Translation(-pivot) @ o.matrix_world

# lights
area("key", (-3.2, -2.2, 3.4), 3.0, 700)
area("fill", (2.8, -2.6, 2.0), 3.5, 140, "#E8EEF4")
area("rim", (0.8, 3.0, 2.4), 2.0, 500, "#FFE7C4")

cd = bpy.data.cameras.new("cam")
cd.lens = 95
cam = link(bpy.data.objects.new("cam", cd))
cam.location = (0.0, -6.2, 1.5)
cam.rotation_euler = (Vector((0, 0, 0.88)) - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.camera = cam
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
