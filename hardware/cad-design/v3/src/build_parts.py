"""v3 parts (direct-drive hinge): plinth, base tray, bin body, lid, servo cover, hinge pin,
sensor plate, logo plate, and a servo fit coupon. Everything is built in ASSEMBLED coordinates
(x right, y back, z up, cavity centre at x = y = 0, plinth bottom at z = 0) and moved to a print
pose on export. Design notes: docs/cad/REDESIGN-direct-drive.md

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
    L.pod_sensor_h = se.pcb_w + p.pod_pcb_clear
    L.pod_in_z = L.pod_sensor_h + p.led_zone
    L.pod_depth = se.xducer_h - p.pod_plate_t + se.pcb_t + p.pod_wire_space
    L.led_dz = L.pod_sensor_h / 2 + p.led_zone / 2
    L.y_front = -(p.inner_d / 2 + p.pod_wall + L.pod_depth + p.pod_plate_t)
    L.x_half_in = (b.width + b.lead_reach_left + b.lead_reach_right + 2 * b.clearance) / 2
    L.x_half = L.x_half_in + p.plinth_wall
    # heights
    L.bin_z0 = L.plinth_h
    L.rim_z = L.plinth_h + p.bin_h
    L.hinge_z = L.rim_z - p.hinge_drop          # servo shaft = hinge axis
    L.zt = L.rim_z + p.lid_gap                  # lid underside
    # rear column in y: cavity back, servo pocket centred on the hinge axis, cover plate
    bw = s.body_w + 2 * p.servo_fit
    L.hinge_y = p.inner_d / 2 + p.servo_wall_front + bw / 2
    L.y_pocket_back = L.hinge_y + bw / 2
    L.y_back = L.y_pocket_back + p.cover_air + p.cover_t
    # servo (shaft along x, shaft end face toward the centre, long axis vertical, shaft end up,
    # upper mounting tab trimmed off)
    L.servo_x1 = L.x_half - p.servo_wall_end
    L.servo_x0 = L.servo_x1 - s.body_h          # shaft end face
    L.servo_ztop = L.hinge_z + s.shaft_offset
    L.servo_zbot = L.servo_ztop - s.body_l
    L.tab_x0 = L.servo_x0 + s.tab_to_top
    L.tab_x1 = L.tab_x0 + s.tab_t
    L.tab_zbot = (L.servo_ztop + L.servo_zbot) / 2 - s.tab_span / 2
    # lid arms
    L.horn_x1 = L.servo_x0 - s.boss_h - p.horn_gap  # underside of the horn, just above the boss
    L.horn_x0 = L.horn_x1 - p.horn_hub_h            # top of the hub
    L.arm1_x1 = L.horn_x1                           # the servo side arm's +x face is level with the horn underside
    L.arm1_t = p.horn_hub_h + p.arm_wall
    L.arm1_x0 = L.arm1_x1 - L.arm1_t
    L.arm2_x0 = p.arm_pin_x - p.arm_t / 2
    L.arm2_x1 = p.arm_pin_x + p.arm_t / 2
    L.arm_top = L.zt + 0.5
    # rear ledge: lid rear bottom corner sweeps a circle of this radius about the hinge axis
    R = p.hinge_drop + p.lid_gap
    L.ledge_z = L.hinge_z + math.sqrt(R * R - (L.y_back - L.hinge_y) ** 2) - 0.5
    # cover rebate and screws
    L.cov_x0, L.cov_x1 = L.servo_x0 - 0.3, L.servo_x1 + p.servo_fit + 0.3
    L.cov_z0 = L.tab_zbot - p.tab_slot_clear - 0.3
    L.cov_z1 = L.servo_ztop + p.servo_fit + 1.0
    L.cov_screws = [(L.servo_x0 + 2.5, (L.cov_z0 + L.servo_zbot - p.servo_fit) / 2),
                    (L.servo_x0 + 11.0, (L.cov_z0 + L.servo_zbot - p.servo_fit) / 2)]
    # cable conduit from the servo pocket down through the column and the plinth ceiling
    L.cond_x0, L.cond_x1 = L.servo_x0 + 13.5, L.x_half_in - 0.5
    # board
    L.board_x0 = -L.x_half_in + b.clearance + b.lead_reach_left
    L.board_x1 = L.board_x0 + b.width
    L.board_y0 = L.y_front + p.plinth_wall + b.clearance
    L.board_y1 = L.board_y0 + b.length
    L.boss_x = L.x_half_in - 3.3
    L.boss_ys = (34.0, 46.0)
    # pod and conduit positions (front)
    L.pod_zc = L.rim_z - p.pod_z_below_rim
    L.pod_z0 = L.pod_zc - L.pod_sensor_h / 2
    L.pod_z1 = L.pod_z0 + L.pod_in_z
    L.cable_y0 = L.y_front + p.pod_plate_t + 1
    L.cable_y1 = L.cable_y0 + p.cable_ch_d
    return L


def arm_solid(p, L, x0, x1, grow=0.0):
    """Lid arm profile in the y-z plane (stem up from the hinge axis, round foot about it),
    extruded along x from x0 to x1."""
    g, ah, hy, hz = grow, p.arm_half, L.hinge_y, L.hinge_z
    return blk(x0, x1, hy - ah - g, hy + ah + g, hz, L.arm_top + g) + cylx(ah + g, x0, x1, hy, hz)


def arm_sweep(p, L, x0, x1, step=4.0):
    """Region swept by an arm (grown by arm_clear) as the lid goes from closed to lid_max_angle."""
    g = p.arm_clear
    base = arm_solid(p, L, x0, x1, g)
    out = base
    n = int(math.ceil(p.lid_max_angle / step))
    for k in range(1, n + 1):
        a = min(k * step, p.lid_max_angle)
        out = out + base.rotate(Axis((0, L.hinge_y, L.hinge_z), (1, 0, 0)), -a)
    return out


# ------------------------------------------------------------------ parts
def make_body(p, L):
    s = p.servo
    z0, z1 = L.bin_z0, L.rim_z
    hy, hz = L.hinge_y, L.hinge_z
    outer = round_vertical(blk(-L.x_half, L.x_half, L.y_front, L.y_back, z0, z1), p.corner_r)
    cavity = blk(-p.inner_w / 2, p.inner_w / 2, -p.inner_d / 2, p.inner_d / 2, z0 + p.floor_t, z1 + 1)
    body = outer - cavity
    # sensor pod recessed into the front wall, with a rebate for the front plate
    yi0 = L.y_front + p.pod_plate_t
    body = body - blk(-L.pod_in_x / 2, L.pod_in_x / 2, yi0 - 0.01, yi0 + L.pod_depth, L.pod_z0, L.pod_z1)
    body = body - blk(-L.pod_in_x / 2 - p.pod_rebate, L.pod_in_x / 2 + p.pod_rebate,
                      L.y_front - 1, yi0, L.pod_z0 - p.pod_rebate, L.pod_z1 + p.pod_rebate)
    body = body - blk(-p.cable_ch_w / 2, p.cable_ch_w / 2, L.cable_y0, L.cable_y1, z0 - 1, L.pod_z0 + 1)
    # rear ledge: the column top behind the hinge axis is lowered so the lid's rear edge swings clear
    body = body - blk(-L.x_half - 1, L.x_half + 1, hy, L.y_back + 1, L.ledge_z, z1 + 1)
    # lid arm slots (swept volume of each arm, which also leaves the hard stop wall at the end of travel)
    body = body - arm_sweep(p, L, L.arm1_x0 - p.arm_engage - p.arm_clear, L.servo_x0)
    body = body - arm_sweep(p, L, L.arm2_x0 - p.arm_engage - p.arm_clear, L.arm2_x1 + p.arm_clear)
    # servo pocket, open to the rear, with the lower tab slot, then the cover rebate
    bw2 = s.body_w / 2 + p.servo_fit
    body = body - blk(L.servo_x0 - 0.05, L.servo_x1 + p.servo_fit, hy - bw2, L.y_back + 1,
                      L.servo_zbot - p.servo_fit, L.servo_ztop + p.servo_fit)
    # boss relief: the round boss (and its small bump) stands proud of the case top and must slide in from the rear
    bz1 = L.servo_ztop - s.shaft_offset + s.boss_d / 2 + p.servo_fit
    bz0 = L.servo_ztop - s.boss_len - p.servo_fit
    body = body - blk(L.horn_x1 - 0.3, L.servo_x0 + 0.05, hy - s.boss_d / 2 - p.servo_fit, L.y_back + 1, bz0, bz1)
    body = body - blk(L.tab_x0 - p.tab_slot_clear, L.tab_x1 + p.tab_slot_clear, hy - bw2, L.y_back + 1,
                      L.tab_zbot - p.tab_slot_clear, L.servo_zbot + 1)
    body = body - blk(L.cov_x0, L.cov_x1, L.y_back - p.cover_t, L.y_back + 1, L.cov_z0, L.cov_z1)
    for cx, cz in L.cov_screws:
        body = body - cyly(p.screw_pilot / 2, L.y_back - p.cover_t - 7, L.y_back - p.cover_t + 0.1, cx, cz)
    # servo cable conduit down to the plinth
    body = body - blk(L.cond_x0, L.cond_x1, hy - p.cond_d / 2, hy + p.cond_d / 2, z0 - 1, L.servo_zbot - p.servo_fit + 0.5)
    # pin hole for the plain hinge arm, from the left end face
    body = body - cylx(p.hinge.pin_d / 2 + p.arm_pin_clear / 2, -L.x_half - 1, p.pin_hole_end, hy, hz)
    # screws that fix the bin to the plinth
    for sx in (-1, 1):
        for sy in (-1, 1):
            body = body - cylz(p.m3_clear / 2, z0 - 1, z0 + p.floor_t + 1, sx * 30, sy * 40)
    if p.logo_on:
        body = body - logo_cuts(p, L)
    return body


def horn_shape(p, L, grow=0.0, ext=0.0):
    """Horn outline about the hinge axis: a hub (x horn_x0..horn_x1) and the flat arm, trimmed and pointing up
    at lid closed, on the underside of the hub (x horn_x1 - horn_arm_thk..horn_x1). ext extends both past the
    underside, for cutting the recess open on the +x face."""
    g = grow
    hy, hz = L.hinge_y, L.hinge_z
    hub = cylx(p.horn_hub_d / 2 + g, L.horn_x0 - g, L.horn_x1 + ext, hy, hz)
    bar = blk(L.horn_x1 - p.horn_arm_thk - g, L.horn_x1 + ext, hy - p.horn_w / 2 - g, hy + p.horn_w / 2 + g,
              hz, hz + p.horn_len + g)
    return hub + bar


def make_lid(p, L):
    hy, hz = L.hinge_y, L.hinge_z
    zt = L.zt
    plate = blk(-L.x_half, L.x_half, L.y_front, hy, zt, zt + p.lid_t)
    front = plate.edges().filter_by(Axis.Z).filter_by_position(Axis.Y, L.y_front - 0.1, L.y_front + 0.1)
    plate = fillet(front, p.corner_r)
    c = p.lid_lip_clearance
    # the hinge axis is below the rim, so the lid's rear bottom edge swings backward as it opens.
    # Keep the lip's rear face this far in front of the axis so it never touches the rear wall.
    lip_y1 = min(p.inner_d / 2 - c, hy - p.lid_lip_rear_gap)
    lip = blk(-(p.inner_w / 2 - c), p.inner_w / 2 - c, -(p.inner_d / 2 - c), lip_y1,
              zt - p.lid_lip_h, zt)
    if p.lid_lip_h > 0:
        lip = chamfer(lip.edges().filter_by_position(Axis.Z, zt - p.lid_lip_h - 0.01, zt - p.lid_lip_h + 0.01), 0.8)
    plate = plate + lip
    for x0, x1 in ((L.arm1_x0, L.arm1_x1), (L.arm2_x0, L.arm2_x1)):
        plate = plate + arm_solid(p, L, x0, x1)
    # remove the sliver of arm that would stick out behind the plate
    plate = plate - blk(-L.x_half - 1, L.x_half + 1, hy + 0.01, hy + p.arm_half + 1, zt + 0.01, zt + 3)
    # plain hinge arm bore
    plate = plate - cylx(p.hinge.pin_d / 2 + p.hinge.clearance / 2, L.arm2_x0 - 1, L.arm2_x1 + 1, hy, hz)
    # servo side arm: screw hole with a head counterbore on the -x face, horn recess on the +x face
    plate = plate - cylx(p.screw_clear / 2, L.arm1_x0 - 1, L.arm1_x1 + 1, hy, hz)
    plate = plate - cylx(4.2 / 2, L.arm1_x0 - 1, L.arm1_x0 + 1.5, hy, hz)
    plate = plate - horn_shape(p, L, p.horn_recess_clear, 1.0)
    return plate


def make_pin(p, L):
    """Hinge pin for the plain arm, in place. Inserted from the left end face and glued."""
    return cylx(p.hinge.pin_d / 2, -L.x_half, p.pin_hole_end - 0.5, L.hinge_y, L.hinge_z)


def make_cover(p, L):
    """Rear servo cover plate, sits in its rebate flush with the back face."""
    c = p.cover_clear
    plate = blk(L.cov_x0 + c, L.cov_x1 - c, L.y_back - p.cover_t, L.y_back, L.cov_z0 + c, L.cov_z1 - c)
    for cx, cz in L.cov_screws:
        plate = plate - cyly(p.screw_clear / 2, L.y_back - p.cover_t - 1, L.y_back + 1, cx, cz)
    return plate


def servo_solid(p, L):
    """Servo envelope in place (upper tab trimmed), for checks and renders."""
    s = p.servo
    hy, hz = L.hinge_y, L.hinge_z
    bw2 = s.body_w / 2
    body = blk(L.servo_x0, L.servo_x1, hy - bw2, hy + bw2, L.servo_zbot, L.servo_ztop)
    tab = blk(L.tab_x0, L.tab_x1, hy - bw2, hy + bw2, L.tab_zbot, L.servo_zbot + 0.5)
    boss = (cylx(s.boss_d / 2, L.horn_x1, L.servo_x0, hy, hz)
            + blk(L.horn_x1, L.servo_x0, hy - s.boss_d / 2 + 0.5, hy + s.boss_d / 2 - 0.5, L.servo_ztop - s.boss_len, hz))
    return body + tab + boss   # the shaft is inside the horn hub, see horn_solid


def horn_solid(p, L, angle=0.0):
    s = p.servo
    h = horn_shape(p, L)
    return h.rotate(Axis((0, L.hinge_y, L.hinge_z), (1, 0, 0)), -angle)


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
    hy = L.hinge_y
    shell = shell - blk(L.cond_x0, L.cond_x1, hy - p.cond_d / 2, hy + p.cond_d / 2, L.ceil_z - 1, L.plinth_h + 1)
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
    """Base plate carrying the board standoffs. Fixed with four screws. No servo wall in v3."""
    zb = p.base_t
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
    return tray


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


def make_coupon(p, L):
    """Fit test piece: the servo end of the rear column and one lid arm. Small and quick to print."""
    box = blk(L.arm1_x0 - p.arm_engage - p.arm_clear - 2.0, L.x_half + 1, L.hinge_y - 10, L.y_back + 1, L.hinge_z - 27, L.rim_z + 1)
    body = make_body(p, L) & box
    lbox = blk(L.arm1_x0 - 4, L.arm1_x1 + 4, L.hinge_y - 22, L.hinge_y + 10, L.hinge_z - 6, L.zt + p.lid_t + 1)
    lid = make_lid(p, L) & lbox
    return body, lid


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
        "plinth": (make_plinth(p, L), (180, 0, 0)),
        "base_tray": (make_tray(p, L), (0, 0, 0)),
        "dustbin_body": (make_body(p, L), (0, 0, 0)),
        "lid": (make_lid(p, L), (180, 0, 0)),
        "servo_cover": (make_cover(p, L), (90, 0, 0)),
        "hinge_pin": (make_pin(p, L), (0, 90, 0)),
        "sensor_plate": (Pos(0, L.y_front + p.pod_plate_t, L.pod_zc) * make_sensor_plate(p, L), (90, 0, 0)),
    }
    if p.logo_on:
        parts["logo_plate"] = (logo_origin(p, L) * make_logo_plate(p, L), (-90, 0, 0))
    if p.coupon_on:
        cb, cl = make_coupon(p, L)
        parts["coupon_body"] = (cb, (0, 0, 0))
        parts["coupon_lid"] = (cl, (180, 0, 0))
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
        print(f"{name:14s} {bb.size.X:6.1f} x {bb.size.Y:6.1f} x {bb.size.Z:6.1f} mm   vol {part.volume:9.0f}", flush=True)
    print(f"\nfootprint {2*L.x_half:.1f} x {L.y_back-L.y_front:.1f} mm, plinth {L.plinth_h:.0f} mm, "
          f"total {L.plinth_h + p.bin_h:.0f} mm to the rim")
    print(f"hinge axis {p.hinge_drop:.0f} mm below the rim at y {L.hinge_y:.1f}, servo x {L.servo_x0:.1f} to {L.servo_x1:.1f}, "
          f"rear ledge {L.rim_z - L.ledge_z:.1f} mm below the rim, lid working limit {p.lid_max_angle:.0f} deg")


if __name__ == "__main__":
    import sys
    main(sys.argv[1] if len(sys.argv) > 1 else None)
