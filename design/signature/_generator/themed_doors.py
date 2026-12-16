"""Themed doors (Dec 8 2026, Mohamed after inviti.tn's Sidi Bou Saïd: "a door opening, but a significant door
related to the theme, and slower"). Each theme gets its own door, modelled in Blender and rendered face-on as three
transparent stills that the invitation animates in CSS (the leaves swing open, the camera moves through the
doorway onto a real photograph of the place):

    facade.png  the wall and the door casing, the doorway left transparent
    door-l.png  the left leaf, door-r.png the right leaf, each drawn at its place in the full frame

Themes: sbs (Sidi Bou Saïd: blue studded door, iron ring knockers, whitewashed wall), dje (Djerba: whitewashed
menzel, arched teal palm-wood door), sah (Tozeur: ochre brick relief, palm-wood door with three knockers),
dar (Tunis medina: limestone horseshoe arch, mustard door with black studs).

Run: python3 themed_doors.py <theme> <out_dir> [scale]      (scale 1.0 = 780 x 1688, the 2x phone frame)
"""
import math
import os
import random
import sys

theme = sys.argv[1]
out = sys.argv[2]
scale = sys.argv[3] if len(sys.argv) > 3 else "1.0"
sys.argv = [sys.argv[0], out, scale]
os.environ["ONLY"] = ""
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import palais as P  # noqa: E402
from palais_hall import Batch  # noqa: E402

random.seed(5)
W, H = P.W, P.H
DW, DH = P.DOOR_W, P.DOOR_H
Y0, Y1 = P.DOOR_Y0, P.DOOR_Y1
CY = (Y0 + Y1) / 2


# ------------------------------------------------------------------ materials
def plaster(color="#F5F3EE", strength=0.12):
    """Lime-washed plaster: soft, uneven, brushed."""
    m = P.mat("plaster", color, 0.92)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 9
    n1.inputs["Detail"].default_value = 12
    n1.inputs["Roughness"].default_value = 0.7
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = strength
    bu.inputs["Distance"].default_value = 0.02
    nt.links.new(n1.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    # faint tonal patches of the wash
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 2.5
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["Factor"].default_value = 0.12
    mix.inputs["A"].default_value = P.srgb(color)
    mix.inputs["B"].default_value = P.srgb("#E3DFD6")
    nt.links.new(n2.outputs["Fac"], mix.inputs["Factor"])
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.45
    ramp.inputs["From Max"].default_value = 0.75
    ramp.inputs["To Max"].default_value = 0.35
    nt.links.new(n2.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(ramp.outputs["Result"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    return m


def painted_wood(color, rough=0.5, grain=0.25):
    """Gloss paint over wood: the grain shows through as fine streaks in the relief."""
    m = P.mat("paint_" + color, color, rough, coat=0.25)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Y"
    wave.inputs["Scale"].default_value = 6
    wave.inputs["Distortion"].default_value = 9
    wave.inputs["Detail"].default_value = 6
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = grain
    bu.inputs["Distance"].default_value = 0.004
    nt.links.new(wave.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def iron():
    return P.mat("iron", "#1C1C1F", 0.42, metallic=0.75, bump=0.05, bump_scale=200)


def stone(color="#DAD3C5"):
    return P.mat("stone_" + color, color, 0.8, bump=0.12, bump_scale=40)


# ------------------------------------------------------------------ helpers
def wall_with_hole(m, hole, z=-0.12, extra=None):
    """A wall plane covering the frame with the doorway cut out (hole: a cutter object, removed afterwards)."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, z))
    wl = bpy.context.object
    wl.scale = (W * 1.5, H * 1.5, 1)
    bpy.ops.object.transform_apply(scale=True)
    mod = wl.modifiers.new("s", "SOLIDIFY")
    mod.thickness = 0.06
    bpy.context.view_layer.objects.active = wl
    bpy.ops.object.modifier_apply(modifier="s")
    for cut in [hole] + (extra or []):
        mod = wl.modifiers.new("cut", "BOOLEAN")
        mod.object = cut
        mod.operation = "DIFFERENCE"
        bpy.ops.object.modifier_apply(modifier="cut")
        bpy.data.objects.remove(cut)
    wl.data.materials.append(m)
    return wl


def arch_cutter(x0, x1, y0, yspring, z=0.0, depth=1.0, horseshoe=1.0):
    """A prism shaped like an arched opening: straight jambs up to yspring, then a semicircle
    (horseshoe > 1 lets the arc run past the half circle, as in a Tunisian horseshoe arch)."""
    r = (x1 - x0) / 2 * horseshoe
    cx = (x0 + x1) / 2
    pts = [(x0, y0), (x1, y0)]
    if horseshoe > 1.0:
        a0 = math.asin(((x1 - x0) / 2) / r)  # where the arc meets the jambs
        cyc = yspring - math.cos(a0) * r * 0.0
        span = math.pi + 2 * (math.pi / 2 - a0)
        start = -(math.pi / 2 - a0)
        for i in range(49):
            a = start + span * i / 48
            pts.append((cx + r * math.cos(a), cyc + r * math.sin(a)))
    else:
        for i in range(49):
            a = math.pi * i / 48
            pts.append((cx + r * math.cos(a), yspring + r * math.sin(a)))
    me = bpy.data.meshes.new("arch")
    verts = [(x, y, z - depth / 2) for x, y in pts] + [(x, y, z + depth / 2) for x, y in pts]
    n = len(pts)
    faces = [list(range(n))[::-1], list(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
    me.from_pydata(verts, [], faces)
    me.update()
    return P.link(bpy.data.objects.new("archcut", me))


def stud(b, x, y, z, r, m):
    b.sphere((x, y, z), r, m, sy=1.0)


def studs_line(b, a, c, every, r, z, m):
    A, C = Vector(a), Vector(c)
    n = max(1, int((C - A).length / every))
    for i in range(n + 1):
        p = A.lerp(C, i / n)
        stud(b, p.x, p.y, z, r, m)


def knocker(x, y, z, m, r=0.075):
    """Wrought iron ring knocker hanging from a studded boss."""
    P.cyl("boss", 0.045, 0.03, (x, y + r, z + 0.015), m, rot=(math.pi / 2, 0, 0), verts=24)
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.011, location=(x, y, z + 0.035), rotation=(0.25, 0, 0),
                                     major_segments=48, minor_segments=10)
    bpy.context.object.data.materials.append(m)
    bpy.ops.object.shade_smooth()


def lights(warm=True):
    """Late-morning Mediterranean sun from the upper left, raking across the studs, with a cool sky fill."""
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = float(os.environ.get("SUN", "2.8"))
    sun.angle = math.radians(3)
    sun.color = P.srgb("#FFF4E2" if warm else "#FFFFFF")[:3]
    o = P.link(bpy.data.objects.new("sun", sun))
    o.rotation_euler = SUN_ROT
    P.area("sky", (1.5, 1.0, 5.0), 6.0, float(os.environ.get("FILL", "150")), os.environ.get("FILLCOL", "#E3ECF8"), target=(0, 0, 0))


SUN_ROT = (math.radians(-32), math.radians(-46), 0)  # from the upper left, low: relief and long shadows
FLORA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../public/signature/flora/")


def leaf_shadows(names, spots):
    """Dappled shadows of branches on the wall (the branches themselves stay out of the picture)."""
    from mathutils import Euler
    d = Euler(SUN_ROT).to_matrix() @ Vector((0, 0, -1))
    for name, (x, y, w, rot) in zip(names, spots):  # (x, y): where the shadow falls on the wall
        t = (1.3 + 0.12) / -d.z
        o = P.image_plane(FLORA + name + ".webp", w, (x - d.x * t, y - d.y * t, 1.3), rot_z=rot)
        o.visible_camera = False
        o.visible_glossy = False


def leaf_objects(build, side):
    before = set(bpy.data.objects)
    build(side)
    return [o for o in bpy.data.objects if o not in before]


# ------------------------------------------------------------------ Sidi Bou Saïd
SBS_BLUE = "#0B4FA8"


def sbs_facade():
    wall = plaster("#F6F4EF")
    blue = painted_wood(SBS_BLUE, 0.45)
    hole = P.box("cut", (DW, DH, 2), (0, CY, 0), wall)
    wall_with_hole(wall, hole)
    cw = 0.11  # blue casing
    for s in (-1, 1):
        P.box("jamb", (cw, DH + cw, 0.1), (s * (DW / 2 + cw / 2), CY + cw / 2, -0.05), blue, bevel=0.012)
    P.box("head", (DW, cw, 0.1), (0, Y1 + cw / 2, -0.05), blue, bevel=0.012)
    # a whitewashed hood over the door, as on the houses of the village
    P.box("hood", (DW + 2 * cw + 0.24, 0.07, 0.22), (0, Y1 + cw + 0.2, -0.02), plaster("#F7F5F0", 0.05), bevel=0.02)
    # stone threshold and the cobbled lane
    P.box("threshold", (DW + 2 * cw + 0.12, 0.08, 0.3), (0, Y0 - 0.04, 0.03), stone("#D9D4CA"), bevel=0.012)
    P.box("lane", (W * 1.6, H / 2 + Y0, 0.4), (0, (Y0 - 0.08 - H / 2) / 2 - 0.04, 0.0), stone("#CFC8BA"), bevel=0.01)
    leaf_shadows(["olive", "jasmine", "olive"], [(-0.85, 1.75, 1.6, 0.6), (-0.1, 2.05, 1.3, -0.4), (0.95, 1.2, 1.1, 2.5)])


def sbs_leaf(side):
    lw = DW / 2
    cx = side * lw / 2
    blue = painted_wood(SBS_BLUE, 0.45)
    ir = iron()
    P.box("slab", (lw - 0.006, DH - 0.006, 0.07), (cx, CY, -0.035), blue, bevel=0.01)
    b = Batch()
    z = 0.002
    # raised panels: an upper and a lower field, each edged with a moulding
    fields = [(Y1 - 0.12 - 1.22 / 2, 1.22), (Y0 + 0.12 + 1.22 / 2, 1.22)]
    pw = lw - 0.16
    for fy, fh in fields:
        P.box("field", (pw, fh, 0.035), (cx, fy, z + 0.012), blue, bevel=0.02)
    # studs: a double row around the leaf, a row around each field, a diamond with a boss in each field
    e = 0.04
    x0, x1 = cx - lw / 2 + e, cx + lw / 2 - e
    for y in (Y0 + e, Y1 - e):
        studs_line(b, (x0, y), (x1, y), 0.07, 0.021, z + 0.012, ir)
    for x in (x0, x1):
        studs_line(b, (x, Y0 + e), (x, Y1 - e), 0.07, 0.021, z + 0.012, ir)
    for fy, fh in fields:
        fx0, fx1, fy0, fy1 = cx - pw / 2 + 0.03, cx + pw / 2 - 0.03, fy - fh / 2 + 0.03, fy + fh / 2 - 0.03
        for a, c in (((fx0, fy0), (fx1, fy0)), ((fx1, fy0), (fx1, fy1)), ((fx1, fy1), (fx0, fy1)), ((fx0, fy1), (fx0, fy0))):
            studs_line(b, a, c, 0.062, 0.016, z + 0.032, ir)
        dx, dy = pw * 0.33, fh * 0.32
        pts = [(cx, fy + dy), (cx + dx, fy), (cx, fy - dy), (cx - dx, fy), (cx, fy + dy)]
        for a, c in zip(pts, pts[1:]):
            studs_line(b, a, c, 0.052, 0.015, z + 0.032, ir)
        stud(b, cx, fy, z + 0.04, 0.04, ir)
        for k in range(8):  # a small rosette of studs around the boss
            a = k * math.pi / 4
            stud(b, cx + 0.075 * math.cos(a), fy + 0.075 * math.sin(a), z + 0.03, 0.011, ir)
    # the middle rail between the fields, with the knockers
    ry = (fields[0][0] - fields[0][1] / 2 + fields[1][0] + fields[1][1] / 2) / 2
    studs_line(b, (x0 + 0.04, ry + 0.07), (x1 - 0.04, ry + 0.07), 0.068, 0.014, z + 0.012, ir)
    studs_line(b, (x0 + 0.04, ry - 0.07), (x1 - 0.04, ry - 0.07), 0.068, 0.014, z + 0.012, ir)
    b.flush()
    knocker(cx, ry - 0.02, z, ir)


# ------------------------------------------------------------------ Djerba
DJE_TEAL = "#1F7C86"
DJE_SPRING = Y1 - DW / 2  # the arch's semicircle tops out at the doorway's top


def intersect_with(objs, cutter):
    """Join objs into one mesh and keep only what lies inside cutter (an arched door outline)."""
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1:
        bpy.ops.object.join()
    j = bpy.context.view_layer.objects.active
    for mo in list(j.modifiers):
        bpy.ops.object.modifier_apply(modifier=mo.name)
    mod = j.modifiers.new("in", "BOOLEAN")
    mod.object = cutter
    mod.operation = "INTERSECT"
    bpy.ops.object.modifier_apply(modifier="in")
    bpy.data.objects.remove(cutter)
    return j


def dje_facade():
    wall = plaster("#F7F6F2", 0.18)
    wall_with_hole(wall, arch_cutter(-DW / 2, DW / 2, Y0 - 0.5, DJE_SPRING, depth=2))
    # a raised whitewashed band follows the arch, and a teal-painted reveal inside it
    r = DW / 2 + 0.07
    pts = [(-r, Y0, 0.0)] + [(r * math.cos(a), DJE_SPRING + r * math.sin(a), 0.0)
                             for a in [math.pi - math.pi * i / 40 for i in range(41)]] + [(r, Y0, 0.0)]
    P.curve_obj("band", pts, plaster("#F8F7F3", 0.08), 0.06, res=6, poly=True)
    teal = painted_wood(DJE_TEAL, 0.55)
    rr = DW / 2 + 0.012
    pts2 = [(-rr, Y0, -0.07)] + [(rr * math.cos(a), DJE_SPRING + rr * math.sin(a), -0.07)
                                 for a in [math.pi - math.pi * i / 40 for i in range(41)]] + [(rr, Y0, -0.07)]
    P.curve_obj("reveal", pts2, teal, 0.02, res=6, poly=True)
    # a small niche with a clay pot beside the door, and the sandy ground
    P.box("bench", (W * 1.6, 0.16, 0.36), (0, Y0 + 0.02, 0.06), plaster("#F3F1EA", 0.1), bevel=0.04)
    P.box("ground", (W * 1.6, H / 2 + Y0, 0.4), (0, (Y0 - 0.06 - H / 2) / 2 - 0.04, 0.0), stone("#E5D9C2"), bevel=0.01)
    leaf_shadows(["dje-palm", "olive"], [(-0.7, 1.7, 2.2, 0.3), (0.9, 1.3, 1.2, 2.2)])


def dje_leaf(side):
    lw = DW / 2
    teal = painted_wood(DJE_TEAL, 0.55, grain=0.5)
    ir = iron()
    planks = []
    n = 4
    pw = lw / n
    for i in range(n):
        x = side * (i * pw + pw / 2)
        planks.append(P.box("plank", (pw - 0.008, Y1 - Y0 + 0.2, 0.06), (x, CY + 0.1, -0.03), teal, bevel=0.006))
    leaf = intersect_with(planks, arch_cutter(-DW / 2, DW / 2, Y0, DJE_SPRING, z=0, depth=1))
    # iron straps nailed across the planks, and a ring
    b = Batch()
    for y in (Y0 + 0.35, CY - 0.25, DJE_SPRING - 0.05):
        P.box("strap", (lw - 0.06, 0.05, 0.012), (side * lw / 2, y, 0.006), ir, bevel=0.004)
        studs_line(b, (side * 0.06, y), (side * (lw - 0.06), y), 0.09, 0.016, 0.014, ir)
    b.flush()
    knocker(side * 0.12, CY - 0.05, 0.0, ir, r=0.06)
    return leaf


# ------------------------------------------------------------------ Sahara (Tozeur)
SAH_WOOD = "#7A5638"


def brick_wall(color="#C99E6A"):
    """Sun-baked Tozeur bricks: a brick texture with deep mortar joints in the relief."""
    m = P.mat("bricks", color, 0.9)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.inputs["Scale"].default_value = 9
    br.inputs["Mortar Size"].default_value = 0.012
    br.inputs["Color1"].default_value = P.srgb(color)
    br.inputs["Color2"].default_value = P.srgb("#B98C58")
    br.inputs["Mortar"].default_value = P.srgb("#D9C3A0")
    br.inputs["Brick Width"].default_value = 0.5
    br.inputs["Row Height"].default_value = 0.17
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.45
    bu.inputs["Distance"].default_value = 0.01
    nt.links.new(br.outputs["Fac"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def sah_facade():
    """Tozeur brickwork: every brick modelled; inside a frame around the door and a frieze above it, the bricks
    stand proud of the wall in a lattice of diamonds, the way the old quarter of Ouled el Hadef is built."""
    mortar = P.mat("mortar", "#D9C49F", 0.95, bump=0.2, bump_scale=80)
    hole = P.box("cut", (DW, DH, 2), (0, CY, 0), mortar)
    wall_with_hole(mortar, hole, z=-0.1)
    tones = [P.mat(f"brick{i}", c, 0.88, bump=0.25, bump_scale=70) for i, c in enumerate(("#C89A62", "#BF8F57", "#D2A86F", "#B8874F"))]
    import bmesh as bmx
    from mathutils import Matrix as Mx
    b = Batch()
    bw, bh, gap = 0.11, 0.045, 0.008
    rows = int(H / (bh + gap)) + 4
    for j in range(rows):
        y = -H / 2 - 0.1 + j * (bh + gap)
        off = (bw + gap) / 2 if j % 2 else 0.0
        for i in range(-12, 13):
            x = i * (bw + gap) + off
            if abs(x) < DW / 2 + bw / 2 and y < Y1 + 0.02 and y > Y0 - 0.2:
                continue  # the doorway
            if abs(x) > W / 2 + bw:
                continue
            in_frame = abs(x) < DW / 2 + 0.42 and Y0 < y < Y1 + 0.42
            in_frieze = Y1 + 0.55 < y < Y1 + 1.05
            proud = (in_frame or in_frieze) and ((i + j) % 4 == 0 or (i - j) % 4 == 0)
            z = -0.05 + (0.05 if proud else (-0.025 if (in_frame or in_frieze) else 0.0))
            m = tones[(i * 7 + j * 3) % 4]
            bmx.ops.create_cube(b._bm(m), size=1.0, matrix=Mx.Translation((x, y, z)) @ Mx.Diagonal((bw, bh, 0.06, 1)))
    # a soldier course for the lintel
    for i in range(int((DW + 0.3) / 0.05)):
        x = -DW / 2 - 0.15 + i * 0.05 + 0.025
        bmx.ops.create_cube(b._bm(tones[i % 4]), size=1.0, matrix=Mx.Translation((x, Y1 + 0.07, -0.03)) @ Mx.Diagonal((0.042, 0.13, 0.07, 1)))
    b.flush()
    P.box("ground", (W * 1.6, H / 2 + Y0, 0.4), (0, (Y0 - 0.06 - H / 2) / 2 - 0.04, 0.0), stone("#DCC6A0"), bevel=0.01)
    leaf_shadows(["sah-palm", "sah-palm"], [(-0.8, 1.6, 2.4, 0.2), (1.0, 1.9, 1.8, -0.3)])


def sah_leaf(side):
    lw = DW / 2
    cx = side * lw / 2
    wood = painted_wood(SAH_WOOD, 0.8, grain=0.9)
    ir = iron()
    P.box("backing", (lw - 0.01, DH - 0.01, 0.03), (cx, CY, -0.05), P.mat("woodDark", "#3E2A1A", 0.9))
    for i in range(5):
        y = Y0 + (i + 0.5) * DH / 5
        P.box("board", (lw - 0.006, DH / 5 - 0.006, 0.06), (cx, y, -0.03), wood, bevel=0.012)
    b = Batch()
    # nail heads in a lattice of lozenges, as on the old doors of the medina of Tozeur
    for i in range(6):
        for j in range(18):
            x = cx - lw / 2 + 0.07 + i * (lw - 0.14) / 5
            y = Y0 + 0.1 + j * (DH - 0.2) / 17
            if (i + j) % 2 == 0:
                stud(b, x, y, 0.004, 0.014, ir)
    b.flush()
    # three knockers: the heavy ring for men, the lighter one for women, a small one for children
    knocker(side * 0.13, CY + 0.25, 0.0, ir, r=0.07)
    if side < 0:
        knocker(-0.2, CY - 0.1, 0.0, ir, r=0.05)
    else:
        knocker(0.2, CY - 0.4, 0.0, ir, r=0.035)


# ------------------------------------------------------------------ Dar (Tunis medina)
DAR_PAINT = "#C79428"
DAR_SPRING = Y1 - 0.62  # the leaves stop here; above, the horseshoe tympanum


def dar_facade():
    wall = plaster("#F4F0E6", 0.12)
    hole = P.box("cut", (DW, DAR_SPRING - Y0, 2), (0, (Y0 + DAR_SPRING) / 2, 0), wall)
    wall_with_hole(wall, hole)
    paint = painted_wood(DAR_PAINT, 0.5)
    ir = iron()
    # the tympanum under the arch, painted and studded in a sunburst
    r = DW / 2
    tymp = arch_cutter(-DW / 2, DW / 2, DAR_SPRING - 0.001, DAR_SPRING + 0.05, z=-0.06, depth=0.06, horseshoe=1.12)
    tymp.data.materials.append(paint)
    b = Batch()
    for k in range(13):
        a = math.pi * k / 12
        studs_line(b, (0.08 * math.cos(a), DAR_SPRING + 0.1 + 0.08 * math.sin(a)),
                   ((r - 0.08) * math.cos(a), DAR_SPRING + 0.1 + (r - 0.12) * math.sin(a)), 0.06, 0.014, -0.02, ir)
    stud(b, 0, DAR_SPRING + 0.1, -0.015, 0.03, ir)
    b.flush()
    # kadhel limestone frame: jambs, and a horseshoe arch of alternating black and white voussoirs
    st = stone("#E2DACA")
    dark = P.mat("blackstone", "#2B2A28", 0.5, bump=0.05)
    cw = 0.15
    for s in (-1, 1):
        P.box("jamb", (cw, DAR_SPRING - Y0 + 0.1, 0.12), (s * (DW / 2 + cw / 2), (Y0 + DAR_SPRING) / 2 + 0.05, -0.03), st, bevel=0.01)
        P.box("impost", (cw + 0.06, 0.06, 0.16), (s * (DW / 2 + cw / 2), DAR_SPRING + 0.1, -0.01), st, bevel=0.01)
    R0, R1 = r * 1.12, r * 1.12 + 0.17
    cy = DAR_SPRING + 0.1
    a0 = -math.asin(min(1.0, (DW / 2) / R0)) + math.pi / 2  # angle where the arch meets the jambs (from the vertical)
    span0 = -0.32
    n = 17
    for i in range(n):
        t0 = span0 + (math.pi - 2 * span0) * i / n
        t1 = span0 + (math.pi - 2 * span0) * (i + 1) / n
        me = bpy.data.meshes.new("v")
        pts = []
        for t in (t0, t1):
            pts.append((R0 * math.cos(t), cy + R0 * math.sin(t)))
        for t in (t1, t0):
            pts.append((R1 * math.cos(t), cy + R1 * math.sin(t)))
        verts = [(x, y, -0.09) for x, y in pts] + [(x, y, 0.03) for x, y in pts]
        faces = [[0, 1, 2, 3][::-1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
        me.from_pydata(verts, [], faces)
        me.update()
        o = P.link(bpy.data.objects.new("vous", me))
        o.data.materials.append(dark if i % 2 else st)
    P.box("threshold", (DW + 0.5, 0.1, 0.35), (0, Y0 - 0.05, 0.03), st, bevel=0.012)
    P.box("lane", (W * 1.6, H / 2 + Y0, 0.4), (0, (Y0 - 0.1 - H / 2) / 2 - 0.04, 0.0), stone("#CFC6B4"), bevel=0.01)
    leaf_shadows(["olive", "jasmine"], [(-0.9, 1.9, 1.6, 0.5), (0.9, 1.7, 1.3, 2.1)])


def dar_leaf(side):
    lw = DW / 2
    cx = side * lw / 2
    paint = painted_wood(DAR_PAINT, 0.5)
    ir = iron()
    lh = DAR_SPRING - Y0
    ly = (Y0 + DAR_SPRING) / 2
    P.box("slab", (lw - 0.006, lh - 0.006, 0.07), (cx, ly, -0.035), paint, bevel=0.01)
    b = Batch()
    e = 0.04
    x0, x1 = cx - lw / 2 + e, cx + lw / 2 - e
    for y in (Y0 + e, DAR_SPRING - e):
        studs_line(b, (x0, y), (x1, y), 0.06, 0.017, 0.012, ir)
    for x in (x0, x1):
        studs_line(b, (x, Y0 + e), (x, DAR_SPRING - e), 0.06, 0.017, 0.012, ir)
    # studded arabesques: an eight-pointed star in the upper field, a mihrab arch below, a row of crescents
    fy = DAR_SPRING - 0.55
    for k in range(8):
        a = k * math.pi / 4
        studs_line(b, (cx, fy), (cx + 0.24 * math.cos(a), fy + 0.24 * math.sin(a)), 0.05, 0.013, 0.012, ir)
    for k in range(16):
        a = k * math.pi / 8
        stud(b, cx + 0.27 * math.cos(a), fy + 0.27 * math.sin(a), 0.012, 0.013, ir)
    ay = Y0 + 0.3
    aw, ah = lw * 0.62, 1.0
    pts = [(cx - aw / 2, ay)] + [(cx + aw / 2 * math.cos(t), ay + ah - aw / 2 + aw / 2 * math.sin(t))
                                 for t in [math.pi - math.pi * i / 10 for i in range(11)]] + [(cx + aw / 2, ay)]
    for a, c in zip(pts, pts[1:]):
        studs_line(b, a, c, 0.05, 0.013, 0.012, ir)
    stud(b, cx, ay + ah * 0.45, 0.016, 0.03, ir)
    b.flush()
    # a heavy ring knocker on each leaf, and the little wicket door's knocker on the left
    knocker(cx, fy - 0.45, 0.0, ir, r=0.07)


# ------------------------------------------------------------------ Sidi Bou Saïd v2 (Dec 12 2026, after Mohamed's reference)
# A blue arched double door studded in stars, horseshoe niches and lancets, in a thick carved sandstone arch.
# Geometry in phone pixels (390 x 844, y down), converted to metres here. The stud motifs come from
# sbs_door_svg.py (the same drawing as the flat version), mapped onto this door.
S2_X0, S2_X1, S2_TOP, S2_BOT, S2_STONE = 65.0, 325.0, 200.0, 740.0, 44.0
S2_HALF = (S2_X1 - S2_X0) / 2
S2_SPRING = S2_TOP + S2_HALF
S2_BLUE = "#1474BF"


def px(x, y):
    return ((x - 195.0) * P.PX, (422.0 - y) * P.PX)


def weathered_paint(color, worn="#8FB9D6", wood="#7A6650"):
    """Old gloss paint on planks: grain in the relief, chalky worn patches, bare wood where it flaked."""
    m = P.mat("wpaint_" + color, color, 0.55, coat=0.12)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 22
    wave.inputs["Distortion"].default_value = 6
    wave.inputs["Detail"].default_value = 8
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (6.0, 0.8, 1.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    n = nt.nodes.new("ShaderNodeTexNoise")
    nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    n.inputs["Scale"].default_value = 3
    n.inputs["Detail"].default_value = 14
    n.inputs["Roughness"].default_value = 0.68
    # chalky lighter paint in broad patches
    r1 = nt.nodes.new("ShaderNodeMapRange")
    r1.inputs["From Min"].default_value = 0.5
    r1.inputs["From Max"].default_value = 0.72
    nt.links.new(n.outputs["Fac"], r1.inputs["Value"])
    m1 = nt.nodes.new("ShaderNodeMix")
    m1.data_type = "RGBA"
    m1.inputs["A"].default_value = P.srgb(color)
    m1.inputs["B"].default_value = P.srgb(worn)
    r1b = nt.nodes.new("ShaderNodeMath")
    r1b.operation = "MULTIPLY"
    r1b.inputs[1].default_value = 0.28
    nt.links.new(r1.outputs["Result"], r1b.inputs[0])
    nt.links.new(r1b.outputs["Value"], m1.inputs["Factor"])
    # flakes: small spots of bare wood
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 38
    n2.inputs["Detail"].default_value = 6
    r2 = nt.nodes.new("ShaderNodeMapRange")
    r2.inputs["From Min"].default_value = 0.68
    r2.inputs["From Max"].default_value = 0.72
    nt.links.new(n2.outputs["Fac"], r2.inputs["Value"])
    m2 = nt.nodes.new("ShaderNodeMix")
    m2.data_type = "RGBA"
    nt.links.new(m1.outputs["Result"], m2.inputs["A"])
    m2.inputs["B"].default_value = P.srgb(wood)
    nt.links.new(r2.outputs["Result"], m2.inputs["Factor"])
    # grain darkens the paint a little in its furrows
    m3 = nt.nodes.new("ShaderNodeMix")
    m3.data_type = "RGBA"
    m3.blend_type = "MULTIPLY"
    m3.inputs["Factor"].default_value = 0.12
    nt.links.new(m2.outputs["Result"], m3.inputs["A"])
    nt.links.new(wave.outputs["Color"], m3.inputs["B"])
    nt.links.new(m3.outputs["Result"], b.inputs["Base Color"])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(wave.outputs["Fac"], add.inputs[0])
    nt.links.new(r2.outputs["Result"], add.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.35
    bu.inputs["Distance"].default_value = 0.003
    nt.links.new(add.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def sandstone():
    """Carved yellow sandstone (kadhal): warm, porous, with darker veins and weathered pits."""
    m = P.mat("sandstone", "#D9B98A", 0.88)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 6
    n.inputs["Detail"].default_value = 15
    n.inputs["Roughness"].default_value = 0.72
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.35
    cr.color_ramp.elements[0].color = P.srgb("#B08655")
    cr.color_ramp.elements[1].position = 0.7
    cr.color_ramp.elements[1].color = P.srgb("#EBD5AA")
    nt.links.new(n.outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], b.inputs["Base Color"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 160
    n2.inputs["Detail"].default_value = 4
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(n.outputs["Fac"], add.inputs[0])
    nt.links.new(n2.outputs["Fac"], add.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.45
    bu.inputs["Distance"].default_value = 0.006
    nt.links.new(add.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def wedge(name, cx, cy, r0, r1, a0, a1, z0, z1, m, seg=8):
    """A voussoir: the stone between two radii and two angles (metres, angles in radians)."""
    pts_in = [(cx + r0 * math.cos(a0 + (a1 - a0) * i / seg), cy + r0 * math.sin(a0 + (a1 - a0) * i / seg)) for i in range(seg + 1)]
    pts_out = [(cx + r1 * math.cos(a0 + (a1 - a0) * i / seg), cy + r1 * math.sin(a0 + (a1 - a0) * i / seg)) for i in range(seg + 1)]
    ring = pts_in + pts_out[::-1]
    n = len(ring)
    verts = [(x, y, z0) for x, y in ring] + [(x, y, z1) for x, y in ring]
    faces = [list(range(n))[::-1], list(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = P.link(bpy.data.objects.new(name, me))
    mod = o.modifiers.new("b", "BEVEL")
    mod.width = 0.008
    mod.segments = 3
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def s2_stone_arch(st, cast_only=False):
    """The sandstone surround: voussoirs, a keystone, imposts and jamb blocks, standing proud of the wall."""
    objs = []
    cx, cy = px(195, S2_SPRING)
    r0, r1 = S2_HALF * P.PX + 0.004, (S2_HALF + S2_STONE) * P.PX
    n = 13
    gap = 0.004
    for i in range(n):
        a0 = math.pi * i / n
        a1 = math.pi * (i + 1) / n
        g = gap / r1
        extra = 0.025 if i == n // 2 else 0.0  # the keystone stands a little prouder
        objs.append(wedge("vous", cx, cy, r0, r1 + extra, a0 + g, a1 - g, -0.06, 0.07 + extra * 0.6, st))
    # jambs: blocks of alternating height
    x_in = S2_HALF * P.PX + 0.004
    x_out = (S2_HALF + S2_STONE) * P.PX
    yb = px(0, S2_BOT)[1]
    y = cy
    k = 0
    while y > yb + 0.01:
        h = 0.24 if k % 2 == 0 else 0.19
        h = min(h, y - yb)
        for s in (-1, 1):
            o = P.box("jamb", (x_out - x_in - gap, h - gap, 0.13), (s * (x_in + x_out) / 2, y - h / 2, 0.005), st, bevel=0.008)
            objs.append(o)
        y -= h
        k += 1
    # imposts: carved blocks where the arch springs
    for s in (-1, 1):
        objs.append(P.box("impost", (x_out - x_in + 0.05, 0.07, 0.17), (s * ((x_in + x_out) / 2 + 0.02), cy - 0.035, 0.02), st, bevel=0.012))
    # threshold
    objs.append(P.box("sill", (2 * x_out + 0.12, 0.09, 0.32), (0, yb - 0.045, 0.06), st, bevel=0.01))
    if cast_only:
        for o in objs:
            o.visible_camera = False
    return objs


def s2_facade():
    wall = plaster("#F6F4EF", 0.16)
    _, ys = px(0, S2_SPRING)
    _, yb = px(0, S2_BOT)
    x0, x1 = px(S2_X0, 0)[0], px(S2_X1, 0)[0]
    wall_with_hole(wall, arch_cutter(x0, x1, yb - 0.6, ys, depth=2))
    st = sandstone()
    s2_stone_arch(st)
    P.box("lane", (W * 1.6, H / 2 + yb, 0.4), (0, (yb - 0.09 - H / 2) / 2 - 0.045, 0.0), stone("#D6CFC2"), bevel=0.01)
    # the flowers drawn for the front layer cast their shadows on the wall and the stone (they are not seen)
    import sbs_flowers3d
    sbs_flowers3d.build(cast_only=True)


def s2_leaf(side):
    blue = weathered_paint(S2_BLUE)
    ir = iron()
    x0, x1 = px(S2_X0, 0)[0], px(S2_X1, 0)[0]
    _, ys = px(0, S2_SPRING)
    _, yt = px(0, S2_TOP)
    _, yb = px(0, S2_BOT)
    lw = (x1 - x0) / 2
    planks = []
    n = 5
    pw = lw / n
    for i in range(n):
        x = side * (i * pw + pw / 2)
        planks.append(P.box("plank", (pw - 0.004, yt - yb + 0.1, 0.07), (x, (yt + yb) / 2, -0.035), blue, bevel=0.004))
    leaf = intersect_with(planks, arch_cutter(x0 + 0.004, x1 - 0.004, yb + 0.002, ys, z=0, depth=1))
    # studs with real relief: domed iron heads
    import sbs_door_svg as D
    b = Batch()
    sx = S2_HALF / D.HALF
    sy = (S2_BOT - S2_TOP) / (D.DBOT - D.DTOP)
    for X, Y in D.leaf_studs(side):
        x = 195 + (X - 195) * sx
        y = S2_TOP + (Y - D.DTOP) * sy
        mx, my = px(x, y)
        stud(b, mx, my, 0.004, 0.0105, ir)
    for k in (346, 712):  # a big boss in the middle of each rosette
        lx = (D.DX0 + D.CX) / 2 if side < 0 else (D.CX + D.DX1) / 2
        mx, my = px(195 + (lx - 195) * sx, S2_TOP + (k - D.DTOP) * sy)
        stud(b, mx, my, 0.006, 0.016, ir)
    b.flush()
    if side > 0:
        kx, ky = px(195 + 34 * sx, S2_TOP + (486 - D.DTOP) * sy)
        knocker(kx, ky - 0.05, 0.0, ir, r=0.075)
        P.cyl("keyplate", 0.03, 0.012, (kx, ky - 0.36, 0.006), ir, rot=(0, 0, 0), verts=24)
    # the stone arch and the wall stay out of the picture but shade the top of the leaf
    s2_stone_arch(sandstone(), cast_only=True)
    import sbs_flowers3d
    sbs_flowers3d.build(cast_only=True)
    return leaf


def s2_front():
    """The jasmine and bougainvillea alone, drawn over the door leaves in the page.
    PETALS=0: leaves and stems only, and the flower spots written to <out>/spots.json for the photo flowers."""
    import json
    import sbs_flowers3d
    petals = os.environ.get("PETALS", "1") != "0"
    sbs_flowers3d.build(cast_only=False, petals=petals)
    with open(os.path.join(out, "spots.json"), "w") as fh:
        json.dump([(k, x / P.PX + 195, 422 - y / P.PX, z) for k, x, y, z, _ in sbs_flowers3d.SPOTS], fh)


# ------------------------------------------------------------------ Jasmin: ivory arched double door (Dec 12 2026)
# Mohamed: "check every door if it is 3D designed or not, they need to be real as much as possible". The Jasmin door
# was CSS. Now an ivory painted double door with fielded panels and champagne-gold beads, in a chunky moulded
# limestone arch (stepped fasciae, gold bead, carved keystone, imposts, plinths), on a marble step. The satin ribbon
# and the bow stay in CSS so they follow the palette.
IV_X0, IV_X1, IV_SPRING, IV_BOT = 82, 308, 330, 770
IV_HALF = (IV_X1 - IV_X0) / 2


def ivory_stone():
    m = P.mat("ivstone", "#ECE4D3", 0.72)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    n = nt.nodes.new("ShaderNodeTexNoise")
    nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
    n.inputs["Scale"].default_value = 2.5
    n.inputs["Detail"].default_value = 12
    n.inputs["Roughness"].default_value = 0.6
    cr = nt.nodes.new("ShaderNodeValToRGB")
    cr.color_ramp.elements[0].position = 0.38
    cr.color_ramp.elements[0].color = P.srgb("#DCD1BC")
    cr.color_ramp.elements[1].position = 0.68
    cr.color_ramp.elements[1].color = P.srgb("#F3EDE1")
    nt.links.new(n.outputs["Fac"], cr.inputs["Fac"])
    nt.links.new(cr.outputs["Color"], b.inputs["Base Color"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    n2.inputs["Scale"].default_value = 90
    n2.inputs["Detail"].default_value = 3
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(n.outputs["Fac"], add.inputs[0])
    nt.links.new(n2.outputs["Fac"], add.inputs[1])
    bu = nt.nodes.new("ShaderNodeBump")
    bu.inputs["Strength"].default_value = 0.14
    bu.inputs["Distance"].default_value = 0.004
    nt.links.new(add.outputs["Value"], bu.inputs["Height"])
    nt.links.new(bu.outputs["Normal"], b.inputs["Normal"])
    return m


def champagne():
    return P.mat("champagne", "#D8C08C", 0.28, metallic=1.0, bump=0.05, bump_scale=160)


def iv_surround(st, g, cast_only=False):
    """Stepped arch mouldings with straight jambs, keystone, imposts and plinths, all proud of the wall."""
    objs = []
    cx, cy = px(195, IV_SPRING)
    _, yb = px(0, IV_BOT)
    # (inner px, outer px, front z): an inner fascia, a recessed band, a bold outer roll
    rings = [(1, 15, 0.085), (15, 33, 0.055), (33, 50, 0.115)]
    for a, b_, zf in rings:
        r0, r1 = (IV_HALF + a) * P.PX, (IV_HALF + b_) * P.PX
        objs.append(wedge("ring", cx, cy, r0, r1, 0.0, math.pi, -0.06, zf, st, seg=64))
        for sgn in (-1, 1):
            xm = sgn * (r0 + r1) / 2
            objs.append(P.box("jamb", (r1 - r0, cy - yb, zf + 0.06), (xm, (cy + yb) / 2, (zf - 0.06) / 2), st, bevel=0.006))
    # gold beads between the bands
    for rp, zf in ((15, 0.09), (33, 0.12)):
        r = (IV_HALF + rp) * P.PX
        pts = [(sgn_x, y, zf) for sgn_x, y in []]
        pts = [(-r, yb + 0.02, zf), (-r, cy, zf)]
        pts += [(cx + r * math.cos(math.pi - math.pi * i / 64), cy + r * math.sin(math.pi - math.pi * i / 64), zf) for i in range(65)]
        pts += [(r, yb + 0.02, zf)]
        objs.append(P.curve_obj("bead", pts, g, 0.0055, res=8, poly=True))
    # keystone: a tapering block standing proud, with a carved rosette
    ky = cy + (IV_HALF + 25) * P.PX
    me = bpy.data.meshes.new("key")
    w0, w1, h = 0.075, 0.11, 0.3
    vs = []
    for z in (-0.06, 0.16):
        vs += [(-w0, ky - h / 2, z), (w0, ky - h / 2, z), (w1, ky + h / 2, z), (-w1, ky + h / 2, z)]
    me.from_pydata(vs, [], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
    key = P.link(bpy.data.objects.new("key", me))
    key.data.materials.append(st)
    mo = key.modifiers.new("b", "BEVEL")
    mo.width = 0.012
    mo.segments = 3
    objs.append(key)
    P.rosette(0, ky + 0.01, 0.17, 0.05, st)
    # imposts where the arch springs, and plinths at the foot
    xo = (IV_HALF + 50) * P.PX
    for sgn in (-1, 1):
        objs.append(P.box("impost", (0.32, 0.07, 0.2), (sgn * (xo - 0.15), cy - 0.035, 0.04), st, bevel=0.015))
        objs.append(P.box("impostcap", (0.36, 0.025, 0.22), (sgn * (xo - 0.15), cy + 0.012, 0.05), st, bevel=0.008))
        objs.append(P.box("plinth", (0.34, 0.34, 0.2), (sgn * (xo - 0.155), yb + 0.17, 0.04), st, bevel=0.015))
    # marble step
    objs.append(P.box("step", (2 * xo + 0.3, 0.08, 0.5), (0, yb - 0.04, 0.12), P.marble_mat("#F3EEE4", "#DCD0BB"), bevel=0.012))
    if cast_only:
        for o in objs:
            o.visible_camera = False
    return objs


def iv_facade():
    wall = plaster("#EFE6D5", 0.08)
    _, ys = px(0, IV_SPRING)
    _, yb = px(0, IV_BOT)
    x0, x1 = px(IV_X0, 0)[0], px(IV_X1, 0)[0]
    wall_with_hole(wall, arch_cutter(x0, x1, yb - 0.6, ys, depth=2))
    iv_surround(ivory_stone(), champagne())
    P.box("floor", (W * 1.6, H / 2 + yb, 0.4), (0, (yb - 0.08 - H / 2) / 2 - 0.04, -0.1), P.marble_mat("#EEE7DA", "#E0D5C2"), bevel=0.01)


def iv_moulding(cx, cy, w, h, m, arch=False, d=0.032):
    """A bold ivory bolection moulding standing round a panel, so each panel reads deep in the raking light."""
    w, h = w + 2 * d, h + 2 * d
    z = 0.018
    if arch:
        r = w / 2
        top = cy + h / 2 - r
        pts = [(cx + r * math.cos(math.pi * i / 36), top + r * math.sin(math.pi * i / 36), z) for i in range(37)]
        pts += [(cx - r, cy - h / 2, z), (cx + r, cy - h / 2, z)]
    else:
        x0, x1, y0, y1 = cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2
        pts = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]
    P.curve_obj("bolection", pts, m, 0.016, cyclic=True, res=12, poly=True)


def iv_leaf(side):
    paint = P.mat("ivpaint", "#F5F0E6", 0.36, coat=0.35, bump=0.015, bump_scale=300)
    g = champagne()
    x0, x1 = px(IV_X0, 0)[0], px(IV_X1, 0)[0]
    _, ys = px(0, IV_SPRING)
    _, yb = px(0, IV_BOT)
    lw = (x1 - x0) / 2
    slab = P.box("slab", (lw - 0.004, ys - yb + IV_HALF * P.PX + 0.1, 0.07), (side * lw / 2, (ys + IV_HALF * P.PX + yb) / 2, -0.035), paint, bevel=0.005)
    leaf = intersect_with([slab], arch_cutter(x0 + 0.004, x1 - 0.004, yb + 0.002, ys, z=0, depth=1))
    cx = side * lw / 2
    pw = (IV_HALF - 30) * P.PX
    # upper panel with a round top, a short frieze panel, a tall lower panel
    t0, t1 = px(0, 292)[1], px(0, 448)[1]
    P.panel(cx, (t0 + t1) / 2, pw, t0 - t1, 0.0, paint, g, arch=True)
    iv_moulding(cx, (t0 + t1) / 2, pw, t0 - t1, paint, arch=True)
    b0, b1 = px(0, 506)[1], px(0, 742)[1]
    P.panel(cx, (b0 + b1) / 2, pw, b0 - b1, 0.0, paint, g)
    iv_moulding(cx, (b0 + b1) / 2, pw, b0 - b1, paint)
    # a small carved jasmine rosette in each upper panel
    P.rosette(cx, px(0, 352)[1], 0.03, 0.05, paint)
    P.rosette(cx, px(0, 352)[1], 0.032, 0.022, g)
    # meeting stile bead and a slim brass lever under the ribbon
    xm = 0.004 * -side
    P.curve_obj("astragal", [(xm, yb + 0.02, 0.012), (xm, ys, 0.014), (xm, ys + IV_HALF * P.PX - 0.03, 0.012)], g, 0.007)
    hy = px(0, 528)[1]
    P.cyl("rose", 0.026, 0.012, (side * 0.055, hy, 0.006), g, rot=(0, 0, 0), verts=32)
    P.curve_obj("lever", [(side * 0.055, hy, 0.02), (side * 0.06, hy - 0.004, 0.04), (side * 0.15, hy - 0.012, 0.045)], g, 0.009)
    # the arch and the wall stay out of the picture but shade the leaf
    iv_surround(ivory_stone(), g, cast_only=True)
    return leaf


# ------------------------------------------------------------------ Gala: art-deco sliding doors (Dec 12 2026)
# Black lacquer slabs with brass inlay standing in relief: double fillet frame, a half sunburst round the seal
# (rays and two arcs), stepped deco bands, reeded fields top and bottom. Each slab is a full-frame still; the page
# slides them apart.
GALA_CY = 473


def lacquer():
    return P.mat("lacquer", "#131417", 0.42, coat=0.35, bump=0.01, bump_scale=400)


def brass():
    return P.mat("brass", "#DDB96E", 0.18, metallic=1.0, bump=0.03, bump_scale=200, aniso=0.4)


def gala_slab(side):
    lq, br = lacquer(), brass()
    xa, xb = (0, 197) if side < 0 else (193, 390)
    (x0, y0), (x1, y1) = px(xa, 0), px(xb, 844)
    P.box("slab", (x1 - x0, y0 - y1, 0.06), ((x0 + x1) / 2, (y0 + y1) / 2, -0.03), lq, bevel=0.003)

    def X(x):  # x in the left slab's drawing, mirrored for the right slab
        return x if side < 0 else 390 - x

    def tube(pts, r):
        P.curve_obj("brass", [(*px(X(x), y), z) for x, y, z in pts], br, r, poly=True, res=4)

    def rect(i, r):
        a, b = X(i) if side < 0 else X(197 - i + 193) , None
        xl, xr = (i, 197 - i + (0 if side < 0 else 0))
        pts = [(i, i, 0.006), (186 + (0 if side < 0 else 0), i, 0.006), (186, 844 - i, 0.006), (i, 844 - i, 0.006), (i, i, 0.006)]
        tube(pts, r)
    rect(14, 0.0065)
    rect(22, 0.0036)
    # meeting edge: a brass astragal
    tube([(195.5, 6, 0.01), (195.5, 838, 0.01)], 0.006)
    # half sunburst round the seal
    for k in range(11):
        a = math.radians(105 + k * 15)
        rr = 150 if k % 2 == 0 else 128
        p0 = (195 + 70 * math.cos(a), GALA_CY + 70 * math.sin(a))
        p1 = (195 + rr * math.cos(a), GALA_CY + rr * math.sin(a))
        tube([(p0[0], p0[1], 0.016), (p1[0], p1[1], 0.016)], 0.0045)
    for rr, t in ((165, 0.0065), (178, 0.004), (60, 0.0045)):
        pts = [(195 + rr * math.cos(math.radians(a)), GALA_CY + rr * math.sin(math.radians(a)), 0.006 if rr > 160 else 0.016) for a in range(90, 271, 3)]
        tube(pts, t)
    # stepped deco bands
    for (yA, yB, d) in ((120, 100, 1), (744, 764, -1)):
        tube([(22, yA, 0.006), (120, yA, 0.006), (140, yB, 0.006), (186, yB, 0.006)], 0.0058)
        tube([(22, yA + 12 * d, 0.006), (114, yA + 12 * d, 0.006), (134, yB + 12 * d, 0.006), (186, yB + 12 * d, 0.006)], 0.0036)
    # reeded lacquer fields at the top and the bottom
    for yA, yB in ((28, 92), (772, 816)):
        for x in range(30, 182, 7):
            (cx, cy0), (_, cy1) = px(X(x), yA), px(X(x), yB)
            P.cyl("reed", 0.0125, cy0 - cy1, (cx, (cy0 + cy1) / 2, 0.0), lq, rot=(math.pi / 2, 0, 0), verts=16)
    # a raised lacquer half-disc carrying the sunburst
    cx, cy = px(195, GALA_CY)
    a0, a1 = (math.pi / 2, 3 * math.pi / 2) if side < 0 else (-math.pi / 2, math.pi / 2)
    wedge("disc", cx, cy, 0.0005, 158 * P.PX, a0, a1, -0.01, 0.012, lq, seg=48)
    return None


def gala_lights():
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 2.2
    sun.angle = math.radians(8)
    sun.color = P.srgb("#FFF1DC")[:3]
    o = P.link(bpy.data.objects.new("sun", sun))
    o.rotation_euler = (math.radians(-28), math.radians(-34), 0)
    # long soft strips that the lacquer and the brass reflect
    P.area("stripA", (-3.0, 2.2, 0.9), 1.2, 380, "#FFE9C8", target=(0, 0, 0))
    P.area("stripB", (3.0, -1.6, 1.0), 1.0, 90, "#DDE6F2", target=(0, 0, 0))


# ------------------------------------------------------------------ Fil d'or: the drawn medina door made real (Dec 12)
# The gold line still draws the door; then this modelled door (same drawing, 300 x 560 viewBox of RitualGates.tsx)
# fades in under it and the line gives way. Ivory painted leaves with domed gold studs on the drawn nail pattern,
# raised panels with gold beads, gold ring knockers, in a limestone arch with two gold threads and gold nails.
def fx(x, y):
    return ((x - 150.0) * P.PX, (280.0 - y) * P.PX)


def fil_nails():
    pts = []
    for a in range(180, 269, 8):
        r = math.radians(a)
        pts.append((150 + 104 * math.cos(r), 178 + 104 * math.sin(r)))
    pts += [(46, y) for y in range(190, 531, 17)]
    pts += [(138, y) for y in range(120, 531, 17)]
    pts += [(x, 530) for x in range(63, 122, 17)]
    t = 0.0
    while t <= 1.0001:
        a = math.pi * (1 - t / 2)
        pts.append((92 + 30 * math.cos(a) * (1 - t * 0.1), 250 - 70 * math.sin(a) * t))
        t += 1 / 7
    cx, cy = 92, 410
    for i in range(16):
        a = i / 16 * 2 * math.pi
        k = 1 / (abs(math.cos(a)) + abs(math.sin(a)))
        pts.append((cx + 38 * math.cos(a) * k, cy + 62 * math.sin(a) * k))
    pts += [(cx, cy + d) for d in (-36, -18, 18, 36)] + [(cx + d, cy) for d in (-20, 20)] + [(cx, cy)]
    return pts


def fil_gold():
    return P.mat("filgold", "#D9B66A", 0.22, metallic=1.0, bump=0.04, bump_scale=180)


def fil_surround(cast_only=False):
    st = ivory_stone()
    g = fil_gold()
    objs = []
    cx, cy = fx(150, 178)
    _, yb = fx(0, 548)
    objs.append(wedge("ring", cx, cy, 116.5 * P.PX, 142 * P.PX, 0.0, math.pi, -0.06, 0.07, st, seg=64))
    for sgn in (-1, 1):
        r0, r1 = 116.5 * P.PX, 142 * P.PX
        objs.append(P.box("jamb", (r1 - r0, cy - yb, 0.13), (sgn * (r0 + r1) / 2, (cy + yb) / 2, 0.005), st, bevel=0.006))
    for rr in (124, 136):
        r = rr * P.PX
        pts = [(-r, yb + 0.01, 0.075), (-r, cy, 0.075)]
        pts += [(cx + r * math.cos(math.pi - math.pi * i / 64), cy + r * math.sin(math.pi - math.pi * i / 64), 0.075) for i in range(65)]
        pts += [(r, yb + 0.01, 0.075)]
        objs.append(P.curve_obj("thread", pts, g, 0.0042 if rr == 124 else 0.006, res=8, poly=True))
    b = Batch()
    for i in range(13):
        a = math.pi + i / 12 * math.pi
        x, y = fx(150 + 130 * math.cos(a), 178 + 130 * math.sin(a))
        stud(b, x, y, 0.07, 0.016 if i == 6 else 0.011, g)
    b.flush()
    objs.append(P.box("sill", (0.29 * 2 + 0.1, 0.06, 0.3), (0, yb - 0.03, 0.06), P.marble_mat("#F3EEE4", "#DCD0BB"), bevel=0.01))
    if cast_only:
        for o in bpy.data.objects:
            if o.type in ("MESH", "CURVE") and o.name.split(".")[0] in ("ring", "jamb", "thread", "sill") or o.name.startswith("Batch"):
                pass
        for o in objs:
            o.visible_camera = False
    return objs


def fil_facade():
    fil_surround()


def fil_leaf(side):
    paint = P.mat("filpaint", "#F4EEE2", 0.38, coat=0.3, bump=0.015, bump_scale=300)
    g = fil_gold()

    def F(x, y):
        X, Y = fx(x, y)
        return (X * (1 if side < 0 else -1), Y)
    cx, cy = fx(150, 178)
    _, yb = fx(0, 548)
    lw = 116 * P.PX
    slab = P.box("slab", (lw - 0.003, cy - yb + lw + 0.05, 0.07), (side * lw / 2, (cy + lw + yb) / 2, -0.035), paint, bevel=0.004)
    leaf = intersect_with([slab], arch_cutter(-lw + 0.003, lw - 0.003, yb + 0.002, cy, z=0, depth=1))
    # raised panels: the upper one rises to a curve, the lower one is a rectangle; gold beads round them
    up = [(58, 300), (58, 246)] + [((1 - t) ** 2 * 58 + 2 * (1 - t) * t * 58 + t * t * 120, (1 - t) ** 2 * 246 + 2 * (1 - t) * t * 168 + t * t * 150) for t in [i / 16 for i in range(1, 17)]] + [(126, 150), (126, 300)]
    P.curve_obj("upbead", [(*F(x, y), 0.012) for x, y in up], g, 0.0045, cyclic=True, res=6, poly=True)
    P.curve_obj("upmould", [(*F(x, y), 0.008) for x, y in up], paint, 0.011, cyclic=True, res=6, poly=True)
    lo = [(58, 330), (126, 330), (126, 490), (58, 490)]
    P.curve_obj("lobead", [(*F(x, y), 0.012) for x, y in lo], g, 0.0045, cyclic=True, res=6, poly=True)
    P.curve_obj("lomould", [(*F(x, y), 0.008) for x, y in lo], paint, 0.011, cyclic=True, res=6, poly=True)
    b = Batch()
    for i, (x, y) in enumerate(fil_nails()):
        X, Y = F(x, y)
        stud(b, X, Y, 0.004, 0.0105 if i % 5 == 0 else 0.0082, g)
    b.flush()
    # ring knocker
    kx, ky = F(122, 318)
    P.cyl("boss", 0.016, 0.012, (kx, ky, 0.008), g, verts=24)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.07, minor_radius=0.009, location=(kx, ky - 0.075, 0.018), rotation=(0.2, 0, 0), major_segments=48, minor_segments=10)
    bpy.context.object.data.materials.append(g)
    bpy.ops.object.shade_smooth()
    # meeting stile bead
    xm = 0.003 * -side
    P.curve_obj("astragal", [(xm, yb + 0.02, 0.012), (xm, cy + lw - 0.02, 0.012)], g, 0.005)
    fil_surround(cast_only=True)
    return leaf


# ------------------------------------------------------------------ rendering
THEMES = {"sbs": (sbs_facade, sbs_leaf, True), "dje": (dje_facade, dje_leaf, True),
          "sah": (sah_facade, sah_leaf, True), "dar": (dar_facade, dar_leaf, True),
          "sbs2": (s2_facade, s2_leaf, True), "ivo": (iv_facade, iv_leaf, True),
          "gala": (lambda: None, gala_slab, True), "fil": (fil_facade, fil_leaf, True)}


def realism():
    """Dec 13 2026, Mohamed: "the doors are still not looking real". A pass over every material: grime and soot
    gather in the crevices (ambient occlusion), large soft stains and uneven wear across each surface, and a
    roughness that varies like real paint, stone and metal; daylight from a physical sky instead of a flat grey
    world. Experimental, off by default (REAL=1): the first try read washed out and no more real."""
    for m in bpy.data.materials:
        if not m.use_nodes or "Principled BSDF" not in m.node_tree.nodes:
            continue
        nt = m.node_tree
        b = nt.nodes["Principled BSDF"]
        metal = b.inputs["Metallic"].default_value > 0.5 and not b.inputs["Metallic"].is_linked
        base_in = b.inputs["Base Color"]
        src = base_in.links[0].from_socket if base_in.is_linked else None
        col = nt.nodes.new("ShaderNodeRGB")
        col.outputs[0].default_value = base_in.default_value
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.inputs["Distance"].default_value = 0.06
        ao.samples = 8
        occ = nt.nodes.new("ShaderNodeMapRange")
        occ.inputs["From Min"].default_value = 0.0
        occ.inputs["From Max"].default_value = 1.0
        occ.inputs["To Min"].default_value = 0.55 if not metal else 0.7
        occ.inputs["To Max"].default_value = 1.0
        nt.links.new(ao.outputs["AO"], occ.inputs["Value"])
        tc = nt.nodes.new("ShaderNodeTexCoord")
        stain = nt.nodes.new("ShaderNodeTexNoise")
        stain.inputs["Scale"].default_value = 1.6
        stain.inputs["Detail"].default_value = 10
        stain.inputs["Roughness"].default_value = 0.65
        nt.links.new(tc.outputs["Object"], stain.inputs["Vector"])
        sr = nt.nodes.new("ShaderNodeMapRange")
        sr.inputs["From Min"].default_value = 0.3
        sr.inputs["From Max"].default_value = 0.75
        sr.inputs["To Min"].default_value = 0.88
        sr.inputs["To Max"].default_value = 1.03
        nt.links.new(stain.outputs["Fac"], sr.inputs["Value"])
        k = nt.nodes.new("ShaderNodeMath")
        k.operation = "MULTIPLY"
        nt.links.new(occ.outputs["Result"], k.inputs[0])
        nt.links.new(sr.outputs["Result"], k.inputs[1])
        # grime is warm brown, not grey: mix toward it where k is low
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        nt.links.new(src if src else col.outputs[0], mix.inputs["A"])
        tint = nt.nodes.new("ShaderNodeMix")
        tint.data_type = "RGBA"
        tint.inputs["A"].default_value = P.srgb("#6E5A44")
        tint.inputs["B"].default_value = (1, 1, 1, 1)
        nt.links.new(k.outputs["Value"], tint.inputs["Factor"])
        nt.links.new(tint.outputs["Result"], mix.inputs["B"])
        nt.links.new(mix.outputs["Result"], base_in)
        # roughness wanders across the surface
        if not b.inputs["Roughness"].is_linked:
            r0 = b.inputs["Roughness"].default_value
            rn = nt.nodes.new("ShaderNodeTexNoise")
            rn.inputs["Scale"].default_value = 7
            rn.inputs["Detail"].default_value = 8
            nt.links.new(tc.outputs["Object"], rn.inputs["Vector"])
            rr = nt.nodes.new("ShaderNodeMapRange")
            rr.inputs["To Min"].default_value = max(0.05, r0 - 0.12)
            rr.inputs["To Max"].default_value = min(1.0, r0 + 0.14)
            nt.links.new(rn.outputs["Fac"], rr.inputs["Value"])
            nt.links.new(rr.outputs["Result"], b.inputs["Roughness"])


def sky_world(sc):
    w = sc.world.node_tree
    sky = w.nodes.new("ShaderNodeTexSky")
    sky.sky_type = "MULTIPLE_SCATTERING"
    sky.sun_disc = False
    sky.sun_elevation = math.radians(35)
    sky.sun_rotation = math.radians(130)
    w.links.new(sky.outputs["Color"], w.nodes["Background"].inputs[0])
    w.nodes["Background"].inputs[1].default_value = float(os.environ.get("SKY", "0.18"))


def persp_camera(cam):
    """A real lens a few metres back instead of an orthographic projection: the depth of the arch and the
    mouldings reads as in a photograph, while the plane of the door keeps its place in the phone frame."""
    d = 9.0
    ortho = cam.data.ortho_scale
    cam.data.type = "PERSP"
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = 36
    cam.data.lens = 36 * d / ortho  # the vertical field covers what the orthographic frame covered at z = 0
    cam.location = (0, 0, d)


def render_part(name, build, warm):
    fil = theme == "fil"
    sc = P.reset(600 if fil else 390 * 2, 1120 if fil else 844 * 2, int(os.environ.get("SAMPLES", "96")), True)
    # Standard keeps the painted blues and ochres saturated (AgX greys them); light is set so the wall sits just under white
    sc.view_settings.view_transform = os.environ.get("VIEW", "Standard")
    sc.view_settings.look = "None"
    sc.view_settings.exposure = float(os.environ.get("EXPOSURE", "0"))
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = P.srgb("#EAF0F6")
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.2
    build()
    cam = P.ortho_camera()
    if fil:
        cam.data.ortho_scale = 560 * P.PX
    gala_lights() if theme == "gala" else lights(warm)
    if os.environ.get("REAL", "0") == "1":
        realism()
        sky_world(sc)
        persp_camera(cam)
    P.render(sc, name)


if __name__ == "__main__":
    facade, leaf, warm = THEMES[theme]
    os.makedirs(out, exist_ok=True)
    only = os.environ.get("PART", "facade,door-l,door-r").split(",")
    if "facade" in only:
        render_part("facade.png", facade, warm)
    if "door-l" in only:
        render_part("door-l.png", lambda: leaf(-1), warm)
    if "door-r" in only:
        render_part("door-r.png", lambda: leaf(1), warm)
    if "front" in only and theme == "sbs2":
        render_part("front.png", s2_front, warm)
