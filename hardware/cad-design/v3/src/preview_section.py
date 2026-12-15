"""Side sections of the v3 rear column, drawn to docs/cad/images/section_v3_direct_drive.png.
Left: through the servo (x = 30). Right: through the lid arm and horn (x = arm centre), lid at 0, 45 and 88 degrees."""
import sys
import tempfile
from pathlib import Path
import numpy as np
import trimesh
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from build123d import Axis, export_stl
from params import Params
from build_parts import layout, make_body, make_lid, make_cover, servo_solid, horn_solid

p = Params.tidy()
L = layout(p)
AX = Axis((0, L.hinge_y, L.hinge_z), (1, 0, 0))
tmp = Path(tempfile.mkdtemp())


def mesh(shape, name):
    f = tmp / f"{name}.stl"
    export_stl(shape, str(f), tolerance=0.02, angular_tolerance=0.2)
    return trimesh.load(f)


def polys(m, x):
    sec = m.section(plane_origin=[x, 0, 0], plane_normal=[1, 0, 0])
    if sec is None:
        return []
    out = []
    for e in sec.discrete:   # (n,3) loops in 3D
        out.append(e[:, 1:3])
    return out


body, lid, cover, servo = make_body(p, L), make_lid(p, L), make_cover(p, L), servo_solid(p, L)
mb, mc, ms = mesh(body, "body"), mesh(cover, "cover"), mesh(servo, "servo")
angles = (0, 45, 88)
ml = {a: mesh(lid.rotate(AX, -a) if a else lid, f"lid{a}") for a in angles}
mh = {a: mesh(horn_solid(p, L, a), f"horn{a}") for a in angles}

fig, axs = plt.subplots(1, 2, figsize=(13, 7.2))
for ax, x, title in ((axs[0], 30.0, "Through the servo (x = 30 mm), lid closed"),
                     (axs[1], round((L.arm1_x0 + L.horn_x1) / 2, 1), "Through the lid arm and horn (x = %.1f mm), lid at 0, 45 and 88 deg" % ((L.arm1_x0 + L.horn_x1) / 2))):
    def draw(loops, fc, ec="k", alpha=1.0, lw=0.8, z=1):
        for lp in loops:
            ax.fill(lp[:, 0], lp[:, 1], facecolor=fc, edgecolor=ec, alpha=alpha, lw=lw, zorder=z)
    draw(polys(mb, x), "#b9c3cc", z=1)
    draw(polys(mc, x), "#e05050", z=3)
    if x == 30.0:
        draw(polys(ms, x), "#2a4a9a", z=2)
        draw(polys(ml[0], x), "#f0a050", z=4)
    else:
        cols = {0: "#f0a050", 45: "#f5c890", 88: "#f9e3c8"}
        for a in (88, 45, 0):
            draw(polys(ml[a], x), cols[a], alpha=0.85, z=4)
            draw(polys(mh[a], x), "#ffffff", alpha=0.9, z=5, lw=0.5)
    ax.plot([L.hinge_y], [L.hinge_z], "o", color="#00a0c0", ms=9, zorder=6)
    ax.annotate("hinge axis = servo shaft", (L.hinge_y, L.hinge_z), (L.hinge_y - 28, L.hinge_z - 22),
                arrowprops=dict(arrowstyle="->"), fontsize=9, zorder=7)
    ax.axhline(L.rim_z, color="k", lw=0.5, ls=":")
    ax.text(L.hinge_y - 38, L.rim_z + 1.0, "bin rim", fontsize=8)
    ax.set_xlim(L.hinge_y - 40, L.y_back + 20)
    ax.set_ylim(L.servo_zbot - 28, L.rim_z + 45)
    ax.set_aspect("equal")
    ax.set_title(title, fontsize=10)
    ax.set_xlabel("y, front to back (mm)")
    ax.set_ylabel("z (mm)")
fig.suptitle("v3 direct drive: rear column sections (grey body, blue servo, red cover, orange lid and arm, white horn)", fontsize=11)
fig.tight_layout()
out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent.parent.parent / "docs/cad/images/section_v3_direct_drive.png"
out.parent.mkdir(parents=True, exist_ok=True)
fig.savefig(out, dpi=110)
print("wrote", out)
