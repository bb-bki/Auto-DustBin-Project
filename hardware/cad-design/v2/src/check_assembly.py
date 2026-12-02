"""Interference checks for the STEP 2 assembly. Exits non-zero if any check fails.
Envelopes (board, leads, servo) are simple boxes built from params.py."""
import math
import sys
from build123d import Pos, Axis
from params import Params
from build_parts import (layout, blk, cylz, make_body, make_lid, make_pin, make_plinth,
                         make_tray, make_rod, make_sensor_plate, make_pins,
                         make_logo_plate, logo_origin, logo_cuts, hinge_xs)

p = Params.tidy()
L = layout(p)
b, s = p.board, p.servo

body, lid, pin = make_body(p, L), make_lid(p, L), make_pins(p, L)
plinth, tray = make_plinth(p, L), make_tray(p, L)
logo = logo_origin(p, L) * make_logo_plate(p, L)
cavity = blk(-p.inner_w / 2, p.inner_w / 2, -p.inner_d / 2, p.inner_d / 2, L.bin_z0 + p.floor_t, L.rim_z)
plate = Pos(0, L.y_front + p.pod_plate_t, L.pod_zc) * make_sensor_plate(p, L)


def rod_at(phi_deg):
    z = L.z_pin0 + s.horn_arm * math.sin(math.radians(phi_deg))
    return Pos(0, L.rod_y, z) * make_rod(p, L)


# lid sway: how far the closed lid can slide along the hinge axis before a knuckle face touches
g = p.hinge.clearance
print(f"hinges at x = {', '.join(f'{x:+.0f}' for x in hinge_xs(p))} mm, "
      f"{2 * (p.hinge.body_half + g + p.hinge.lid_len):.1f} mm wide each, axial play {2 * g:.1f} mm per hinge")
axis_open = lambda a: lid.rotate(Axis((0, L.hinge_y, L.hinge_z), (1, 0, 0)), -a)


def vol(a, c):
    try:
        r = a & c
        return r.volume if r is not None else 0.0
    except Exception:
        return 0.0


# envelopes
board_core = blk(L.board_x0, L.board_x1, L.board_y0, L.board_y1, L.pcb_z0, L.pcb_z0 + b.total_height - b.underside_clear)
board_under = blk(L.board_x0, L.board_x1, L.board_y0, L.board_y1, L.pcb_z0 - b.underside_clear, L.pcb_z0)
leads = blk(L.board_x0 - b.lead_reach_left, L.board_x1 + b.lead_reach_right, L.board_y0, L.board_y1, L.pcb_z1, L.pcb_z1 + 12)
servo = blk(L.servo_xc - s.body_l / 2, L.servo_xc + s.body_l / 2, L.servo_y0, L.servo_y1,
            L.servo_zc - s.body_w / 2, L.servo_zc + s.body_w / 2)
horn_sweep = blk(L.servo_xs - 2, L.servo_xs + s.horn_arm + 2, L.servo_y1, L.servo_y1 + s.horn_thk + 0.3,
                 L.servo_zc - 2, L.servo_zc + s.horn_arm + 2)

checks = []   # (name, volume that must be ~0)
checks += [
    ("board core vs plinth", vol(board_core, plinth)),
    ("board core vs tray (posts, wall)", vol(board_core, tray)),
    ("leads vs plinth", vol(leads, plinth)),
    ("leads vs tray", vol(leads, tray)),
    ("board envelope vs servo", vol(board_core, servo) + vol(leads, servo)),
    ("servo vs plinth", vol(servo, plinth)),
    ("servo vs tray (window, shelf)", vol(servo, tray)),
    ("horn sweep vs plinth", vol(horn_sweep, plinth)),
    ("horn sweep vs tray", vol(horn_sweep, tray)),
    ("rod (closed) vs body", vol(rod_at(0), body)),
    ("rod (closed) vs plinth", vol(rod_at(0), plinth)),
    ("rod (closed) vs tray", vol(rod_at(0), tray)),
    ("rod (closed) vs servo", vol(rod_at(0), servo)),
    ("rod (closed) vs lid", vol(rod_at(0), lid)),
    ("rod (open) vs body", vol(rod_at(90), body)),
    ("rod (open) vs plinth (foot hits ceiling?)", vol(rod_at(90), plinth)),
    ("rod (open) vs tray", vol(rod_at(90), tray)),
    ("lid (closed) vs body", vol(lid, body)),
    ("hinge pin vs lid+body (pin sits in holes)", vol(pin, lid) + vol(pin, body)),
    ("sensor front plate vs body (fits its rebate)", vol(plate, body)),
    ("logo plate vs body (fits its rebate)", vol(logo, body)),
    ("logo bay vs bin cavity (no break-through)", vol(logo_cuts(p, L), cavity)),
    ("logo bay vs sensor pod front plate", vol(logo_cuts(p, L), plate)),
    ("body vs plinth", vol(body, plinth)),
    ("tray vs plinth", vol(tray, plinth)),
]
for a in (10, 20, 30, 45, 60, 70, 80, 85, p.lid_max_angle - 0.5, p.lid_max_angle):
    checks.append((f"lid at {a:g} deg vs body", vol(axis_open(a), body)))

# positive controls: these MUST overlap, proving the intersection test works
controls = [
    ("control: board underside envelope vs standoffs", vol(board_under, tray)),
    ("control: logo bay overlaps the plate rebate", vol(logo_cuts(p, L), logo)),
    ("control: rod fully up vs closed lid", vol(rod_at(90), lid)),
    (f"control: lid forced to {p.lid_max_angle + 3:.0f} deg hits the hard stop", vol(axis_open(p.lid_max_angle + 3), body)),
    (f"control: lid forced to {p.lid_max_angle + 8:.0f} deg hits the hard stop", vol(axis_open(p.lid_max_angle + 8), body)),
]
bad_controls = [n for n, v in controls if v <= 1.0]
for n, v in controls:
    print(f"{'ctrl' if v > 1.0 else 'BAD '}  {v:9.2f} mm3  {n} (expected > 0)")

# real opening angle: the largest lid angle the fully raised rod can still reach
rod_up = rod_at(90)
reach = max((a for a in range(0, 90) if vol(rod_up, axis_open(a)) > 0.0), default=0)
print(f"fully raised rod (servo 90 deg) can lift the lid up to {reach} deg, hard stop at {p.lid_max_angle:.0f} deg")
for target in (60, 70, 80):
    need = next((f for f in range(0, 91) if vol(rod_at(f), axis_open(target)) > 0.0), None)
    print(f"servo angle needed to hold the lid at {target} deg: {need} deg")
if reach >= p.lid_max_angle:
    print("FAIL: servo at 90 deg would drive the lid into the hard stop"); bad_controls.append("reach vs stop")

fails = len(bad_controls)
for name, v in checks:
    ok = v < 1.0
    fails += not ok
    print(f"{'ok  ' if ok else 'FAIL'}  {v:9.2f} mm3  {name}")
print("\nlowest solder joint %.1f mm above tray top (plate top %.1f)" % (L.pcb_z0 - b.underside_clear, p.base_t))
print("clearances: foot top at full stroke %.1f mm vs ceiling %.1f mm" % (L.z_pin0 + s.horn_arm + L.foot_top, L.ceil_z))
sys.exit(1 if fails else 0)
