"""Old candles for Hikayetna (Dec 12 2026, Mohamed: "add some of this kind of candle" after removing the lanterns).

Ivory beeswax candles that have burnt for a long evening (melted crater, drips running down and pooling in the
drip pan) on worn brass candlesticks. Modelled here (lathe-turned brass, wax as metaballs so drips fuse with the
body) and rendered on a transparent background. The flame is NOT in the render: the page draws it in CSS at the
wick so it can flicker; a warm point light sits where the flame is so the wax glows around the wick.

Run: /tmp/bpyenv/bin/python candles.py <out_dir> [samples]
Writes candle-a.png (tall stick), candle-b.png (medium, more drips), candle-c.png (stub on a chamberstick) and
wicks.json with the wick tip of each in % of the image (left, top), for the CSS flame.
"""
import json
import math
import os
import random
import sys

import bpy  # noqa: I001  (bpy must load before bmesh)
import bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/candles"
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 96
os.makedirs(OUT, exist_ok=True)


def srgb(h, a=1.0):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, a)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "AgX"
    w = bpy.data.worlds.new("w")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#3A2C1E")
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    sc.world = w
    return sc


# ------------------------------------------------------------------ materials
def brass():
    m = bpy.data.materials.new("brass")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Metallic"].default_value = 1.0
    # tarnish: dark brown patina in patches, brighter worn brass on the high points
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 6
    n.inputs["Detail"].default_value = 10
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.38
    ramp.color_ramp.elements[0].color = srgb("#6E5226")
    ramp.color_ramp.elements[1].position = 0.62
    ramp.color_ramp.elements[1].color = srgb("#CDA65C")
    nt.links.new(n.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    r = nt.nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value = 0.28
    r.inputs["To Max"].default_value = 0.55
    nt.links.new(n.outputs["Fac"], r.inputs["Value"])
    nt.links.new(r.outputs["Result"], b.inputs["Roughness"])
    # fine scratches / hammer marks
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 140
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.08
    nt.links.new(n2.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def wax():
    m = bpy.data.materials.new("wax")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb("#EEDCB2")
    b.inputs["Subsurface Weight"].default_value = 1.0
    b.inputs["Subsurface Radius"].default_value = (0.9, 0.55, 0.25)
    b.inputs["Subsurface Scale"].default_value = 0.35
    b.inputs["Roughness"].default_value = 0.42
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 18
    n.inputs["Detail"].default_value = 6
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.12
    nt.links.new(n.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    # a little soot-yellowing near the top of old wax
    return m


def plain(name, col, rough=0.6, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(col)
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = srgb(emit)
        b.inputs["Emission Strength"].default_value = strength
    return m


# ------------------------------------------------------------------ geometry
def lathe(name, prof, mat, seg=96):
    """Spin an (r, z) profile around Z."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    verts = [bm.verts.new((r, 0, z)) for r, z in prof]
    edges = [bm.edges.new((verts[i], verts[i + 1])) for i in range(len(verts) - 1)]
    bmesh.ops.spin(bm, geom=verts + edges, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.tau, steps=seg,
                   use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob


def smooth_profile(pts, n=6):
    """Catmull-Rom through the profile points so the turned brass has soft, real curves."""
    out = []
    for i in range(len(pts) - 1):
        p0 = pts[max(0, i - 1)]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[min(len(pts) - 1, i + 2)]
        for k in range(n):
            t = k / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
                                    + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(pts[-1])
    return [(max(0.0, r), z) for r, z in out]


def candle_wax(z0, height, radius, drips, seed, pool_r, hang=0, lip_z=0.0, pan_z=None):
    """Wax body as metaballs: column, a melted crater with a ragged rim, drips running down, a pool in the pan."""
    rnd = random.Random(seed)
    mb = bpy.data.metaballs.new("wax")
    mb.resolution = 0.035
    mb.render_resolution = 0.022
    mb.threshold = 0.6
    ob = bpy.data.objects.new("wax", mb)
    bpy.context.collection.objects.link(ob)
    ztop = z0 + height
    # the column: stacked balls so the side is slightly uneven like hand-dipped wax
    steps = int(height / 0.22) + 1
    for i in range(steps + 1):
        z = z0 + 0.1 + (height - 0.25) * i / steps
        e = mb.elements.new()
        e.type = "BALL"
        e.co = (rnd.uniform(-0.012, 0.012), rnd.uniform(-0.012, 0.012), z)
        e.radius = radius * 1.12
        e.stiffness = 2.0
    # ragged rim: wax heaped unevenly around a melted hollow
    for k in range(14):
        a = k / 14 * math.tau + rnd.uniform(-0.15, 0.15)
        e = mb.elements.new()
        e.type = "BALL"
        rr = radius * rnd.uniform(0.66, 0.8)
        e.co = (rr * math.cos(a), rr * math.sin(a), ztop - rnd.uniform(0.0, 0.25))
        e.radius = radius * rnd.uniform(0.34, 0.48)
        e.stiffness = 2.0
    hollow = mb.elements.new()
    hollow.type = "BALL"
    hollow.use_negative = True
    hollow.co = (0, 0, ztop + 0.08)
    hollow.radius = radius * 1.05
    hollow.stiffness = 2.2
    # drips: chains of small blobs from the rim, thinning then a bulb where the drop stopped
    for d in range(drips):
        a = rnd.uniform(0, math.tau)
        length = rnd.uniform(0.25, 1.0) * height * (0.9 if d % 3 else 1.0)
        n = max(4, int(length / 0.09))
        for i in range(n + 1):
            t = i / n
            z = ztop - 0.12 - length * t
            if z < z0 + 0.05:
                break
            wob = a + 0.08 * math.sin(t * 7 + d)
            rr = radius * 0.98 + 0.02
            e = mb.elements.new()
            e.type = "ELLIPSOID"
            e.co = (rr * math.cos(wob), rr * math.sin(wob), z)
            w = 0.075 + 0.04 * (1 - t) + (0.06 if i == n else 0.0)
            e.size_x = e.size_y = 1.0
            e.size_z = 1.35
            e.radius = w * 1.6
            e.stiffness = 2.0
    # pool of wax that ran into the drip pan, with a couple of runs over its edge
    if pool_r:
        for k in range(40):
            a = k / 40 * math.tau + rnd.uniform(-0.1, 0.1)
            # the pool spreads further on one side, where the wax ran
            reach = pool_r * (0.75 + 0.25 * math.cos(a - 0.6)) - 0.2
            inner = radius if pan_z is None else 0.95  # around the socket when the pool lies in the pan
            rr = inner + rnd.uniform(0.0, 1.0) * max(0.05, reach - inner)
            e = mb.elements.new()
            e.type = "ELLIPSOID"
            e.co = (rr * math.cos(a), rr * math.sin(a), (z0 if pan_z is None else pan_z) - 0.02)
            e.size_x = e.size_y = 1.0
            e.size_z = 0.28
            e.radius = rnd.uniform(0.3, 0.42)
            e.stiffness = 2.0
        # wax hanging over the lip of the pan like small icicles
        for k in range(hang):
            a = 0.6 + rnd.uniform(-1.3, 1.3)
            rr = pool_r - 0.05
            ln = rnd.uniform(0.15, 0.5)
            for i in range(6):
                t = i / 5
                e = mb.elements.new()
                e.type = "BALL"
                e.co = (rr * math.cos(a), rr * math.sin(a), lip_z - ln * t)
                e.radius = (0.14 - 0.04 * t + (0.04 if i == 5 else 0)) * 1.2
                e.stiffness = 2.0
    ob.data.materials.append(wax())
    return ob, ztop


def wick(ztop, lean=0.08):
    """Charred curled wick; returns the tip in world space."""
    pts = [(0, 0, ztop - 0.25), (0.0, 0, ztop + 0.05), (lean * 0.4, 0, ztop + 0.22), (lean, 0, ztop + 0.34)]
    cu = bpy.data.curves.new("wick", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.028
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for p, c in zip(sp.points, pts):
        p.co = (*c, 1)
    ob = bpy.data.objects.new("wick", cu)
    bpy.context.collection.objects.link(ob)
    ob.data.materials.append(plain("char", "#14100C", 0.9))
    # the ember at the tip
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.035, location=pts[-1])
    bpy.context.object.data.materials.append(plain("ember", "#3A1A08", 0.6, "#FF7A1A", 6.0))
    return Vector(pts[-1])


def flame_light(tip, power):
    li = bpy.data.lights.new("flame", "POINT")
    li.energy = power
    li.color = (1.0, 0.62, 0.28)
    li.shadow_soft_size = 0.12
    ob = bpy.data.objects.new("flame", li)
    ob.location = tip + Vector((0, 0, 0.38))
    bpy.context.collection.objects.link(ob)


def lights():
    # soft warm room light from the front-left so the brass and the wax read on the parchment page
    li = bpy.data.lights.new("key", "AREA")
    li.energy = 900
    li.size = 8
    li.color = (1.0, 0.86, 0.7)
    ob = bpy.data.objects.new("key", li)
    ob.location = (-7, -9, 9)
    ob.rotation_euler = (math.radians(55), 0, math.radians(-38))
    bpy.context.collection.objects.link(ob)
    li2 = bpy.data.lights.new("rim", "AREA")
    li2.energy = 400
    li2.size = 5
    li2.color = (1.0, 0.8, 0.55)
    ob2 = bpy.data.objects.new("rim", li2)
    ob2.location = (6, 6, 8)
    ob2.rotation_euler = (math.radians(-50), 0, math.radians(140))
    bpy.context.collection.objects.link(ob2)


def camera(target_z, height, res):
    cam = bpy.data.cameras.new("cam")
    cam.lens = 85
    ob = bpy.data.objects.new("cam", cam)
    bpy.context.collection.objects.link(ob)
    dist = height * 2.9
    tilt = math.radians(9)
    ob.location = (0, -dist * math.cos(tilt), target_z + dist * math.sin(tilt))
    d = Vector((0, 0, target_z)) - ob.location
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc = bpy.context.scene
    sc.camera = ob
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    # fit the height of the object in the frame
    cam.sensor_fit = "VERTICAL"
    cam.sensor_height = 36
    return ob


# ------------------------------------------------------------------ the three candles
TALL = [(0, 0), (2.05, 0), (2.15, 0.1), (2.05, 0.24), (1.6, 0.42), (1.05, 0.66), (0.62, 0.98), (0.5, 1.3),
        (0.78, 1.62), (0.5, 1.94), (0.36, 2.4), (0.34, 3.3), (0.56, 3.58), (0.36, 3.86), (0.44, 4.1),
        (1.15, 4.26), (1.42, 4.36), (1.36, 4.46), (1.0, 4.42), (0.86, 4.5), (0.86, 4.92), (0.8, 4.95),
        (0.0, 4.95)]
MID = [(0, 0), (1.75, 0), (1.82, 0.1), (1.7, 0.22), (1.1, 0.42), (0.6, 0.7), (0.42, 1.0), (0.68, 1.3),
       (0.42, 1.6), (0.48, 1.9), (1.2, 2.06), (1.45, 2.16), (1.38, 2.26), (1.0, 2.22), (0.86, 2.3),
       (0.86, 2.7), (0.8, 2.74), (0.0, 2.74)]
# chamberstick: a wide dished tray and a short socket
CHAMBER = [(0, 0), (2.4, 0), (2.55, 0.08), (2.62, 0.26), (2.5, 0.34), (2.2, 0.2), (1.2, 0.16), (0.95, 0.22),
           (0.9, 0.5), (0.98, 0.62), (0.88, 0.7), (0.82, 0.72), (0.0, 0.72)]


def chamber_handle(mat):
    """The finger ring of the chamberstick."""
    bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.1, location=(2.55, 0.0, 0.62),
                                     rotation=(math.radians(90), 0, 0))
    ob = bpy.context.object
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()


def build(kind):
    reset()
    bm = brass()
    if kind == "a":
        lathe("stick", smooth_profile([(r, z * 1.25) for r, z in TALL]), bm)
        _, ztop = candle_wax(6.1, 5.4, 0.5, 9, 3, 1.3, 3, 5.5, 5.58)
        res, z_mid, h = (520, 1440), 6.2, 12.2
    elif kind == "b":
        lathe("stick", smooth_profile(MID), bm)
        _, ztop = candle_wax(2.68, 3.2, 0.6, 13, 8, 1.35, 4, 2.18, 2.25)
        res, z_mid, h = (560, 1100), 3.2, 6.9
    else:
        lathe("stick", smooth_profile(CHAMBER), bm)
        chamber_handle(bm)
        _, ztop = candle_wax(0.7, 1.5, 0.6, 10, 12, 1.6, 0, 0.0, 0.22)
        res, z_mid, h = (780, 520), 1.15, 3.6
    tip = wick(ztop)
    flame_light(tip, 22 if kind != "c" else 16)
    lights()
    cam = camera(z_mid, h, res)
    sc = bpy.context.scene
    # frame: the whole candle + room for the flame above the wick (85 mm, vertical fit)
    bpy.context.view_layer.update()
    p = world_to_camera_view(sc, cam, tip)
    sc.render.filepath = os.path.join(OUT, f"candle-{kind}.png")
    bpy.ops.render.render(write_still=True)
    return {"left": round(p.x * 100, 2), "top": round((1 - p.y) * 100, 2)}


if __name__ == "__main__":
    kinds = os.environ.get("KINDS", "a,b,c").split(",")
    wicks = {}
    path = os.path.join(OUT, "wicks.json")
    if os.path.exists(path):
        wicks = json.load(open(path))
    for k in kinds:
        wicks[k] = build(k)
        print("wick", k, wicks[k])
    json.dump(wicks, open(path, "w"), indent=1)
