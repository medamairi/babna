"""Dar (SG17) opening film. Dec 9 2026, Mohamed: "remove the dar after the door opening, remove the tape, give the
door an arc at the top": the doorway now has a round arched top (an ivory spandrel with a gilt bead hides the
leaves' square corners). Evening Dec 9: Mohamed wanted the patio kept and a NEW fountain at the end, so the leaves
open onto the patio again and a modelled marble fountain on a zellige basin stands in front of the photographed one.
Then Mohamed: the fountain only on the page background. So public/signature/dar/hall.webp (page background) comes from
this script's last frame, while opening.mp4 and cover.webp are the soft-light film from commit ebce4cd's version.
(History below: Palais v2.)

Palais v2: the opening as a short film. The carved door opens and the camera moves through the doorway
into a real palace (the marble patio of Dar Ben Abdallah in the medina of Tunis, a CC BY-SA photograph), which ends filling the screen.

Run: python3 palais_film.py <out_dir> <scale> <first> <last> [cover]
  Renders frames first..last (30 fps) as PNG; "cover" renders frame 0 alone at full quality.
The camera starts so that the plane z = 0 fills the 390 x 844 phone frame exactly, as the CSS overlays
(bow, plaque text) expect; the photo plane is far enough that it fills the frame at the last frame.
"""
import math, os, sys
os.environ["ONLY"] = ""
out, scale = sys.argv[1], float(sys.argv[2])
first, last = int(sys.argv[3]), int(sys.argv[4])
cover = len(sys.argv) > 5 and sys.argv[5] == "cover"
sys.argv = [sys.argv[0], out, str(scale)]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
import palais as P  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO = os.path.join(HERE, "../palais/hall-photo-nofountain.jpg")  # the photographed fountain painted out
FPS = 30
D0 = 6.0                      # camera distance at the start
TAN = (P.H / 2) / D0          # half the vertical field of view, as a tangent
PHOTO_Z, PHOTO_H = -0.9, 3.6  # the photo plane just behind the doorway, beyond the opened leaves
Y_END = (P.DOOR_Y0 + P.DOOR_Y1) / 2  # end centred on the doorway
Z_END = PHOTO_Z + PHOTO_H / 2 / TAN * 0.93  # the photo just overfills the frame
FOUNT_Y = float(os.environ.get("FOUNT_Y", -1.3)) + Y_END  # the photo floor, at the fountain
FOUNT_Z = float(os.environ.get("FOUNT_Z", -0.5))
FOUNT_S = float(os.environ.get("FOUNT_S", 0.85))
# Dec 12 2026, Mohamed: the camera starts walking in on the very frame the door starts to open (was frame 26)
HOLD, OPEN_A, OPEN_B, MOVE_A, MOVE_B = 12, 12, 66, 12, 120


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def walk(t, m0=0.6):
    """Camera path: already moving at the start (slope m0), easing out at the end (cubic Hermite)."""
    t = min(1.0, max(0.0, t))
    return (t ** 3 - 2 * t ** 2 + t) * m0 + (-2 * t ** 3 + 3 * t ** 2)


def ease_io(t):
    t = min(1.0, max(0.0, t))
    return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def gold_v2():
    """Pale champagne gilding (colder than v2's gold): low roughness with gentle variation, so the carving catches light."""
    m = P.mat("gold2", "#DDD0B2", 0.2, metallic=1.0, aniso=0.2)
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 90
    r = nt.nodes.new("ShaderNodeMapRange")
    r.inputs["To Min"].default_value = 0.14
    r.inputs["To Max"].default_value = 0.3
    nt.links.new(n.outputs["Fac"], r.inputs["Value"])
    nt.links.new(r.outputs["Result"], b.inputs["Roughness"])
    return m


def arch_spandrel():
    """Round arch over the doorway: an ivory plate filling the top corners, in front of the leaves (which open
    inward, away from it), with a gilt bead along the arch."""
    import bmesh
    R = P.DOOR_W / 2
    cy = P.DOOR_Y1 - R
    outline = [(-R, P.DOOR_Y1 + 0.02), (R, P.DOOR_Y1 + 0.02), (R, cy)]
    outline += [(R * math.cos(a), cy + R * math.sin(a)) for a in [i * math.pi / 48 for i in range(1, 48)]]
    outline += [(-R, cy)]
    bm = bmesh.new()
    front = [bm.verts.new((x, y, 0.075)) for x, y in outline]
    back = [bm.verts.new((x, y, 0.015)) for x, y in outline]
    bm.faces.new(front)
    bm.faces.new(list(reversed(back)))
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((back[i], back[j], front[j], front[i]))
    me = bpy.data.meshes.new("spandrel")
    bm.to_mesh(me)
    bm.free()
    o = P.link(bpy.data.objects.new("spandrel", me))
    o.data.materials.append(P.mat("spandrelPaint", P.IVORY, 0.45))
    g = P.gold()
    bead = [(R * math.cos(a), cy + R * math.sin(a), 0.078) for a in [i * math.pi / 64 for i in range(65)]]
    P.curve_obj("archBead", [(R, P.DOOR_Y0 + 0.02, 0.078)] + bead + [(-R, P.DOOR_Y0 + 0.02, 0.078)], g, 0.012)
    # a small gilt keystone rosette at the crown
    P.rosette(0, P.DOOR_Y1 - 0.06, 0.08, 0.06, g)


def lathe(name, profile, loc, m, segs=64, rot=0.0):
    """A turned solid: profile is [(radius, height)] from the bottom up, spun around the vertical axis."""
    import bmesh
    bm = bmesh.new()
    rings = []
    for r, h in profile:
        ring = []
        for i in range(segs):
            a = rot + 2 * math.pi * i / segs
            ring.append(bm.verts.new((r * math.cos(a), h, r * math.sin(a))))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = P.link(bpy.data.objects.new(name, me))
    o.location = loc
    o.data.materials.append(m)
    for p in me.polygons:
        p.use_smooth = segs > 8
    return o


def zellige_mat():
    """Small glazed tiles in the Dar's cool blue-green and white, for the basin's octagonal wall."""
    m = bpy.data.materials.new("zellige")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.12
    b.inputs["Coat Weight"].default_value = 0.6
    tc = nt.nodes.new("ShaderNodeTexCoord")
    br = nt.nodes.new("ShaderNodeTexBrick")
    br.inputs["Scale"].default_value = 26
    br.inputs["Mortar Size"].default_value = 0.012
    br.offset = 0.0
    br.inputs["Brick Width"].default_value = 0.5
    br.inputs["Row Height"].default_value = 0.5
    br.inputs["Color1"].default_value = P.srgb("#2F6F73")
    br.inputs["Color2"].default_value = P.srgb("#EDEFEA")
    br.inputs["Mortar"].default_value = P.srgb("#F4F3EE")
    nt.links.new(tc.outputs["Object"], br.inputs["Vector"])
    nt.links.new(br.outputs["Color"], b.inputs["Base Color"])
    return m


def water_mat():
    m = bpy.data.materials.new("water")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = P.srgb("#DCEBEE")
    b.inputs["Roughness"].default_value = 0.03
    b.inputs["Transmission Weight"].default_value = 0.85
    b.inputs["IOR"].default_value = 1.33
    return m


def stream_mat():
    """Falling water: mostly see-through, with a soft white sheen, so the streams read as water, not glass rods."""
    m = bpy.data.materials.new("stream")
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes["Material Output"]
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED":
            nt.nodes.remove(n)
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.2
    gl.inputs["Color"].default_value = P.srgb("#F3F8F8")
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = 0.35
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def fountain(base_y, z, s):
    """Dec 9, Mohamed: a NEW fountain at the end, not the one in the photo. A carved white-marble fountain on an
    octagonal zellige basin, two scalloped bowls and a pine-cone finial, with water falling from each bowl; it
    stands in front of the patio photo and hides the photographed fountain."""
    marble = P.marble_mat("#D6D8D3", "#A9AFAB", 0.2)
    water = water_mat()
    stream = stream_mat()
    g = P.gold()
    # octagonal basin: zellige wall, marble rim, water inside
    lathe("basinWall", [(0.82 * s, 0), (0.82 * s, 0.2 * s)], (0, base_y, z), zellige_mat(), segs=8, rot=math.pi / 8)
    lathe("basinRim", [(0.86 * s, 0.2 * s), (0.88 * s, 0.235 * s), (0.76 * s, 0.25 * s), (0.74 * s, 0.2 * s)],
          (0, base_y, z), marble, segs=8, rot=math.pi / 8)
    lathe("basinWater", [(0.74 * s, 0.0), (0.74 * s, 0.205 * s)], (0, base_y, z), water, segs=8, rot=math.pi / 8)
    # column: a square plinth, then a turned shaft with rings
    lathe("plinth", [(0.2 * s, 0.1 * s), (0.2 * s, 0.38 * s), (0.17 * s, 0.42 * s)], (0, base_y, z), marble,
          segs=4, rot=math.pi / 4)
    prof = [(0.12 * s, 0.42 * s), (0.16 * s, 0.46 * s), (0.1 * s, 0.52 * s), (0.08 * s, 0.75 * s), (0.11 * s, 0.8 * s),
            (0.08 * s, 0.86 * s), (0.08 * s, 1.0 * s), (0.14 * s, 1.06 * s)]
    lathe("shaft", prof, (0, base_y, z), marble)

    def bowl(name, y0, r, depth):
        lobes = 16
        pr = []
        for k in range(9):
            t = k / 8
            pr.append((0.12 * s + (r - 0.12 * s) * math.sin(t * math.pi / 2), y0 + depth * (1 - math.cos(t * math.pi / 2))))
        pr += [(r * 1.02, y0 + depth + 0.012 * s), (r * 0.94, y0 + depth + 0.02 * s), (r * 0.92, y0 + depth * 0.7)]
        o = lathe(name, pr, (0, base_y, z), marble, segs=lobes * 6)
        # scalloped rim: push the outer ring in and out in 16 lobes
        for v in o.data.vertices:
            rr = math.hypot(v.co.x, v.co.z)
            if rr > r * 0.85:
                a = math.atan2(v.co.z, v.co.x)
                f = 1 + 0.035 * math.cos(lobes * a)
                v.co.x *= f
                v.co.z *= f
        lathe(name + "W", [(r * 0.9, y0 + depth * 0.68), (r * 0.9, y0 + depth * 0.95)], (0, base_y, z), water)
        # water falling from the lobes' points into the basin below
        return r

    r1 = bowl("bowl1", 1.04 * s, 0.68 * s, 0.17 * s)
    prof2 = [(0.06 * s, 1.24 * s), (0.09 * s, 1.28 * s), (0.055 * s, 1.34 * s), (0.05 * s, 1.52 * s), (0.08 * s, 1.56 * s)]
    lathe("shaft2", prof2, (0, base_y, z), marble)
    r2 = bowl("bowl2", 1.56 * s, 0.38 * s, 0.11 * s)
    fin = [(0.04 * s, 1.68 * s), (0.07 * s, 1.72 * s), (0.04 * s, 1.76 * s), (0.065 * s, 1.84 * s), (0.07 * s, 1.9 * s),
           (0.05 * s, 1.97 * s), (0.02 * s, 2.02 * s), (0.001 * s, 2.05 * s)]
    lathe("finial", fin, (0, base_y, z), marble)
    P.rosette(0, base_y + 1.86 * s, z + 0.072 * s, 0.03 * s, g)
    # streams: thin falling sheets of water from each bowl's rim
    for (rr, y_from, y_to) in ((r1, 1.22 * s, 0.22 * s), (r2, 1.68 * s, 1.2 * s)):
        for k in range(6):
            a = 2 * math.pi * k / 6 + math.pi / 12
            pts = []
            for i in range(9):
                t = i / 8
                rad = rr * 1.03 + 0.05 * s * math.sin(t * math.pi / 2)
                pts.append((rad * math.cos(a), base_y + y_from - (y_from - y_to) * t ** 1.6, z + rad * math.sin(a)))
            P.curve_obj(f"stream{rr:.2f}{k}", pts, stream, 0.007 * s)


def build():
    sc = P.reset(390 * 2, 844 * 2, 64, False)
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.fps = FPS
    sc.cycles.max_bounces = 8
    sc.render.use_motion_blur = not cover
    sc.render.motion_blur_shutter = 0.4
    # the photo lights the gilding a little, as a palace would
    w = sc.world.node_tree
    env = w.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(PHOTO)
    w.links.new(env.outputs["Color"], w.nodes["Background"].inputs[0])
    w.nodes["Background"].inputs[1].default_value = 0.18
    P.gold = gold_v2
    # wall, casing, garland, floor
    P.build_frame()
    arch_spandrel()
    # the two leaves on hinges
    leaves = []
    for side in (-1, 1):
        before = set(bpy.data.objects)
        P.build_leaf(side)
        new = [o for o in bpy.data.objects if o not in before]
        hinge = bpy.data.objects.new(f"hinge{side}", None)
        P.link(hinge)
        hinge.location = (side * P.DOOR_W / 2, 0, 0)
        bpy.context.view_layer.update()
        for o in new:
            o.parent = hinge
            o.matrix_parent_inverse = hinge.matrix_world.inverted()
        leaves.append((side, hinge))
    # the patio, a photograph on a far plane that fills the frame at the end
    hp = PHOTO_H
    img = bpy.data.images.load(PHOTO)
    wp = hp * img.size[0] / img.size[1]
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, Y_END, PHOTO_Z))
    pl = bpy.context.object
    pl.scale = (wp, hp, 1)
    m = bpy.data.materials.new("palace")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED":
            nt.nodes.remove(n)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.interpolation = "Cubic"
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], nt.nodes["Material Output"].inputs["Surface"])
    pl.data.materials.append(m)
    # the new fountain, standing on the patio floor in front of the photographed one (hides it)
    fountain(FOUNT_Y, FOUNT_Z, FOUNT_S)
    # cool daylight from the patio onto the threshold and the leaves' inner faces
    P.area("hallglow", (0, P.DOOR_Y0 + 1.6, -0.6), 1.2, 45, "#E8F0FF", target=(0, P.DOOR_Y0, 0.5))
    P.area("key", (-3.2, 3.4, 2.2), 1.6, 300, "#F4F7FF")
    P.area("fill", (2.6, 0.5, 4.0), 4.0, 50, "#EEF3FF")
    P.area("rim", (0.5, 4.0, 1.0), 2.0, 60, "#F2F5FF")
    # camera
    cd = bpy.data.cameras.new("cam")
    cd.sensor_fit = "VERTICAL"
    cd.sensor_height = 24
    cd.lens = 12 / TAN
    cd.clip_start = 0.05
    cd.clip_end = 100
    cam = P.link(bpy.data.objects.new("cam", cd))
    sc.camera = cam
    return sc, leaves, cam


def pose(f, leaves, cam):
    o = ease_io((f - OPEN_A) / (OPEN_B - OPEN_A))
    for side, hinge in leaves:
        hinge.rotation_euler = (0, -side * math.radians(104) * o, 0)
    t = walk((f - MOVE_A) / (MOVE_B - MOVE_A))
    cam.location = (0, Y_END * t, D0 + (Z_END - D0) * t)


sc, leaves, cam = build()
# keyframe every frame so Cycles motion blur sees the movement
for f in range(0, MOVE_B + 1):
    pose(f, leaves, cam)
    cam.keyframe_insert("location", frame=f)
    for _, h in leaves:
        h.keyframe_insert("rotation_euler", frame=f)
if cover:
    sc.cycles.samples = int(os.environ.get("SAMPLES", 128))
    sc.frame_set(0)
    sc.render.filepath = os.path.join(out, "cover.png")
    bpy.ops.render.render(write_still=True)
else:
    for f in range(first, last + 1):
        sc.frame_set(f)
        sc.render.filepath = os.path.join(out, f"f{f:04d}.png")
        bpy.ops.render.render(write_still=True)
