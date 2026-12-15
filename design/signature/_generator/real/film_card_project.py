# Fil d'or: the card's text box and the envelope's mouth, projected from the Blender camera frame by frame (no pixel
# tracking). Prints SignatureStyle.filmCard.track rows [frame, left, top, width, height, lx, ly, vx, vy, rx, ry] in %
# of the frame; l, v, r = the V of the envelope's front flaps: the overlay is clipped below it while the card comes out.
# Run: cd design/signature/_generator && FRAMES=0 SAMPLES=1 /tmp/bpyenv/bin/python real/film_card_project.py /tmp/trk 0.1 0 0
import os, runpy, sys
import bpy  # noqa: F401 (loads mathutils)
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

sys.argv = [sys.argv[0]] + sys.argv[1:]
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, here)
g = runpy.run_path(os.path.join(here, "envelope_film.py"), run_name="film")
sc, card, cam, pose = g["sc"], g["card"], g["cam"], g["pose"]
IX, IY = 0.08, 0.10    # text box inset from the card's edge, fractions of its width / height
cw, ch = g["CW"], g["CH"]
z = g["ET"] + g["CT"]
rows = []
for f in range(g["CARD_A"], g["LAST"] + 1, 2):
    sc.frame_set(f)
    pose(f, g["hinge"], card, g["cord"], cam)
    sc.view_layers[0].update()
    pts = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            p = card.matrix_world @ Vector((sx * cw * (0.5 - IX), sy * ch * (0.5 - IY), z))
            pts.append(world_to_camera_view(sc, cam, p))
    xs = [p.x for p in pts]; ys = [1 - p.y for p in pts]
    # the front flaps' top edges: a V from the envelope's top corners down to where the side flaps meet
    hx, hy, zp = g["EW"] / 2, g["EH"] / 2, g["Z_POCKET"]
    vee = []
    for q in ((-hx, hy), (0.0, -0.06), (hx, hy)):
        c = world_to_camera_view(sc, cam, Vector((q[0], q[1], zp)))
        vee += [round(c.x * 100, 2), round((1 - c.y) * 100, 2)]
    rows.append([f, round(min(xs) * 100, 2), round(min(ys) * 100, 2), round((max(xs) - min(xs)) * 100, 2),
                 round((max(ys) - min(ys)) * 100, 2), *vee])
print("TRACK", rows)
