"""STEP 2 parts (flush outer shell): plinth, base tray, bin body, lid, push rod, hinge pin,
sensor plate. Everything is built in ASSEMBLED coordinates (x right, y back, z up, cavity
centre at x = y = 0, plinth bottom at z = 0) and moved to a print pose on export.

Run: python build_parts.py   -> stl/
"""
import math
from pathlib import Path
from types import SimpleNamespace
from build123d import (Box, Cylinder, Ellipse, Pos, Rotation, Align, Axis,
                       extrude, fillet, chamfer, export_stl)
from params import Params

C = (Align.CENTER, Align.CENTER, Align.MIN)


def blk(x0, x1, y0, y1, z0, z1):
    return Pos((x0 + x1) / 2, (y0 + y1) / 2, z0) * Box(x1 - x0, y1 - y0, z1 - z0, align=C)


def cylx(r, x0, x1, y, z):
    return Pos((x0 + x1) / 2, y, z) * Rotation(0, 90, 0) * Cylinder(r, x1 - x0)


def cyly(r, y0, y1, x, z):
    return Pos(x, (y0 + y1) / 2, z) * Rotation(90, 0, 0) * Cylinder(r, y1 - y0)


def cylz(r, z0, z1, x, y):
    return Pos(x, y, (z0 + z1) / 2) * Cylinder(r, z1 - z0)


def hinge_xs(p):
    return (-p.hinge.x_pos, p.hinge.x_pos)


def round_vertical(part, r):
    return fillet(part.edges().filter_by(Axis.Z), r) if r > 0 else part


# ------------------------------------------------------------------ layout
def layout(p: Params) -> SimpleNamespace:
    b, s, h, se = p.board, p.servo, p.hinge, p.sensor
    L = SimpleNamespace()
    # plinth vertical stack
    L.inner_h = b.total_height + p.board_gap + p.board_top_clear
    L.ceil_z = p.base_t + L.inner_h
    L.plinth_h = L.ceil_z + p.top_t
    L.standoff_h = b.underside_clear + p.board_gap
    L.pcb_z0 = p.base_t + L.standoff_h
    L.pcb_z1 = L.pcb_z0 + b.thickness
    # front pod (recessed in the front wall)
    L.pod_in_x = se.pcb_l + p.pod_pcb_clear
    L.pod_sensor_h = se.pcb_w + p.pod_pcb_clear          # interior height for the sensor board
    L.pod_in_z = L.pod_sensor_h + p.led_zone             # plus the LED zone above it
    L.pod_depth = se.xducer_h - p.pod_plate_t + se.pcb_t + p.pod_wire_space
    L.led_dz = L.pod_sensor_h / 2 + p.led_zone / 2       # LED height above sensor centre
    # flush outer footprint
    L.y_front = -(p.inner_d / 2 + p.pod_wall + L.pod_depth + p.pod_plate_t)
    L.rod_y = p.inner_d / 2 + p.rod_wall
    L.hinge_y = L.rod_y + p.rod_to_hinge
    L.y_back = L.hinge_y + h.barrel_d / 2
    L.x_half_in = (b.width + b.lead_reach_left + b.lead_reach_right + 2 * b.clearance) / 2
    L.x_half = L.x_half_in + p.plinth_wall
    # rod and servo (y chain: tab face -> horn -> foot plate)
    L.y_tab = L.rod_y - (s.tab_to_top + s.horn_thk + 0.3 + p.foot_t / 2)
    L.servo_zc = p.base_t + 1 + s.body_w / 2
    L.servo_xs = -s.horn_arm / 2
    L.servo_xc = L.servo_xs - (s.body_l / 2 - s.shaft_offset)
    L.servo_y0 = L.y_tab - (s.body_h - s.tab_to_top)
    L.servo_y1 = L.y_tab + s.tab_to_top
    L.z_pin0 = L.servo_zc
    L.stroke = s.horn_arm
    # board
    L.board_x0 = -L.x_half_in + b.clearance + b.lead_reach_left
    L.board_x1 = L.board_x0 + b.width
    L.board_y0 = L.y_front + p.plinth_wall + b.clearance
    L.board_y1 = L.board_y0 + b.length
    # screw bosses (overlap the wall by 0.2 mm so no face is exactly tangent)
    L.boss_x = L.x_half_in - 3.3
    L.boss_ys = (L.y_back - p.plinth_wall - 3.3, 34.0)
    # bin, lid and hinge (assembled z)
    L.bin_z0 = L.plinth_h
    L.rim_z = L.plinth_h + p.bin_h
    L.hinge_z = L.rim_z + p.lid_gap + p.lid_t / 2
    L.push_d = L.hinge_y - L.rod_y
    L.open_angle = math.degrees(math.atan2(L.stroke, L.push_d))
    # lid stop: lowest corner of the lug when the lid is at lid_max_angle
    th = math.radians(p.lid_max_angle)
    L.lug_dz = -p.lug_len * math.sin(th) - (p.lug_t / 2) * math.cos(th)
    L.z_stop = L.hinge_z + L.lug_dz
    L.foot_top = 3.4
    L.rod_len = L.rim_z - (L.z_pin0 + L.foot_top)       # rod top 0.3 mm under the closed lid
    # pod and conduit positions
    L.pod_zc = L.rim_z - p.pod_z_below_rim               # sensor centre
    L.pod_z0 = L.pod_zc - L.pod_sensor_h / 2             # interior bottom
    L.pod_z1 = L.pod_z0 + L.pod_in_z                     # interior top
    L.cable_y0 = L.y_front + p.pod_plate_t + 1
    L.cable_y1 = L.cable_y0 + p.cable_ch_d
    return L


# ------------------------------------------------------------------ parts
def make_body(p, L):
    z0, z1 = L.bin_z0, L.rim_z
    outer = round_vertical(blk(-L.x_half, L.x_half, L.y_front, L.y_back, z0, z1), p.corner_r)
    cavity = blk(-p.inner_w / 2, p.inner_w / 2, -p.inner_d / 2, p.inner_d / 2, z0 + p.floor_t, z1 + 1)
    body = outer - cavity
    # sensor pod recessed into the front wall, with a rebate for the front plate
    yi0 = L.y_front + p.pod_plate_t
    body = body - blk(-L.pod_in_x / 2, L.pod_in_x / 2, yi0 - 0.01, yi0 + L.pod_depth, L.pod_z0, L.pod_z1)
    body = body - blk(-L.pod_in_x / 2 - p.pod_rebate, L.pod_in_x / 2 + p.pod_rebate,
                      L.y_front - 1, yi0, L.pod_z0 - p.pod_rebate, L.pod_z1 + p.pod_rebate)
    # conduit from the pod straight down (shared by sensor and LED wires)
    body = body - blk(-p.cable_ch_w / 2, p.cable_ch_w / 2, L.cable_y0, L.cable_y1, z0 - 1, L.pod_z0 + 1)
    # rod channel through the rear column
    rc = (p.rod_d + p.rod_clear) / 2
    body = body - blk(-rc, rc, L.rod_y - rc, L.rod_y + rc, z0 - 1, z1 + 1)
    # two hinges: a knuckle on each side, fused to the rear column top
    hy, hz, br = L.hinge_y, L.hinge_z, p.hinge.barrel_d / 2
    bh = p.hinge.body_half
    for xc in hinge_xs(p):
        body = body + blk(xc - bh, xc + bh, hy - 3, hy, z1 - 0.5, hz) + cylx(br, xc - bh, xc + bh, hy, hz)
    # hard stop: slots in the rear column for the lid lugs. The slot floor is the stop face.
    # The material left behind forms a flat stop face that is coplanar with the lug's
    # underside when the lid is at lid_max_angle, so the lug lands face to face.
    for sx in (-1, 1):
        x0, x1 = sorted((sx * (p.lug_x0 - 0.4), sx * (p.lug_x1 + 0.4)))
        slot = blk(x0, x1, hy - 4.0, L.y_back + 1, hz - p.lug_len - 3, z1 + 1)
        wedge = blk(x0 - 1, x1 + 1, hy - 8, hy + 40, hz - 60, hz - p.lug_t / 2)
        wedge = wedge.rotate(Axis((0, hy, hz), (1, 0, 0)), -p.lid_max_angle)
        body = body - (slot - wedge)
    # screws that fix the bin to the plinth
    for sx in (-1, 1):
        for sy in (-1, 1):
            body = body - cylz(p.m3_clear / 2, z0 - 1, z0 + p.floor_t + 1, sx * 30, sy * 40)
    for xc in hinge_xs(p):
        body = body - cylx(p.hinge.pin_d / 2 + p.hinge.clearance / 2, xc - bh - 1, xc + bh + 1, hy, hz)
    # lit logo: rebate for the plate, LED bay behind it and three LED seats
    if p.logo_on:
        body = body - logo_cuts(p, L)
    return body


def make_lid(p, L):
    zt = L.rim_z + p.lid_gap
    hy, hz, br = L.hinge_y, L.hinge_z, p.hinge.barrel_d / 2
    plate = blk(-L.x_half, L.x_half, L.y_front, hy, zt, zt + p.lid_t)
    front = plate.edges().filter_by(Axis.Z).filter_by_position(Axis.Y, L.y_front - 0.1, L.y_front + 0.1)
    plate = fillet(front, p.corner_r)
    c = p.lid_lip_clearance
    lip = blk(-(p.inner_w / 2 - c), p.inner_w / 2 - c, -(p.inner_d / 2 - c), p.inner_d / 2 - c,
              zt - p.lid_lip_h, zt)
    if p.lid_lip_h > 0:   # lead-in chamfer so the lid centres itself as it closes
        lip = chamfer(lip.edges().filter_by_position(Axis.Z, zt - p.lid_lip_h - 0.01, zt - p.lid_lip_h + 0.01), 0.8)
    plate = plate + lip
    g = p.hinge.clearance
    bh, kl = p.hinge.body_half, p.hinge.lid_len
    for sx in (-1, 1):
        xc = sx * p.hinge.x_pos
        # notch for the bin knuckle, then a lid knuckle on each side of it
        plate = plate - blk(xc - (bh + g), xc + (bh + g), hy - 5, hy + 10, zt - 5, zt + p.lid_t + 1)
        for sd in (-1, 1):
            xa = xc + sd * (bh + g)
            x0, x1 = sorted((xa, xa + sd * kl))
            plate = plate + cylx(br, x0, x1, hy, hz)
        lx0, lx1 = sorted((sx * p.lug_x0, sx * p.lug_x1))
        plate = plate + blk(lx0, lx1, hy, hy + p.lug_len, hz - p.lug_t / 2, hz + p.lug_t / 2)
    for xc in hinge_xs(p):
        half = bh + g + kl + p.hinge.pin_over + 0.2   # also clears the pin ends
        plate = plate - cylx(p.hinge.pin_d / 2 + p.hinge.clearance / 2, xc - half, xc + half, hy, hz)
    return plate


def make_pin(p, L):
    """One hinge pin in its place on the right hand hinge. Print two."""
    h = p.hinge
    half = h.body_half + h.clearance + h.lid_len + h.pin_over
    return cylx(h.pin_d / 2, h.x_pos - half, h.x_pos + half, L.hinge_y, L.hinge_z)


def make_pins(p, L):
    """Both pins, for assembly checks."""
    return make_pin(p, L) + Pos(-2 * p.hinge.x_pos, 0, 0) * make_pin(p, L)


def make_plinth(p, L):
    zb, w = p.base_t, p.plinth_wall
    outer = round_vertical(blk(-L.x_half, L.x_half, L.y_front, L.y_back, zb, L.plinth_h), p.corner_r)
    inner = blk(-L.x_half_in, L.x_half_in, L.y_front + w, L.y_back - w, zb - 1, L.ceil_z)
    shell = outer - inner
    for sx in (-1, 1):
        for by in L.boss_ys:
            shell = shell + cylz(3.5, zb, L.ceil_z + 0.5, sx * L.boss_x, by)
            shell = shell - cylz(p.m3_pilot / 2, zb - 1, zb + 12, sx * L.boss_x, by)
    for sx in (-1, 1):
        for sy in (-1, 1):
            shell = shell - cylz(p.m3_pilot / 2, L.plinth_h - 4, L.plinth_h + 1, sx * 30, sy * 40)
    rc = (p.rod_d + p.rod_clear) / 2
    shell = shell - blk(-rc, rc, L.rod_y - rc, L.rod_y + rc, L.ceil_z - 1, L.plinth_h + 1)
    shell = shell - blk(-p.cable_ch_w / 2, p.cable_ch_w / 2, L.cable_y0, L.cable_y1, L.ceil_z - 1, L.plinth_h + 1)
    if p.usb_slot_on:
        ux = (L.board_x0 + L.board_x1) / 2
        uz = L.pcb_z1 + p.usb_z
        shell = shell - blk(ux - p.usb_slot_w / 2, ux + p.usb_slot_w / 2, L.y_front - 1, L.y_front + w + 1,
                            uz - p.usb_slot_h / 2, uz + p.usb_slot_h / 2)
    if p.power_port_on:
        port = (Pos(p.power_port_x, L.y_back - w / 2, p.power_port_z) * Rotation(90, 0, 0)
                * extrude(Ellipse(7.5, 4), amount=(w + 2) / 2, both=True))
        shell = shell - port
    return shell


def make_tray(p, L):
    """Base plate carrying the board standoffs and the servo wall. Fixed with four screws."""
    zb, w = p.base_t, p.plinth_wall
    tray = round_vertical(blk(-L.x_half, L.x_half, L.y_front, L.y_back, 0, zb), p.corner_r)
    for sx in (-1, 1):
        for by in L.boss_ys:
            tray = tray - cylz(p.m3_clear / 2, -1, zb + 1, sx * L.boss_x, by)
    b = p.board
    inset = b.mount_hole_inset + b.mount_hole_d / 2
    for x in (L.board_x0 + inset, L.board_x1 - inset):
        for y in (L.board_y0 + inset, L.board_y1 - inset):
            tray = tray + cylz(2.75, zb, L.pcb_z0, x, y)
            tray = tray - cylz(1.05, L.pcb_z0 - 5, L.pcb_z0 + 1, x, y)
    s = p.servo
    xi = L.x_half_in - 0.2
    wall = blk(-xi, xi, L.y_tab, L.y_tab + p.partition_t, zb, L.ceil_z - 0.2)
    wall = wall - blk(L.servo_xc - s.body_l / 2 - s.clearance, L.servo_xc + s.body_l / 2 + s.clearance,
                      L.y_tab - 1, L.y_tab + p.partition_t + 1,
                      L.servo_zc - s.body_w / 2 - s.clearance, L.servo_zc + s.body_w / 2 + s.clearance)
    for sx in (-1, 1):
        wall = wall - cyly(0.8, L.y_tab - 1, L.y_tab + 3, L.servo_xc + sx * s.tab_hole_pitch / 2, L.servo_zc)
    tray = tray + wall
    return tray + blk(L.servo_xc - s.body_l / 2, L.servo_xc + s.body_l / 2, L.servo_y0, L.y_tab, zb, zb + 1)


def make_rod(p, L):
    """Local frame: z = 0 at the crank pin, x = 0, y = 0 on the rod axis."""
    arm = p.servo.horn_arm
    foot = blk(-15, 15, -p.foot_t / 2, p.foot_t / 2, -5, L.foot_top)
    foot = foot - blk(-(arm / 2 + 3.0), arm / 2 + 3.0, -2, 2, -1.8, 1.8)   # roomy slot so a threaded screw pin cannot bind
    h = p.rod_w / 2   # square shaft, flush with the -y face of the foot so the rod lies flat
    y0 = -p.foot_t / 2
    return foot + blk(-h, h, y0, y0 + p.rod_w, L.foot_top - 0.5, L.foot_top + L.rod_len)


def make_sensor_plate(p, L):
    """Front plate, sits in the rebate flush with the front face. Local frame: y = 0 at the
    plate back face (plate occupies y -plate_t..0), z = 0 at the sensor centre."""
    se = p.sensor
    wx = L.pod_in_x + 2 * p.pod_rebate - 0.2
    z0 = -L.pod_sensor_h / 2 - p.pod_rebate + 0.1
    z1 = L.pod_in_z - L.pod_sensor_h / 2 + p.pod_rebate - 0.1
    plate = blk(-wx / 2, wx / 2, -p.pod_plate_t, 0, z0, z1)
    for sx in (-1, 1):
        plate = plate - cyly((se.transducer_d + 0.4) / 2, -p.pod_plate_t - 1, 1, sx * se.transducer_pitch / 2, 0)
        plate = plate - cyly(p.led_d / 2, -p.pod_plate_t - 1, 1, sx * p.led_pitch / 2, L.led_dz)
    return plate


# ------------------------------------------------------------------ lit logo
def stroke(x0, z0, x1, z1, w, ya, yb):
    """Round-ended bar from (x0, z0) to (x1, z1) in the front view, spanning y = ya..yb."""
    ln = math.hypot(x1 - x0, z1 - z0)
    d = yb - ya
    s = Box(max(ln, 0.001), d, w)
    for sx in (-1, 1):
        s = s + Pos(sx * ln / 2, 0, 0) * Rotation(90, 0, 0) * Cylinder(w / 2, d)
    s = Rotation(0, -math.degrees(math.atan2(z1 - z0, x1 - x0)), 0) * s
    return Pos((x0 + x1) / 2, (ya + yb) / 2, (z0 + z1) / 2) * s


# block letters as centre lines in a unit cell, no font needed (x right, z up)
GLYPHS = {
    "K": [[(0, 0), (0, 1)], [(0.05, 0.45), (1, 1)], [(0.35, 0.65), (1, 0)]],
    "A": [[(0, 0), (0.5, 1), (1, 0)], [(0.2, 0.35), (0.8, 0.35)]],
    "N": [[(0, 0), (0, 1), (1, 0), (1, 1)]],
    "G": [[(1, 0.75), (0.7, 1), (0.3, 1), (0, 0.8), (0, 0.2), (0.3, 0), (0.7, 0), (1, 0.2), (1, 0.45), (0.55, 0.45)]],
    "L": [[(0, 1), (0, 0), (1, 0)]],
    "I": [[(0.5, 0), (0.5, 1)]],
    "F": [[(0, 0), (0, 1), (1, 1)], [(0, 0.55), (0.8, 0.55)]],
    "E": [[(1, 0), (0, 0), (0, 1), (1, 1)], [(0, 0.5), (0.8, 0.5)]],
}
MARK_OUTLINE = [(14, 6), (84, 6), (114, 36), (114, 106), (106, 114), (14, 114), (6, 106), (6, 14)]
MARK_K = [[(37, 33), (37, 87)], [(43, 63), (80, 33)], [(45, 62), (70, 80), (70, 94), (91, 94)]]


def logo_engraving(p):
    """Engraving cutter for the KangaLife lockup (mark and wordmark), in the logo plate's local
    frame: x right, z up, y = 0 at the plate back face, front face at y = -plate_t. Returns
    (solid, width_mm). Mark follows src/Logo.tsx in the reveal project."""
    t, e = p.logo_plate_t, p.logo_etch
    ya, yb = -t - 0.5, -t + e
    mark_h, gap, letter_h, letter_w, w, lgap, wo = 16.0, 3.5, 6.4, 4.6, 1.2, 1.5, 1.0
    sc = mark_h / 120.0
    cells = [(c, 1.2 if c == "I" else letter_w) for c in "KANGALIFE"]
    word_w = sum(cw for _, cw in cells) + lgap * (len(cells) - 1)
    total = mark_h + gap + word_w
    x0 = -total / 2
    sols = []
    mp = lambda u, v: (x0 + u * sc, (60 - v) * sc)
    pts = MARK_OUTLINE + MARK_OUTLINE[:1]
    for a, b2 in zip(pts[:-1], pts[1:]):
        (xa, za), (xb, zb) = mp(*a), mp(*b2)
        sols.append(stroke(xa, za, xb, zb, wo, ya, yb))
    for line in MARK_K:
        for a, b2 in zip(line[:-1], line[1:]):
            (xa, za), (xb, zb) = mp(*a), mp(*b2)
            sols.append(stroke(xa, za, xb, zb, 12 * sc, ya, yb))
    cx, cz = mp(90, 27)
    sols.append(Pos(cx, (ya + yb) / 2, cz) * Rotation(90, 0, 0) * Cylinder(7.5 * sc, yb - ya))
    x = x0 + mark_h + gap
    for ch, cw in cells:
        for line in GLYPHS[ch]:
            pts = [(x + w / 2 + u * (cw - w), -letter_h / 2 + w / 2 + v * (letter_h - w)) for u, v in line]
            for a, b2 in zip(pts[:-1], pts[1:]):
                sols.append(stroke(a[0], a[1], b2[0], b2[1], w, ya, yb))
        x += cw + lgap
    cutter = sols[0]
    for s in sols[1:]:
        cutter = cutter + s
    return cutter, total


def make_logo_plate(p, L):
    """Front plate with the engraved logo. Local frame as logo_engraving. Prints front face up."""
    plate = blk(-p.logo_plate_w / 2, p.logo_plate_w / 2, -p.logo_plate_t, 0, -p.logo_plate_h / 2, p.logo_plate_h / 2)
    cutter, _ = logo_engraving(p)
    return plate - cutter


def logo_origin(p, L):
    """World position of the logo plate's local origin (back face centre)."""
    return Pos(0, L.y_front + p.logo_plate_t, L.bin_z0 + p.logo_z)


def logo_cuts(p, L):
    """Material removed from the bin body: plate rebate, LED bay, three LED seats."""
    zc, t = L.bin_z0 + p.logo_z, p.logo_plate_t
    c = p.logo_fit
    w2, h2 = p.logo_plate_w / 2 + c, p.logo_plate_h / 2 + c
    cut = blk(-w2, w2, L.y_front - 1, L.y_front + t, zc - h2, zc + h2)
    yb0 = L.y_front + t - 0.01
    yb1 = L.y_front + t + p.logo_bay_d
    cut = cut + blk(-p.logo_bay_w / 2, p.logo_bay_w / 2, yb0, yb1, zc - p.logo_bay_h / 2, zc + p.logo_bay_h / 2)
    for i in (-1, 0, 1):
        cut = cut + cyly((p.logo_led_d + 0.4) / 2, yb1 - 0.01, yb1 + p.logo_led_seat, i * p.logo_led_pitch, zc)
    return cut


# ------------------------------------------------------------------ export
def to_bed(part, rot=(0, 0, 0)):
    part = Rotation(*rot) * part
    bb = part.bounding_box()
    return Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * part


def all_parts(p, L):
    """name -> (shape in assembled coordinates, print rotation)"""
    parts = {
        "plinth": (make_plinth(p, L), (180, 0, 0)),     # top plate on the bed, open bottom up
        "base_tray": (make_tray(p, L), (0, 0, 0)),
        "dustbin_body": (make_body(p, L), (0, 0, 0)),
        "lid": (make_lid(p, L), (180, 0, 0)),           # plate on the bed, lip and knuckles up
        "push_rod": (make_rod(p, L), (-90, 0, 0)),      # square section, lies flat on the bed
        "hinge_pin": (make_pin(p, L), (0, 90, 0)),
        "sensor_plate": (Pos(0, L.y_front + p.pod_plate_t, L.pod_zc) * make_sensor_plate(p, L), (90, 0, 0)),
    }
    if p.logo_on:
        parts["logo_plate"] = (logo_origin(p, L) * make_logo_plate(p, L), (-90, 0, 0))   # engraved face up
    return parts


def main(out_dir=None):
    p = Params.tidy()
    L = layout(p)
    out = Path(out_dir) if out_dir else Path(__file__).resolve().parent.parent / "stl"
    out.mkdir(exist_ok=True)
    for name, (part, rot) in all_parts(p, L).items():
        posed = to_bed(part, rot)
        export_stl(posed, str(out / f"{name}.stl"), tolerance=0.01, angular_tolerance=0.1)
        bb = posed.bounding_box()
        print(f"{name:14s} {bb.size.X:6.1f} x {bb.size.Y:6.1f} x {bb.size.Z:6.1f} mm   vol {part.volume:9.0f}")
    print(f"\nfootprint {2*L.x_half:.1f} x {L.y_back-L.y_front:.1f} mm, plinth {L.plinth_h:.0f} mm, "
          f"total {L.plinth_h + p.bin_h:.0f} mm to the rim")
    print(f"rod length {L.rod_len:.1f} mm, push point {L.push_d:.1f} mm from hinge, stroke {L.stroke:.0f} mm, "
          f"lid hard stop at {p.lid_max_angle:.0f} deg")


if __name__ == "__main__":
    import sys
    main(sys.argv[1] if len(sys.argv) > 1 else None)
