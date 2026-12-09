"""Interference checks for the v3 direct-drive assembly. Exits non-zero if any check fails.
Envelopes (board, leads, servo, horn) are simple solids built from params.py.
Passing these checks says the geometry clears. It does not say the printed parts will not bind:
print the coupon (coupon_body.stl, coupon_lid.stl) and test the servo before printing the rest."""
import math
import sys
from build123d import Pos, Axis
from params import Params
from build_parts import (layout, blk, make_body, make_lid, make_pin, make_plinth, make_tray,
                         make_cover, make_sensor_plate, make_logo_plate, logo_origin, logo_cuts,
                         servo_solid, horn_solid)

p = Params.tidy()
L = layout(p)
b = p.board

body, lid, pin = make_body(p, L), make_lid(p, L), make_pin(p, L)
plinth, tray, cover = make_plinth(p, L), make_tray(p, L), make_cover(p, L)
servo = servo_solid(p, L)
logo = logo_origin(p, L) * make_logo_plate(p, L)
cavity = blk(-p.inner_w / 2, p.inner_w / 2, -p.inner_d / 2, p.inner_d / 2, L.bin_z0 + p.floor_t, L.rim_z)
plate = Pos(0, L.y_front + p.pod_plate_t, L.pod_zc) * make_sensor_plate(p, L)
AX = Axis((0, L.hinge_y, L.hinge_z), (1, 0, 0))
at = lambda shape, a: shape.rotate(AX, -a)

# direction sanity: positive angle must lift the lid's front edge
assert at(lid, 60).bounding_box().max.Z > lid.bounding_box().max.Z + 20, "lid rotates the wrong way"


def vol(a, c):
    try:
        r = a & c
        return r.volume if r is not None else 0.0
    except Exception:
        return 0.0


board_core = blk(L.board_x0, L.board_x1, L.board_y0, L.board_y1, L.pcb_z0, L.pcb_z0 + b.total_height - b.underside_clear)
board_under = blk(L.board_x0, L.board_x1, L.board_y0, L.board_y1, L.pcb_z0 - b.underside_clear, L.pcb_z0)
leads = blk(L.board_x0 - b.lead_reach_left, L.board_x1 + b.lead_reach_right, L.board_y0, L.board_y1, L.pcb_z1, L.pcb_z1 + 12)

checks = [
    ("board core vs plinth", vol(board_core, plinth)),
    ("board core vs tray", vol(board_core, tray)),
    ("leads vs plinth", vol(leads, plinth)),
    ("leads vs tray", vol(leads, tray)),
    ("servo vs body (fits its pocket and tab slot)", vol(servo, body)),
    ("servo vs plinth", vol(servo, plinth)),
    ("servo vs cover", vol(servo, cover)),
    ("servo vs lid (closed)", vol(servo, lid)),
    ("cover vs body (fits its rebate)", vol(cover, body)),
    ("hinge pin vs body (pin in its bore)", vol(pin, body)),
    ("hinge pin vs lid (free in the arm)", vol(pin, lid)),
    ("lid (closed) vs body", vol(lid, body)),
    ("horn (closed) vs lid (nests in the recess)", vol(horn_solid(p, L, 0), lid)),
    ("sensor front plate vs body", vol(plate, body)),
    ("logo plate vs body", vol(logo, body)),
    ("logo bay vs bin cavity", vol(logo_cuts(p, L), cavity)),
    ("logo bay vs sensor plate", vol(logo_cuts(p, L), plate)),
    ("body vs plinth", vol(body, plinth)),
    ("tray vs plinth", vol(tray, plinth)),
]
sweep = [2, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 85, p.lid_max_angle - 0.5, p.lid_max_angle]
for a in sweep:
    checks.append((f"lid at {a:g} deg vs body", vol(at(lid, a), body)))
    checks.append((f"lid at {a:g} deg vs cover", vol(at(lid, a), cover)))
    checks.append((f"lid at {a:g} deg vs servo", vol(at(lid, a), servo)))
    checks.append((f"horn at {a:g} deg vs body", vol(horn_solid(p, L, a), body)))
    checks.append((f"horn at {a:g} deg vs servo", vol(horn_solid(p, L, a), servo)))

controls = [
    ("control: board underside envelope vs standoffs", vol(board_under, tray)),
    ("control: logo bay overlaps the plate rebate", vol(logo_cuts(p, L), logo)),
    (f"control: lid forced to {p.lid_max_angle + 6:.0f} deg hits the hard stop", vol(at(lid, p.lid_max_angle + 6), body)),
    (f"control: lid forced to {p.lid_max_angle + 12:.0f} deg hits the hard stop", vol(at(lid, p.lid_max_angle + 12), body)),
    ("control: servo moved 1 mm toward the front hits its pocket", vol(Pos(0, -1.0, 0) * servo, body)),
    ("control: pin moved 1.6 mm down hits the body", vol(Pos(0, 0, -1.6) * pin, body)),
    ("control: lid sunk 1 mm hits the body", vol(Pos(0, 0, -1.0) * lid, body)),
]
bad = [n for n, v in controls if v <= 1.0]
for n, v in controls:
    print(f"{'ctrl' if v > 1.0 else 'BAD '}  {v:9.2f} mm3  {n} (expected > 0)")

# where the hard stop really is: first angle at which the lid arm touches the slot wall
stop = next((a / 4 for a in range(4 * 80, 4 * 110) if vol(at(lid, a / 4), body) > 1.0), None)
print(f"hard stop: lid first touches the body at {stop} deg (working limit {p.lid_max_angle:.0f} deg)")
if stop is None or stop < p.lid_max_angle:
    bad.append("hard stop below working limit")

fails = len(bad)
for name, v in checks:
    ok = v < 1.0
    fails += not ok
    print(f"{'ok  ' if ok else 'FAIL'}  {v:9.2f} mm3  {name}")
print(f"\nlowest solder joint {L.pcb_z0 - b.underside_clear:.1f} mm above tray top (plate top {p.base_t})")
print(f"tab slot bottom {L.tab_zbot - p.tab_slot_clear:.1f}, rebate top skin over the pocket {L.ledge_z - (L.servo_ztop + p.servo_fit):.1f} mm, rim minus ledge {L.rim_z - L.ledge_z:.1f} mm")
print("FAILED" if fails else "ALL PASS")
sys.exit(1 if fails else 0)
