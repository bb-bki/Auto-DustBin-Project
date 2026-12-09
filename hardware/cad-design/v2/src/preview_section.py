"""Side section (x = 0 and x = servo centre) of the assembly -> docs/cad/images/section_closed.png"""
import math, tempfile
from pathlib import Path
import numpy as np, trimesh
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from build123d import Pos, export_stl
from params import Params
from build_parts import *

p = Params.tidy(); L = layout(p); s = p.servo
parts = {
    "body": (make_body(p, L), "#4c78a8"), "lid": (make_lid(p, L), "#f58518"),
    "plinth": (make_plinth(p, L), "#54a24b"), "tray": (make_tray(p, L), "#b279a2"),
    "rod": (Pos(0, L.rod_y, L.z_pin0) * make_rod(p, L), "#e45756"),
}
tmp = Path(tempfile.mkdtemp())
meshes = {}
for n, (part, col) in parts.items():
    f = tmp / f"{n}.stl"; export_stl(part, str(f), tolerance=0.02, angular_tolerance=0.2)
    meshes[n] = (trimesh.load(f), col)

fig, axes = plt.subplots(1, 2, figsize=(16, 11))
for ax, xv, title in ((axes[0], 0.0, "Section x = 0 (rod, hinge, sensor pod)"), (axes[1], L.servo_xc, "Section through servo")):
    for n, (m, col) in meshes.items():
        sec = m.section(plane_origin=[xv, 0, 0], plane_normal=[1, 0, 0])
        if sec is None: continue
        for d in sec.discrete:
            d = np.array(d); ax.plot(d[:, 1], d[:, 2], color=col, lw=1.4)
    ax.set_aspect("equal"); ax.set_title(title); ax.grid(alpha=.2)
    ax.set_xlabel("y (front -> back), mm"); ax.set_ylabel("z, mm")
fig.suptitle("Auto-DustBin v2 (blue body, orange lid, green plinth, purple tray, red rod)")
img = Path(__file__).resolve().parents[4] / "docs" / "cad" / "images"
img.mkdir(parents=True, exist_ok=True)
fig.savefig(img / "section_closed.png", dpi=80, bbox_inches="tight")
print("saved")
