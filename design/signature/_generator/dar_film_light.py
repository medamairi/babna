"""The Dar opening film as it is live: the arched door opens onto soft light (from commit ebce4cd). Rendered to
public/signature/dar-film, then opening.mp4 and cover.webp are copied to dar/ (hall.webp there comes from dar_film.py).
"""
"""Dar (SG17) opening film. Dec 9 2026, Mohamed: "remove the dar after the door opening, remove the tape, give the
door an arc at the top": the doorway now has a round arched top (an ivory spandrel with a gilt bead hides the
leaves' square corners) and the leaves open onto soft light, no patio; the page fades in from that light.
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
PHOTO = os.path.join(HERE, "../palais/hall-photo.jpg")
FPS = 30
D0 = 6.0                      # camera distance at the start
TAN = (P.H / 2) / D0          # half the vertical field of view, as a tangent
PHOTO_Z, PHOTO_H = -0.9, 3.6  # the photo plane just behind the doorway, beyond the opened leaves
Y_END = (P.DOOR_Y0 + P.DOOR_Y1) / 2  # end centred on the doorway
Z_END = PHOTO_Z + PHOTO_H / 2 / TAN * 0.93  # the photo just overfills the frame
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
    w.nodes["Background"].inputs[0].default_value = P.srgb("#EEF1F0")
    w.nodes["Background"].inputs[1].default_value = 0.25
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
    # beyond the doorway: soft light the colour of the page, which fills the frame at the end
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, Y_END, PHOTO_Z))
    pl = bpy.context.object
    pl.scale = (PHOTO_H * 1.2, PHOTO_H * 1.2, 1)
    m = bpy.data.materials.new("light")
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type == "BSDF_PRINCIPLED":
            nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = P.srgb("#F6F7F5")
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(em.outputs["Emission"], nt.nodes["Material Output"].inputs["Surface"])
    pl.data.materials.append(m)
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
