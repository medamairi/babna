"""Palais (Signature SG13): an ivory and gold palace entrance after Invetini's first model, rendered in Blender.

Run: ONLY=hall,doors,frame python3 palais.py <out_dir> [scale]
  hall   the palace hall seen through the doorway (perspective, opaque)
  doors  the two door leaves, face-on (orthographic, transparent): door_l.png, door_r.png
  frame  wall, casing, cornice, garland and floor with the doorway cut out (orthographic, transparent)
The guest page stacks them in CSS: hall, leaves (they swing open in 3D), frame on top.
Phone frame 390 x 844 px = 1.95 x 4.22 m (1 px = 5 mm). Doorway 300 x 600 px, its top 196 px from the top.
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/palais"
SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0  # 1.0 = 780 x 1688 (2x phone)
os.makedirs(OUT, exist_ok=True)
random.seed(7)

PX = 0.005
W, H = 390 * PX, 844 * PX
DOOR_W, DOOR_H, DOOR_TOP = 300 * PX, 600 * PX, 196 * PX
DOOR_Y1 = H / 2 - DOOR_TOP  # top edge of the doorway, camera centred on the phone frame
DOOR_Y0 = DOOR_Y1 - DOOR_H
FLOOR_Y = DOOR_Y0

IVORY = "#EFE8DA"
IVORY_DEEP = "#E2D7C2"
GOLD = "#D2AE69"


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def reset(w, h, samples, transparent):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("SAMPLES", samples))
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.resolution_x, sc.render.resolution_y = int(w * SCALE), int(h * SCALE)
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = srgb("#FFF4E2")
    bg.inputs[1].default_value = 0.25
    return sc


def link(o):
    bpy.context.collection.objects.link(o)
    return o


def mat(name, color, rough, metallic=0.0, coat=0.0, bump=0.0, bump_scale=60.0, aniso=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.15
    if aniso:
        b.inputs["Anisotropic"].default_value = aniso
    if bump:
        n = nt.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = bump_scale
        n.inputs["Detail"].default_value = 10
        bu = nt.nodes.new("ShaderNodeBump")
        bu.inputs["Strength"].default_value = bump
        nt.links.new(n.outputs["Fac"], bu.inputs["Height"])
        nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def gold():
    m = mat("gold", GOLD, 0.24, metallic=1.0, bump=0.08, bump_scale=140, aniso=0.3)
    return m


def box(name, size, loc, m, bevel=0.0, segs=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        mod = o.modifiers.new("b", "BEVEL")
        mod.width = bevel
        mod.segments = segs
        mod.limit_method = "ANGLE"
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def cyl(name, r, depth, loc, m, rot=(0, 0, 0), verts=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=depth, location=loc, rotation=rot, vertices=verts)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def curve_obj(name, pts, m, bevel, cyclic=False, res=24, poly=False):
    """A smooth tube along points (x, y, z): carved gilt scrollwork and mouldings."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.resolution_u = res
    cu.bevel_depth = bevel
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY" if poly else "NURBS")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    sp.use_endpoint_u = not cyclic
    sp.use_cyclic_u = cyclic
    sp.order_u = 4
    o = link(bpy.data.objects.new(name, cu))
    o.data.materials.append(m)
    return o


def scroll(cx, cy, z, size, turn, flip, m, thick):
    """A C-scroll: a spiral that tightens into a curl, the basic motif of Louis XV carving."""
    pts = []
    n = 26
    for i in range(n):
        t = i / (n - 1)
        a = turn * t * 2 * math.pi
        r = size * (1 - 0.82 * t)
        x = cx + flip * r * math.cos(a)
        y = cy + r * math.sin(a)
        pts.append((x, y, z + 0.004 * (1 - t)))
    return curve_obj("scroll", pts, m, thick * (1.0 - 0.0), res=16)


def leaf_spray(cx, cy, z, length, angle, m, thick, count=5):
    """Acanthus-like spray: a stem with alternating curled leaves."""
    objs = []
    dx, dy = math.cos(angle), math.sin(angle)
    stem = [(cx + dx * length * t + 0.01 * math.sin(t * 6), cy + dy * length * t, z) for t in [i / 8 for i in range(9)]]
    objs.append(curve_obj("stem", stem, m, thick * 0.7))
    for k in range(count):
        t = (k + 1) / (count + 1)
        bx, by = cx + dx * length * t, cy + dy * length * t
        side = 1 if k % 2 else -1
        nx, ny = -dy * side, dx * side
        s = length * 0.22 * (1 - t * 0.5)
        pts = [(bx, by, z)]
        for j in range(1, 7):
            u = j / 6
            pts.append((bx + nx * s * math.sin(u * math.pi * 0.9) + dx * s * u * 0.8,
                        by + ny * s * math.sin(u * math.pi * 0.9) + dy * s * u * 0.8, z + 0.002))
        objs.append(curve_obj("leaf", pts, m, thick * (0.9 - 0.3 * t)))
    return objs


def rosette(cx, cy, z, r, m):
    cyl("ros", r * 0.35, 0.02, (cx, cy, z + 0.008), m, rot=(math.pi / 2, 0, 0), verts=32)
    for k in range(8):
        a = k * math.pi / 4
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r * 0.33, location=(cx + r * 0.62 * math.cos(a), cy + r * 0.62 * math.sin(a), z))
        p = bpy.context.object
        p.scale = (1, 0.55, 0.45)
        p.rotation_euler = (0, 0, a)
        p.data.materials.append(m)
        bpy.ops.object.shade_smooth()


def panel(cx, cy, w, h, z, paint, g, arch=False):
    """Raised fielded panel with a gilt bead moulding, as on French boiserie doors."""
    box("field", (w, h, 0.02), (cx, cy, z + 0.01), paint, bevel=0.012)
    t = 0.012
    if arch:
        # rectangle with an arched top, drawn as one closed bead
        pts = []
        r = w / 2
        top = cy + h / 2 - r
        for i in range(0, 37):
            a = math.pi * i / 36
            pts.append((cx + r * math.cos(a), top + r * math.sin(a), z + 0.024))
        pts += [(cx - r, cy - h / 2, z + 0.024), (cx + r, cy - h / 2, z + 0.024)]
        curve_obj("bead", pts, g, t * 0.55, cyclic=True, res=12, poly=True)
    else:
        x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
        for a, b in [((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))]:
            curve_obj("bead", [(a[0], a[1], z + 0.024), (b[0], b[1], z + 0.024)], g, t * 0.55, poly=True)


def carving(cx, cy, z, s, g, flip=1):
    """Gilt centre ornament: a cartouche of mirrored C-scrolls, sprays and a rosette."""
    for f in (-1, 1):
        scroll(cx + f * 0.06 * s, cy + 0.05 * s, z, 0.07 * s, 1.15, f, g, 0.006 * s)
        scroll(cx + f * 0.05 * s, cy - 0.08 * s, z, 0.06 * s, -1.1, f, g, 0.006 * s)
        leaf_spray(cx + f * 0.09 * s, cy, z, 0.2 * s, math.pi / 2 + f * 0.9 if f < 0 else math.pi / 2 - 0.9, g, 0.0055 * s)
        leaf_spray(cx + f * 0.09 * s, cy - 0.02 * s, z, 0.18 * s, -math.pi / 2 - f * 0.8 if f < 0 else -math.pi / 2 + 0.8, g, 0.005 * s)
    rosette(cx, cy, z, 0.05 * s, g)
    # oval cartouche ring
    pts = [(cx + 0.11 * s * math.cos(a), cy + 0.15 * s * math.sin(a), z + 0.004) for a in [i * math.pi / 8 for i in range(16)]]
    curve_obj("ring", pts, g, 0.007 * s, cyclic=True)


def leaf(x, y, z, ang, size, m):
    """One gilt laurel leaf: a flattened, pointed ellipsoid along angle ang."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, z), segments=16, ring_count=8)
    o = bpy.context.object
    o.scale = (size, size * 0.34, size * 0.16)
    o.rotation_euler = (0, 0, ang)
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def laurel(path, z, size, m, every=None):
    """Laurel leaves in pairs along a path, angled out from it, with small berries: the Louis XVI wreath."""
    every = every or size * 1.1
    seg = []
    for a, b in zip(path, path[1:]):
        seg.append((a, b, math.dist(a, b)))
    total = sum(d for _, _, d in seg)
    n = int(total / every)
    for k in range(n):
        t = k * every
        for a, b, d in seg:
            if t <= d:
                u = t / d if d else 0
                x, y = a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u
                ang = math.atan2(b[1] - a[1], b[0] - a[0])
                break
            t -= d
        for side in (-1, 1):
            la = ang + side * 0.55
            leaf(x + math.cos(la) * size * 0.8, y + math.sin(la) * size * 0.8, z, la, size, m)
        if k % 3 == 1:
            bpy.ops.mesh.primitive_uv_sphere_add(radius=size * 0.22, location=(x, y, z + size * 0.05), segments=12, ring_count=6)
            bpy.context.object.data.materials.append(m)


def oval(cx, cy, rx, ry, n=64, a0=0.0, a1=2 * math.pi):
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cy + ry * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def bow_knot(cx, cy, z, s, m):
    """Ribbon bow from which the garlands hang."""
    for f in (-1, 1):
        pts = [(cx, cy, z)] + [(cx + f * s * (0.55 + 0.45 * math.cos(a)), cy + s * 0.35 * math.sin(a), z + 0.004) for a in [math.pi + i * math.pi / 8 * f for i in range(17)]] + [(cx, cy, z)]
        curve_obj("loop", pts, m, s * 0.05)
        curve_obj("tail", [(cx, cy, z), (cx + f * s * 0.25, cy - s * 0.5, z), (cx + f * s * 0.15, cy - s * 1.0, z), (cx + f * s * 0.3, cy - s * 1.4, z)], m, s * 0.04)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=s * 0.12, location=(cx, cy, z + 0.005))
    bpy.context.object.scale = (1, 0.8, 0.5)
    bpy.context.object.data.materials.append(m)


def louis_panel(cx, cy, w, h, z, g, big=True):
    """Gilt decoration of one panel: oval laurel wreath with a rosette, a bow with hanging garlands, corner fans."""
    ry = h * (0.2 if big else 0.28)
    rx = min(w * 0.34, ry * 0.8)
    wy = cy - (h * 0.06 if big else 0)
    laurel(oval(cx, wy, rx, ry, 48), z, 0.022 if big else 0.018, g)
    curve_obj("ovalBead", [(*p, z) for p in oval(cx, wy, rx * 0.8, ry * 0.86, 48)], g, 0.005, cyclic=True, poly=True)
    rosette(cx, wy, z, 0.05 if big else 0.04, g)
    if big:
        top = cy + h / 2 - 0.16
        bow_knot(cx, top, z, 0.09, g)
        for f in (-1, 1):
            # garland swinging from the bow down to the wreath's shoulder
            path = [(cx + f * (0.06 + 0.13 * u), top - 0.05 - (wy + ry * 0.9 - (top - 0.05)) * -u - 0.06 * math.sin(u * math.pi)) for u in [i / 10 for i in range(11)]]
            laurel(path, z, 0.016, g, every=0.018)
        # pendant drop of laurel under the wreath
        laurel([(cx, wy - ry - 0.03), (cx, wy - ry - 0.32)], z, 0.016, g, every=0.02)
    for fx in (-1, 1):
        for fy in (-1, 1):
            if big and fy > 0:
                continue
            ccx, ccy = cx + fx * (w / 2 - 0.07), cy + fy * (h / 2 - 0.07)
            for k in range(5):
                a = (math.pi if fx > 0 else 0) + (math.pi / 2 if fy > 0 else -math.pi / 2) * 0 + (-fx * fy) * 0
                ang = math.atan2(-fy, -fx) + (k - 2) * 0.32
                leaf(ccx + math.cos(ang) * 0.035, ccy + math.sin(ang) * 0.035, z, ang, 0.03, g)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.014, location=(ccx, ccy, z + 0.004))
            bpy.context.object.data.materials.append(g)


# ---------------------------------------------------------------- door leaves
def build_leaf(side):
    """One leaf, hinge on the outside. side -1 = left, 1 = right. Local origin at the doorway centre."""
    paint = mat("paint", IVORY, 0.38, coat=0.35, bump=0.02, bump_scale=300)
    g = gold()
    lw = DOOR_W / 2
    cx = side * lw / 2
    cy = (DOOR_Y0 + DOOR_Y1) / 2
    box("slab", (lw - 0.004, DOOR_H, 0.06), (cx, cy, -0.03), paint, bevel=0.008)
    # stiles and rails read through the panels' shadows
    pw = lw - 0.2
    top_h, bot_h = 1.42, 0.98
    top_cy = DOOR_Y1 - 0.14 - top_h / 2
    bot_cy = DOOR_Y0 + 0.14 + bot_h / 2
    panel(cx, top_cy, pw, top_h, 0.0, paint, g, arch=True)
    panel(cx, bot_cy, pw, bot_h, 0.0, paint, g)
    louis_panel(cx, top_cy, pw, top_h, 0.03, g, big=True)
    louis_panel(cx, bot_cy, pw, bot_h, 0.03, g, big=False)
    # small medallion between the panels
    rosette(cx, (top_cy - top_h / 2 + bot_cy + bot_h / 2) / 2, 0.012, 0.045, g)
    # meeting stile bead
    x = 0.004 * -side
    curve_obj("astragal", [(x, DOOR_Y0 + 0.02, 0.01), (x, cy, 0.012), (x, DOOR_Y1 - 0.02, 0.01)], g, 0.008)
    # handle
    cyl("knob", 0.022, 0.04, (side * 0.06, cy - 0.12, 0.03), g, rot=(math.pi / 2, 0, 0))
    curve_obj("handle", [(side * 0.06, cy - 0.06, 0.04), (side * 0.065, cy - 0.12, 0.05), (side * 0.06, cy - 0.3, 0.04)], g, 0.011)


def ortho_camera():
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = H  # height fits, the frame is portrait
    cam = link(bpy.data.objects.new("cam", cd))
    cam.location = (0, 0, 10)
    bpy.context.scene.camera = cam
    return cam


def area(name, loc, size, energy, color="#FFF1DC", target=(0, 0, 0)):
    l = bpy.data.lights.new(name, "AREA")
    l.size = size
    l.energy = energy
    l.color = srgb(color)[:3]
    o = link(bpy.data.objects.new(name, l))
    o.location = loc
    d = Vector(target) - Vector(loc)
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return o


def front_lights():
    area("key", (-2.2, 2.4, 3.2), 2.5, 700)
    area("fill", (2.6, 0.5, 4.0), 4.0, 260, "#FFF8EE")
    area("rim", (0.5, 4.0, 1.0), 2.0, 200, "#FFE6BE")


def render(sc, name):
    sc.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)


def doors():
    for side, name in ((-1, "door_l.png"), (1, "door_r.png")):
        sc = reset(390 * 2, 844 * 2, 96, True)
        sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
        build_leaf(side)
        ortho_camera()
        front_lights()
        render(sc, name)


# ---------------------------------------------------------------- frame: wall, casing, garland, floor
def image_plane(path, w, loc, rot_z=0.0, z_tilt=0.0):
    img = bpy.data.images.load(path)
    h = w * img.size[1] / img.size[0]
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = (w, h, 1)
    o.rotation_euler = (z_tilt, 0, rot_z)
    m = bpy.data.materials.new("flora")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
    b.inputs["Roughness"].default_value = 0.85
    # a little self-light keeps the watercolour colours from washing out under the tone mapping
    nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = 0.18
    o.data.materials.append(m)
    return o


PLAQUE_Y = H / 2 - 118 * PX  # the cover text sits on this plaque (CSS .palPlaque)


def frame():
    sc = reset(390 * 2, 844 * 2, 128, True)
    build_frame()
    ortho_camera()
    front_lights()
    render(sc, "frame.png")


def build_frame():
    wall = mat("wall", "#F3EDE2", 0.6, bump=0.03, bump_scale=200)
    paint = mat("paint", IVORY, 0.4, coat=0.2)
    marble = marble_mat()
    g = gold()
    # wall with the doorway cut out
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, -0.12))
    wl = bpy.context.object
    wl.scale = (W * 1.4, H * 1.4, 1)
    cut = box("cut", (DOOR_W, DOOR_H, 1), (0, (DOOR_Y0 + DOOR_Y1) / 2, 0), wall)
    mod = wl.modifiers.new("cut", "BOOLEAN")
    mod.object = cut
    mod.operation = "DIFFERENCE"
    bpy.context.view_layer.objects.active = wl
    bpy.ops.object.modifier_apply(modifier="cut")
    bpy.data.objects.remove(cut)
    wl.data.materials.append(wall)
    # casing: a deep moulded architrave around the doorway, gilt inner bead
    cw = 0.16
    x0, x1 = -DOOR_W / 2, DOOR_W / 2
    box("jambL", (cw, DOOR_H, 0.12), (x0 - cw / 2, (DOOR_Y0 + DOOR_Y1) / 2, -0.04), paint, bevel=0.025)
    box("jambR", (cw, DOOR_H, 0.12), (x1 + cw / 2, (DOOR_Y0 + DOOR_Y1) / 2, -0.04), paint, bevel=0.025)
    box("head", (DOOR_W + 2 * cw, cw, 0.13), (0, DOOR_Y1 + cw / 2, -0.035), paint, bevel=0.025)
    for x in (x0 - 0.012, x1 + 0.012):
        curve_obj("inner", [(x, DOOR_Y0, 0.03), (x, DOOR_Y1 + 0.012, 0.03)], g, 0.01, poly=True)
    curve_obj("innerTop", [(x0 - 0.012, DOOR_Y1 + 0.012, 0.03), (x1 + 0.012, DOOR_Y1 + 0.012, 0.03)], g, 0.01, poly=True)
    for x in (x0 - cw + 0.03, x1 + cw - 0.03):
        curve_obj("outer", [(x, DOOR_Y0, 0.03), (x, DOOR_Y1 + cw - 0.03, 0.03)], g, 0.006, poly=True)
    curve_obj("outerTop", [(x0 - cw + 0.03, DOOR_Y1 + cw - 0.03, 0.03), (x1 + cw - 0.03, DOOR_Y1 + cw - 0.03, 0.03)], g, 0.006, poly=True)
    # cornice and the plaque the cover text is printed on
    box("cornice", (DOOR_W + 2 * cw + 0.2, 0.07, 0.2), (0, DOOR_Y1 + cw + 0.035, 0.0), paint, bevel=0.03)
    curve_obj("corniceGold", [(-(DOOR_W / 2 + cw + 0.1), DOOR_Y1 + cw + 0.005, 0.1), (DOOR_W / 2 + cw + 0.1, DOOR_Y1 + cw + 0.005, 0.1)], g, 0.008, poly=True)
    pw, ph = 1.22, 0.38
    box("plaque", (pw, ph, 0.05), (0, PLAQUE_Y, -0.02), paint, bevel=0.05, segs=6)
    pts = [(-pw / 2 + 0.04, PLAQUE_Y - ph / 2 + 0.04, 0.012), (pw / 2 - 0.04, PLAQUE_Y - ph / 2 + 0.04, 0.012),
           (pw / 2 - 0.04, PLAQUE_Y + ph / 2 - 0.04, 0.012), (-pw / 2 + 0.04, PLAQUE_Y + ph / 2 - 0.04, 0.012)]
    curve_obj("plaqueBead", pts, g, 0.006, cyclic=True, poly=True)
    for f in (-1, 1):
        rosette(f * (pw / 2 - 0.0), PLAQUE_Y, 0.02, 0.045, g)
    # marble threshold and step under the doorway
    box("threshold", (DOOR_W + 2 * cw + 0.3, 0.06, 0.3), (0, DOOR_Y0 - 0.03, 0.05), marble, bevel=0.01)
    box("step", (W * 1.5, H / 2 + DOOR_Y0, 0.3), (0, (DOOR_Y0 - 0.06 - H / 2) / 2 - 0.03, 0.02), marble, bevel=0.01)
    # garland of white flowers across the cornice and down the casing (Redouté heads as image planes)
    heads = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../palais/")
    picks = ["magnolia-d", "rose-alba-d", "lily-d", "rose-leucantha-d", "rose-muscosa-d"]
    top = H / 2
    for i in range(15):
        u = i / 14
        x = (u - 0.5) * 2.1
        y = top - 0.16 - 0.1 * math.sin(u * math.pi) + random.uniform(-0.05, 0.05)
        image_plane(heads + picks[i % 5] + ".png", random.uniform(0.34, 0.48), (x, y, 0.12 + i * 0.003), rot_z=random.uniform(-0.5, 0.5))
    for f in (-1, 1):
        for i in range(9):
            y = PLAQUE_Y + 0.05 - i * 0.26
            x = f * (DOOR_W / 2 + cw * 0.55 + random.uniform(-0.02, 0.07))
            image_plane(heads + picks[(i + 2) % 5] + ".png", random.uniform(0.4, 0.5) * (1 - i * 0.065), (x, y, 0.14 + i * 0.003), rot_z=f * random.uniform(0.1, 0.6))


# ---------------------------------------------------------------- the hall
def marble_mat(color="#F4EFE6", vein="#CDBFA6", rough=0.09):
    m = bpy.data.materials.new("marble")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    b.inputs["Coat Weight"].default_value = 0.4
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 1.6
    n.inputs["Detail"].default_value = 12
    n.inputs["Distortion"].default_value = 1.4
    w = nt.nodes.new("ShaderNodeTexWave")
    w.inputs["Scale"].default_value = 2.2
    w.inputs["Distortion"].default_value = 7.0
    w.inputs["Detail"].default_value = 8
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    nt.links.new(n.outputs["Color"], w.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = srgb(vein)
    ramp.color_ramp.elements[1].position = 0.05
    ramp.color_ramp.elements[1].color = srgb(color)
    nt.links.new(w.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    return m


def tile_floor(m1, m2, size=0.9, extent=16, depth=26):
    """Checker of marble slabs with thin gold joints, the classic palace floor."""
    bm = bmesh.new()
    mats = []
    for i in range(-extent, extent):
        for j in range(0, depth):
            v = [bm.verts.new((i * size + dx, -j * size - dy, 0)) for dx, dy in ((0.004, 0.004), (size - 0.004, 0.004), (size - 0.004, size - 0.004), (0.004, size - 0.004))]
            f = bm.faces.new(v)
            f.material_index = (i + j) % 2
    me = bpy.data.meshes.new("floor")
    bm.to_mesh(me)
    o = link(bpy.data.objects.new("floor", me))
    o.data.materials.append(m1)
    o.data.materials.append(m2)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -depth * size / 2, -0.003))
    j = bpy.context.object
    j.scale = (extent * size * 2, depth * size, 1)
    j.data.materials.append(gold())
    return o


def chandelier(x, y, z, s, g, crystal, bulb):
    """Three tiers of crystal drops and candle bulbs on gilt rings, hung on a chain."""
    for k in range(10):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.05 * s, minor_radius=0.012 * s, location=(x, y, z + 1.2 * s + k * 0.09 * s), rotation=(0, (k % 2) * math.pi / 2, 0))
        bpy.context.object.data.materials.append(g)
    for tier, (r, dz, n) in enumerate(((0.95, 0.0, 18), (0.65, 0.35, 12), (0.38, 0.68, 8))):
        bpy.ops.mesh.primitive_torus_add(major_radius=r * s, minor_radius=0.025 * s, location=(x, y, z + dz * s))
        bpy.context.object.data.materials.append(g)
        for i in range(n):
            a = i * 2 * math.pi / n
            px, py = x + r * s * math.cos(a), y + r * s * math.sin(a)
            cyl("cup", 0.04 * s, 0.05 * s, (px, py, z + dz * s + 0.04 * s), g, verts=16)
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035 * s, location=(px, py, z + dz * s + 0.11 * s))
            bpy.context.object.scale = (1, 1, 1.6)
            bpy.context.object.data.materials.append(bulb)
            for d in range(3):
                bpy.ops.mesh.primitive_ico_sphere_add(radius=0.03 * s * (1 - d * 0.15), subdivisions=1,
                                                      location=(x + (r + 0.04) * s * math.cos(a + 0.12), y + (r + 0.04) * s * math.sin(a + 0.12), z + dz * s - (0.1 + d * 0.11) * s))
                bpy.context.object.scale = (1, 1, 1.8)
                bpy.context.object.data.materials.append(crystal)
        # swags of crystal beads between the arms
        for i in range(n):
            a0 = i * 2 * math.pi / n
            for t in range(1, 6):
                a = a0 + (t / 6) * 2 * math.pi / n
                sag = math.sin(t / 6 * math.pi) * 0.16 * s
                bpy.ops.mesh.primitive_ico_sphere_add(radius=0.016 * s, subdivisions=1, location=(x + r * s * math.cos(a), y + r * s * math.sin(a), z + dz * s - sag))
                bpy.context.object.data.materials.append(crystal)
    l = bpy.data.lights.new("chand", "POINT")
    l.energy = 1800 * s
    l.color = srgb("#FFD9A0")[:3]
    l.shadow_soft_size = 0.6 * s
    o = link(bpy.data.objects.new("chand", l))
    o.location = (x, y, z + 0.2 * s)


def stairs(side, g, marble, paint):
    """A grand flight along the side wall rising to the back landing, with a gilt balustrade."""
    steps = 17
    for k in range(steps):
        y = -6.2 - k * 0.34
        top = 0.18 + k * 0.18
        box("step", (1.5, 0.36, top), (side * 2.75, y, top / 2), marble, bevel=0.012)
    for k in range(steps):
        y = -6.2 - k * 0.34
        zb = 0.18 + k * 0.18
        cyl("bal", 0.035, 0.8, (side * 1.98, y, zb + 0.4), paint, verts=12)
    pts = [(side * 1.98, -6.2 - k * 0.34, 0.18 + k * 0.18 + 0.84) for k in range(0, steps, 2)]
    curve_obj("rail", pts, g, 0.05)
    # newel post with a gilt lamp at the foot
    box("newel", (0.3, 0.3, 1.1), (side * 1.98, -6.0, 0.55), marble, bevel=0.03)


def hall():
    sc = reset(390 * 2, 844 * 2, 192, False)
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F4E2C2")
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.12
    g = gold()
    paint = mat("paint", "#EFE6D4", 0.45)
    marble = marble_mat()
    marble2 = marble_mat("#E9E1D2", "#A38E6C")
    crystal = bpy.data.materials.new("crystal")
    crystal.use_nodes = True
    cb = crystal.node_tree.nodes["Principled BSDF"]
    cb.inputs["Transmission Weight"].default_value = 1.0
    cb.inputs["Roughness"].default_value = 0.02
    cb.inputs["IOR"].default_value = 1.6
    bulb = bpy.data.materials.new("bulb")
    bulb.use_nodes = True
    bb = bulb.node_tree.nodes["Principled BSDF"]
    bb.inputs["Emission Color"].default_value = srgb("#FFD7A0")
    bb.inputs["Emission Strength"].default_value = 18.0
    tile_floor(marble, marble2, size=0.8)
    X = 4.0  # half width of the hall
    for f in (-1, 1):
        box("wall", (0.3, 30, 12), (f * (X + 0.15), -13, 6), paint)
        for k in range(5):
            y = -1.6 - k * 2.4
            if y < -6.0:
                continue
            cyl("col", 0.26, 5.6, (f * 3.45, y, 2.8), marble, verts=48)
            box("plinth", (0.72, 0.72, 0.36), (f * 3.45, y, 0.18), marble2, bevel=0.03)
            box("capital", (0.78, 0.78, 0.3), (f * 3.45, y, 5.75), paint, bevel=0.05)
            for d in range(3):
                bpy.ops.mesh.primitive_torus_add(major_radius=0.29, minor_radius=0.03, location=(f * 3.45, y, 5.5 - d * 0.09))
                bpy.context.object.data.materials.append(g)
            # wall sconce
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09, location=(f * (X - 0.12), y - 1.2, 3.2))
            bpy.context.object.data.materials.append(bulb)
            l = bpy.data.lights.new("sc", "POINT")
            l.energy = 90
            l.color = srgb("#FFD49A")[:3]
            o = link(bpy.data.objects.new("sc", l))
            o.location = (f * (X - 0.35), y - 1.2, 3.2)
            # gilt boiserie panel on the wall
            y0, y1 = y - 0.5, y - 1.9
            pts = [(f * (X - 0.01), y0, 0.8), (f * (X - 0.01), y0, 2.6)] + [
                (f * (X - 0.01), (y0 + y1) / 2 + 0.7 * math.cos(a), 2.6 + 0.4 * math.sin(a)) for a in [i * math.pi / 8 for i in range(9)]
            ] + [(f * (X - 0.01), y1, 2.6), (f * (X - 0.01), y1, 0.8)]
            curve_obj("boiserie", pts, g, 0.02, cyclic=True)
        box("ent", (0.6, 30, 0.5), (f * (X - 0.2), -13, 6.1), paint, bevel=0.04)
        curve_obj("entGold", [(f * (X - 0.5), 1, 5.85), (f * (X - 0.5), -27, 5.85)], g, 0.02)
    # barrel vault: the upper half of a cylinder, with gilt ribs and coffers
    bpy.ops.mesh.primitive_cylinder_add(radius=X, depth=30, location=(0, -13, 6.35), rotation=(math.pi / 2, 0, 0), vertices=96, end_fill_type="NOTHING")
    vault = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(vault.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.05], context="VERTS")  # keep the upper half
    bm.to_mesh(vault.data)
    bm.free()
    vault.data.materials.append(paint)
    bpy.ops.object.shade_smooth()
    for k in range(11):
        y = 0.5 - k * 2.4
        bpy.ops.mesh.primitive_torus_add(major_radius=X - 0.05, minor_radius=0.05, location=(0, y, 6.35), rotation=(math.pi / 2, 0, 0), major_segments=96)
        rib = bpy.context.object
        bm = bmesh.new()
        bm.from_mesh(rib.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.02], context="VERTS")
        bm.to_mesh(rib.data)
        bm.free()
        rib.data.materials.append(g)
    # back: double staircase, landing with balustrade, glowing arched doorway
    stairs(-1, g, marble, paint)
    stairs(1, g, marble, paint)
    box("landing", (2 * X, 2.6, 0.25), (0, -13.3, 3.0), marble, bevel=0.03)
    box("landingFace", (2 * X, 0.1, 0.5), (0, -12.0, 2.85), paint, bevel=0.02)
    curve_obj("landingGold", [(-X, -11.94, 2.75), (X, -11.94, 2.75)], g, 0.025)
    for k in range(-14, 15):
        cyl("bal", 0.035, 0.8, (k * 0.13, -12.1, 3.55), paint, verts=12)
    curve_obj("landingRail", [(-1.95, -12.1, 3.97), (0, -12.1, 3.97), (1.95, -12.1, 3.97)], g, 0.05)
    box("under", (3.6, 0.2, 2.9), (0, -12.3, 1.45), paint)
    pts = [(0.9 * math.cos(a), -12.18, 1.7 + 0.9 * math.sin(a)) for a in [i * math.pi / 12 for i in range(13)]]
    curve_obj("underArch", [(0.9, -12.18, 0.0)] + pts + [(-0.9, -12.18, 0.0)], g, 0.04)
    box("back", (2 * X, 0.3, 14), (0, -14.8, 7), paint)
    win = mat("win", "#FFF6E6", 0.2)
    wb = win.node_tree.nodes["Principled BSDF"]
    wb.inputs["Emission Color"].default_value = srgb("#FFF0D6")
    wb.inputs["Emission Strength"].default_value = 4.0
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -14.6, 5.4), rotation=(math.pi / 2, 0, 0))
    w_ = bpy.context.object
    w_.scale = (2.0, 3.6, 1)
    w_.data.materials.append(win)
    pts = [(1.0 * math.cos(a), -14.55, 7.2 + 1.0 * math.sin(a)) for a in [i * math.pi / 12 for i in range(13)]]
    curve_obj("winframe", [(1.0, -14.55, 3.6)] + pts + [(-1.0, -14.55, 3.6)], g, 0.06)
    under = mat("underGlow", "#FFE9C8", 0.3)
    ub = under.node_tree.nodes["Principled BSDF"]
    ub.inputs["Emission Color"].default_value = srgb("#FFE2B4")
    ub.inputs["Emission Strength"].default_value = 2.5
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -12.15, 1.2), rotation=(math.pi / 2, 0, 0))
    u_ = bpy.context.object
    u_.scale = (1.8, 2.4, 1)
    u_.data.materials.append(under)
    # white flowers along the landing balustrade and at the foot of the stairs
    flora = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../public/signature/flora/")
    picks = ["rose-alba", "peony-white", "rose-muscosa", "rose-leucantha", "rose-damascena"]
    for i in range(9):
        x = -1.9 + i * 0.475
        image_plane(flora + picks[i % 5] + ".webp", random.uniform(0.55, 0.75), (x, -12.0, 4.05 + random.uniform(-0.05, 0.1)), z_tilt=math.pi / 2, rot_z=0)
    for f in (-1, 1):
        for i in range(3):
            image_plane(flora + picks[(i + 1) % 5] + ".webp", random.uniform(0.6, 0.8), (f * (1.98 + 0.15 * i), -5.9 + 0.1 * i, 1.25 + 0.15 * i), z_tilt=math.pi / 2, rot_z=0)
    # chandeliers down the nave
    chandelier(0, -4.6, 4.2, 1.0, g, crystal, bulb)
    chandelier(0, -10.2, 5.0, 0.7, g, crystal, bulb)
    # soft warm fill so the ivory reads ivory
    area("fillL", (-3.0, 2.0, 6.5), 3, 220, "#FFF0D8", target=(0, -8, 1.5))
    area("fillR", (3.0, 2.0, 6.5), 3, 220, "#FFF0D8", target=(0, -8, 1.5))
    area("back", (0, -13.5, 8), 5, 600, "#FFE2B0", target=(0, -6, 0))
    # camera: standing at the doorway, eye level, looking slightly up into the hall
    cd = bpy.data.cameras.new("cam")
    cd.lens = 17
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 24
    cd.dof.use_dof = True
    cd.dof.focus_distance = 9
    cd.dof.aperture_fstop = 5.6
    cam = link(bpy.data.objects.new("cam", cd))
    cam.location = (0, 2.6, 1.6)
    cam.rotation_euler = (math.radians(96), 0, math.pi)
    sc.camera = cam
    # bloom is added afterwards (bloom.py): the compositor API moved in Blender 5
    render(sc, "hall.png")


for name in os.environ.get("ONLY", "hall,doors,frame").split(","):
    if name:
        globals()[name]()
