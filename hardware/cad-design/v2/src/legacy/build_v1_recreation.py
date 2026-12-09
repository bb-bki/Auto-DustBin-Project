"""LEGACY STEP 1: parametric recreation of the v1 STL files (kept as proof that the
parametric approach reproduces v1; the final design is in ../build_parts.py).

Run:  python build_v1_recreation.py --v1   -> ./_out/v1_exact (compare with validate_v1_recreation.py)
      python build_v1_recreation.py        -> ./_out/tidy
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build123d import (Box, Cylinder, Ellipse, Pos, Rotation, Align, Axis,
                       extrude, fillet, export_stl)
from params import Params

C = (Align.CENTER, Align.CENTER, Align.MIN)


def make_body(p: Params):
    outer = Box(p.bin_w, p.bin_d, p.bin_h, align=C)
    if p.corner_r > 0:
        outer = fillet(outer.edges().filter_by(Axis.Z), p.corner_r)
    cavity = Pos(0, 0, p.floor_t) * Box(p.inner_w, p.inner_d, p.bin_h, align=C)
    body = outer - cavity

    # +X wall: side window
    xw = p.bin_w / 2 - p.wall_x / 2
    window = Pos(xw, p.win_y, p.win_z0 + p.win_h / 2) * Box(p.wall_x + 2, p.win_w, p.win_h)
    body = body - window

    # +X wall: two LED holes
    for s in (-0.5, 0.5):
        led = (Pos(xw, p.led_y + s * p.led_pitch, p.led_z)
               * Rotation(0, 90, 0) * Cylinder(p.led_d / 2, p.wall_x + 2))
        body = body - led

    # +Y wall: elliptical cable port
    yw = p.bin_d / 2 - p.wall_y / 2
    port = (Pos(p.port_x, yw, p.port_z) * Rotation(90, 0, 0)
            * extrude(Ellipse(p.port_w / 2, p.port_h / 2), amount=(p.wall_y + 2) / 2, both=True))
    return body - port


def make_lid(p: Params):
    """Plate on the bed (z 0..lid_t); locating lip points up in print orientation
    and sits inside the bin cavity when the lid is flipped onto the bin."""
    lid = Box(p.lid_w, p.lid_d, p.lid_t, align=C)
    if p.lid_lip_h > 0:
        c = p.lid_lip_clearance
        lip = Pos(0, 0, p.lid_t) * Box(p.inner_w - 2 * c, p.inner_d - 2 * c, p.lid_lip_h, align=C)
        lid = lid + lip
    return lid


def make_box(p: Params):
    """Legacy v1 electronics box (open top)."""
    ox = p.box_in_x + 2 * p.box_wall_x
    oy = p.box_in_y + 2 * p.box_wall_y
    outer = Box(ox, oy, p.box_h, align=C)
    inner = Pos(0, 0, p.box_floor) * Box(p.box_in_x, p.box_in_y, p.box_h, align=C)
    return outer - inner


def main():
    v1 = "--v1" in sys.argv
    p = Params.v1() if v1 else Params.tidy()
    out = Path(__file__).resolve().parent / "_out" / ("v1_exact" if v1 else "tidy")
    out.mkdir(parents=True, exist_ok=True)
    for name, part in (("dustbin_body", make_body(p)),
                       ("dustbin_lid", make_lid(p)),
                       ("electronics_box_legacy", make_box(p))):
        export_stl(part, str(out / f"{name}.stl"), tolerance=0.01, angular_tolerance=0.1)
        bb = part.bounding_box()
        print(f"{name}: {bb.size.X:.1f} x {bb.size.Y:.1f} x {bb.size.Z:.1f} mm, vol {part.volume:.0f} mm3")


if __name__ == "__main__":
    main()
