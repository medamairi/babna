"""Fil d'or opening film (Dec 13 2026, Mohamed: "remove the door from Fil d'or, make it something like an envelope;
the door is too tiny and did not make sense"). An ivory cotton-paper envelope edged in gold lies on a pale linen
cloth in soft morning light, closed by a gold thread (the "fil d'or") tied in a small bow. On the tap the thread
slips off the end of the envelope, the flap lifts, and the card rises out of it toward the camera, which moves
from the first frame and comes down over the card until the ivory card fills the screen: the invitation page
(same paper) takes over from there. No wax seal (Mohamed removed the seal from this template on Dec 13).

Run: python3 envelope_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as PNG; "cover" renders frame 0 alone. Rendered by the render-palais
  workflow (request "script": "envelope_film.py", "dest": "fildor").
"""
import math
import os
import sys

out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"

import bpy  # noqa: E402,F401  (bpy must load before bmesh)
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

os.makedirs(out, exist_ok=True)
FPS = 30
# envelope (portrait, opening along the top edge) and the card inside
EW, EH = 0.9, 1.3
ET = 0.006                    # the back panel
CW, CH, CT = 0.8, 1.2, 0.004  # the card
FLAP_H = 0.62                 # the pointed top flap
Z_POCKET = ET + CT + 0.0006   # the front flaps lie on the card
THREAD_Y = -0.3               # the gold thread wraps the envelope here
THREAD_A, THREAD_B = 12, 42   # the thread slips off the bottom end
FLAP_A, FLAP_B = 34, 64       # the flap lifts
CARD_A, CARD_B = 58, 104      # the card rises out of the envelope
MOVE_A, MOVE_B = 12, 120      # the camera moves from the first frame of the opening
CARD_RISE = 0.78
FLAP_REST = math.pi


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c], a)


def ease_io(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_in(t):
    t = min(1.0, max(0.0, t))
    return t * t


def walk(t, m0=0.5):
    """Already moving at the start (slope m0), easing out at the end (cubic Hermite)."""
    t = min(1.0, max(0.0, t))
    return (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2)


def link(o):
    bpy.context.collection.objects.link(o)
    return o


# ------------------------------------------------------------------ materials
def principled(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]


def paper(name, col_a, col_b, fibre=1.0):
    """Cotton paper: a faint mottle, fine fibres in the bump, matte with a little light passing through."""
    m, nt, b = principled(name)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 6
    n.inputs["Detail"].default_value = 6
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb(col_a)
    ramp.color_ramp.elements[1].color = srgb(col_b)
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.88
    b.inputs["Subsurface Weight"].default_value = 0.08
    b.inputs["Subsurface Radius"].default_value = (0.5, 0.4, 0.3)
    b.inputs["Subsurface Scale"].default_value = 0.005
    f = nt.nodes.new("ShaderNodeTexNoise")
    f.inputs["Scale"].default_value = 420
    f.inputs["Detail"].default_value = 4
    f.inputs["Distortion"].default_value = 1.2
    nt.links.new(tc.outputs["Object"], f.inputs["Vector"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.12 * fibre
    bu.inputs["Distance"].default_value = 0.0005
    nt.links.new(f.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def gold():
    m, nt, b = principled("gold")
    b.inputs["Metallic"].default_value = 1.0
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 60
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#B58D4C")
    ramp.color_ramp.elements[1].color = srgb("#E8CB8A")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.28
    return m


def thread_mat():
    """Twisted gold cord: metallic with a spiral sheen."""
    m, nt, b = principled("thread")
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Base Color"].default_value = srgb("#C9A45A")
    b.inputs["Roughness"].default_value = 0.32
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.wave_type = "BANDS"
    wv.bands_direction = "DIAGONAL"
    wv.inputs["Scale"].default_value = 900
    nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.5
    nt.links.new(wv.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def linen():
    m, nt, b = principled("linen")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 2.5
    n.inputs["Detail"].default_value = 8
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = srgb("#C9BCA3")
    ramp.color_ramp.elements[1].color = srgb("#D6CAB3")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.95
    b.inputs["Sheen Weight"].default_value = 0.4
    w1 = nt.nodes.new("ShaderNodeTexWave")
    w1.inputs["Scale"].default_value = 160
    w2 = nt.nodes.new("ShaderNodeTexWave")
    w2.bands_direction = "Y"
    w2.inputs["Scale"].default_value = 160
    for w in (w1, w2):
        nt.links.new(tc.outputs["Object"], w.inputs["Vector"])
    mx = nt.nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    nt.links.new(w1.outputs["Fac"], mx.inputs[0])
    nt.links.new(w2.outputs["Fac"], mx.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.35
    nt.links.new(mx.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


# ------------------------------------------------------------------ geometry
def slab(name, pts, z0, z1, mat, bevel=0.0012):
    """A flat polygon (x, y points) given thickness: envelope panels, the card, gilt strips."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]
    hi = [bm.verts.new((x, y, z1)) for x, y in pts]
    bm.faces.new(hi)
    bm.faces.new(list(reversed(lo)))
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, (z1 - z0) * 0.45), segments=2, affect="EDGES")
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(mat)
    return ob


def strip(name, a, b, width, z0, z1, mat):
    """A thin gilt line from a to b."""
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    ln = math.hypot(dx, dy)
    nx, ny = -dy / ln * width / 2, dx / ln * width / 2
    return slab(name, [(ax + nx, ay + ny), (bx + nx, by + ny), (bx - nx, by - ny), (ax - nx, ay - ny)], z0, z1, mat,
                bevel=0)


def tube(name, pts, radius, mat):
    """A cord along a poly line of (x, y, z) points."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for p, (x, y, z) in zip(sp.points, pts):
        p.co = (x, y, z, 1)
    sp.use_endpoint_u = True
    sp.order_u = 3
    sp.resolution_u = 12
    ob = link(bpy.data.objects.new(name, cu))
    ob.data.materials.append(mat)
    return ob


def build_thread(mat, ztop):
    """The gold thread wound once round the envelope, tied in a small bow at the middle."""
    root = link(bpy.data.objects.new("thread", None))
    y = THREAD_Y
    r = 0.0048
    z = ztop + r
    hw = EW / 2 + r
    # across the top, over both edges, under the envelope
    loop = [(-hw - 0.004, y, -0.003), (-hw, y, z * 0.6), (-hw + 0.01, y, z), (-0.05, y, z), (0.05, y, z),
            (hw - 0.01, y, z), (hw, y, z * 0.6), (hw + 0.004, y, -0.003)]
    tube("cord", loop, r, mat).parent = root
    # the bow: two loops and two tails
    zb = z + 2 * r
    for s in (-1, 1):
        lp = [(0, y, zb), (s * 0.04, y + 0.03, zb + 0.003), (s * 0.1, y + 0.055, zb + 0.005),
              (s * 0.13, y + 0.016, zb + 0.005), (s * 0.11, y - 0.028, zb + 0.003), (s * 0.04, y - 0.011, zb),
              (0, y, zb)]
        tube(f"bowloop{s}", lp, r * 0.9, mat).parent = root
        tl = [(0, y, zb), (s * 0.025, y - 0.04, zb - 0.001), (s * 0.05, y - 0.095, z), (s * 0.065, y - 0.15, z),
              (s * 0.095, y - 0.2, z)]
        tube(f"tail{s}", tl, r * 0.85, mat).parent = root
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r * 2.2, location=(0, y, zb), segments=16, ring_count=8)
    k = bpy.context.object
    k.scale.z = 0.7
    k.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    k.parent = root
    return root


def cloth(mat):
    """A pale linen cloth with soft folds, flat where the envelope lies."""
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=160, size=4.4, location=(0, 0.3, -0.002))
    ob = bpy.context.object
    for v in ob.data.vertices:
        x, y = v.co.x, v.co.y
        far = max(0.0, max(abs(x) - 0.65, abs(y - 0.2) - 1.1)) / 0.5
        k = min(1.0, far)
        h = (0.03 * math.sin(x * 3.1 + y * 1.3) + 0.025 * math.sin(x * 6.3 - y * 4.1 + 1.2)
             + 0.015 * math.sin(y * 9.0 + x * 1.7)) * k
        v.co.z = max(0.0, h + 0.025 * k)
    for p in ob.data.polygons:
        p.use_smooth = True
    ob.data.materials.append(mat)
    return ob


# ------------------------------------------------------------------ scene
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = int(os.environ.get("SAMPLES", "48"))
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x = int(390 * 2 * scale)
    sc.render.resolution_y = int(844 * 2 * scale)
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.exposure = float(os.environ.get("EXPOSURE", "0.0"))
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#F2EEE6")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    sc.world = w

    env = paper("envelope", "#F1E8D6", "#F8F2E5", 1.6)
    card_m = paper("card", "#F7F2E7", "#FBF7EE", 0.7)
    lining = paper("lining", "#E9DDC4", "#F1E7D2")
    au = gold()
    cl = cloth(linen())
    cl.rotation_euler.z = math.radians(-6)

    hx, hy = EW / 2, EH / 2
    # back panel (its inside is seen once the flap is open)
    slab("back", [(-hx, -hy), (hx, -hy), (hx, hy), (-hx, hy)], 0, ET, lining)
    # the card, with a gilt double rule just inside its edge
    card = link(bpy.data.objects.new("card", None))
    cx, cy = CW / 2, CH / 2
    slab("cardbody", [(-cx, -cy), (cx, -cy), (cx, cy), (-cx, cy)], ET, ET + CT, card_m).parent = card
    for inset, wd in ((0.045, 0.006), (0.06, 0.0025)):
        x0, y0, x1, y1 = -cx + inset, -cy + inset, cx - inset, cy - inset
        for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
            s = strip("rule", a, b, wd, ET + CT, ET + CT + 0.0004, au)
            s.parent = card
    # the front of the envelope: two side flaps and the bottom flap folded over the card (the seams show)
    zp = Z_POCKET
    mid = (0.0, -0.06)
    slab("left", [(-hx, -hy), (mid[0] - 0.02, mid[1]), (-hx, hy)], zp, zp + 0.0012, env)
    slab("right", [(hx, hy), (mid[0] + 0.02, mid[1]), (hx, -hy)], zp, zp + 0.0012, env)
    slab("bottom", [(-hx, -hy), (hx, -hy), (hx - 0.03, -hy + 0.04), (0.0, -0.02), (-hx + 0.03, -hy + 0.04)],
         zp + 0.0012, zp + 0.0026, env)
    # the pointed top flap on its hinge along the top edge, edged in gold
    hinge = link(bpy.data.objects.new("hinge", None))
    hinge.location = (0, hy, zp + 0.0026)
    tip = (0.0, -FLAP_H)
    flap = slab("flap", [(-hx, 0), (hx, 0), (tip[0] + 0.03, tip[1] + 0.02), (tip[0] - 0.03, tip[1] + 0.02)], 0,
                0.0025, env)
    flap.parent = hinge
    for a, b in (((-hx + 0.05, -0.02), (tip[0] - 0.012, tip[1] + 0.075)),
                 ((hx - 0.05, -0.02), (tip[0] + 0.012, tip[1] + 0.075))):
        g = strip("flapgilt", a, b, 0.006, 0.0025, 0.0029, au)
        g.parent = hinge
    thread = build_thread(thread_mat(), zp + 0.0026 + 0.0013)
    # soft morning light from the upper left, and a broad fill so the paper stays light
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 4.2
    sun.angle = math.radians(4)
    sun.color = (1.0, 0.95, 0.88)
    so = link(bpy.data.objects.new("sun", sun))
    so.rotation_euler = (math.radians(34), math.radians(-26), math.radians(-20))
    ar = bpy.data.lights.new("fill", "AREA")
    ar.energy = 90
    ar.size = 3
    ao = link(bpy.data.objects.new("fill", ar))
    ao.location = (1.2, -1.5, 2.5)
    ao.rotation_euler = (math.radians(35), math.radians(25), 0)
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 36
    cd.lens = 50
    cd.clip_start = 0.02
    cam = link(bpy.data.objects.new("cam", cd))
    sc.camera = cam
    return sc, hinge, card, thread, cam


# camera: from a gentle three-quarter view of the whole envelope (room above it for the names) to straight over
# the risen card, filling the frame with ivory paper
T0 = Vector((0.0, 0.16, 0.0))
T1 = Vector((0.0, CARD_RISE, ET + CT + 0.05))
TILT0, TILT1 = math.radians(14), math.radians(0)
D0, D1 = 3.25, 1.58


def pose(f, hinge, card, thread, cam):
    t = ease_in((f - THREAD_A) / (THREAD_B - THREAD_A))
    thread.location = (0, -0.95 * t, -0.004 * t)
    thread.scale = (1 + 0.04 * t, 1, 1)
    c = ease_io((f - FLAP_A) / (FLAP_B - FLAP_A))
    hinge.rotation_euler = (-FLAP_REST * c, 0, 0)
    # the open flap settles at the level of the back panel, under the card that slides out over it
    hinge.location.z = Z_POCKET + 0.0026 + (ET - 0.0016 - Z_POCKET - 0.0026) * ease_io((f - FLAP_A - 12) / 18)
    k = ease_io((f - CARD_A) / (CARD_B - CARD_A))
    card.location = (0, CARD_RISE * k, 0.004 * k)
    card.rotation_euler = (math.radians(-4) * math.sin(math.pi * k), 0, 0)
    u = walk((f - MOVE_A) / (MOVE_B - MOVE_A), 0.45)
    tgt = T0.lerp(T1, u)
    tilt = TILT0 + (TILT1 - TILT0) * u
    d = D0 + (D1 - D0) * u
    cam.location = tgt + Vector((0, -math.sin(tilt) * d, math.cos(tilt) * d))
    cam.rotation_euler = (tilt, 0, 0)


sc, hinge, card, thread, cam = build()
frames = [int(x) for x in os.environ["FRAMES"].split(",")] if os.environ.get("FRAMES") else None
if cover:
    sc.cycles.samples = int(os.environ.get("SAMPLES", 128))
    pose(0, hinge, card, thread, cam)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in frames or range(first, last + 1):
        sc.frame_set(f)
        pose(f, hinge, card, thread, cam)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
