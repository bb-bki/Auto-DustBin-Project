"""STEP 2 parts: plinth + tray + body + lid + rod + hinge pin + sensor plate.

All geometry is in ASSEMBLED coordinates (x right, y back, z up, bin centre at
x=y=0, plinth bottom at z=0). Each part is moved to a print pose on export.

Run: python build_step2.py   -> stl_step2/
"""
import math
import sys
from pathlib import Path
from types import SimpleNamespace
from build123d import (Box, Cylinder, Ellipse, Pos, Rotation, Align, Axis,
                       extrude, fillet, export_stl)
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
    # rod and servo (y chain: tab face -> horn -> foot plate)
    L.rod_y = p.bin_d / 2 + p.spine_d / 2 + 0.8
    L.y_tab = L.rod_y - (s.tab_to_top + s.horn_thk + 0.3 + p.foot_t / 2)
    L.servo_zc = p.base_t + 1 + s.body_w / 2
    L.servo_xs = -s.horn_arm / 2                       # shaft x
    L.servo_xc = L.servo_xs - (s.body_l / 2 - s.shaft_offset)
    L.servo_y0 = L.y_tab - (s.body_h - s.tab_to_top)   # body bottom end
    L.servo_y1 = L.y_tab + s.tab_to_top                # shaft end face
    L.z_pin0 = L.servo_zc                              # pin height with lid closed
    L.stroke = s.horn_arm
    # plinth footprint
    L.y_back = p.bin_d / 2 + p.spine_d + p.reveal
    L.y_front = -(p.bin_d / 2 + p.rib_d + p.reveal)
    L.x_half_in = (b.width + b.lead_reach_left + b.lead_reach_right + 2 * b.clearance) / 2
    L.x_half = L.x_half_in + p.plinth_wall
    # screw bosses (overlap the wall by 0.2 mm so no face is exactly tangent)
    L.boss_x = L.x_half_in - 3.3
    L.boss_ys = (L.y_back - p.plinth_wall - 3.3, 38.0)
    # board
    L.board_x0 = -L.x_half_in + b.clearance + b.lead_reach_left
    L.board_x1 = L.board_x0 + b.width
    L.board_y0 = L.y_front + p.plinth_wall + b.clearance
    L.board_y1 = L.board_y0 + b.length
    # lid and hinge (assembled z)
    L.bin_z0 = L.plinth_h
    L.rim_z = L.plinth_h + p.bin_h
    L.hinge_y = p.bin_d / 2 + p.spine_d + h.barrel_d / 2
    L.hinge_z = L.rim_z + p.lid_gap + p.lid_t / 2
    L.push_d = L.hinge_y - L.rod_y
    L.open_angle = math.degrees(math.atan2(L.stroke, L.push_d))
    # rod length: top stops 0.3 mm under the closed lid
    L.foot_top = 3.4
    L.rod_len = (L.rim_z) - (L.z_pin0 + L.foot_top)
    # sensor pod
    L.pod_in_x = se.pcb_l + p.pod_pcb_clear
    L.pod_in_z = se.pcb_w + p.pod_pcb_clear
    L.pod_depth = se.xducer_h - p.pod_plate_t + se.pcb_t + p.pod_wire_space
    L.pod_zc = L.rim_z - p.pod_z_below_rim
    L.cable_y0 = -(p.bin_d / 2 + p.rib_d) + 2
    L.cable_y1 = L.cable_y0 + p.cable_ch_d
    return L


# ------------------------------------------------------------------ parts
def make_body(p, L):
    z0, z1 = L.bin_z0, L.rim_z
    outer = round_vertical(blk(-p.bin_w / 2, p.bin_w / 2, -p.bin_d / 2, p.bin_d / 2, z0, z1), p.corner_r)
    cavity = blk(-p.inner_w / 2, p.inner_w / 2, -p.inner_d / 2, p.inner_d / 2, z0 + p.floor_t, z1 + 1)
    body = outer - cavity
    # rear spine
    body = body + blk(-p.spine_w / 2, p.spine_w / 2, p.bin_d / 2 - 1, p.bin_d / 2 + p.spine_d, z0, z1)
    # front rib and sensor pod
    pod_z0 = L.pod_zc - L.pod_in_z / 2 - p.pod_wall
    pod_z1 = L.pod_zc + L.pod_in_z / 2 + p.pod_wall
    pod_y0 = -(p.bin_d / 2 + L.pod_depth)
    body = body + blk(-p.rib_w / 2, p.rib_w / 2, -(p.bin_d / 2 + p.rib_d), -p.bin_d / 2 + 1, z0, pod_z0 + 1)
    pod_ox = L.pod_in_x / 2 + p.pod_wall
    body = body + blk(-pod_ox, pod_ox, pod_y0, -p.bin_d / 2 + 1, pod_z0, pod_z1)
    body = body - blk(-L.pod_in_x / 2, L.pod_in_x / 2, pod_y0 - 1, -p.bin_d / 2,
                      L.pod_zc - L.pod_in_z / 2, L.pod_zc + L.pod_in_z / 2)
    # cable channel: pod interior straight down through rib and floor of plinth top
    body = body - blk(-p.cable_ch_w / 2, p.cable_ch_w / 2, L.cable_y0, L.cable_y1,
                      z0 - 1, L.pod_zc - L.pod_in_z / 2 + 1)
    # hinge: middle knuckle fused to spine top
    hy, hz, br = L.hinge_y, L.hinge_z, p.hinge.barrel_d / 2
    body = body + blk(-6, 6, p.bin_d / 2 + p.spine_d - 2, hy, L.rim_z - 0.5, hz)
    body = body + cylx(br, -6, 6, hy, hz)
    # rod channel through the spine
    body = body - cylz((p.rod_d + p.rod_clear) / 2, z0 - 1, z1 + 1, 0, L.rod_y)
    # screws that fix the bin to the plinth
    for sx in (-1, 1):
        for sy in (-1, 1):
            body = body - cylz(p.m3_clear / 2, z0 - 1, z0 + p.floor_t + 1, sx * 30, sy * 40)
    return body - cylx(p.hinge.pin_d / 2 + p.hinge.clearance / 2, -7, 7, hy, hz)


def make_lid(p, L):
    zt = L.rim_z + p.lid_gap
    hy, hz, br = L.hinge_y, L.hinge_z, p.hinge.barrel_d / 2
    plate = blk(-p.lid_w / 2, p.lid_w / 2, -(p.bin_d / 2 + p.lid_overhang_y), hy, zt, zt + p.lid_t)
    plate = round_vertical(plate, 0)
    c = p.lid_lip_clearance
    plate = plate + blk(-(p.inner_w / 2 - c), p.inner_w / 2 - c, -(p.inner_d / 2 - c), p.inner_d / 2 - c,
                        zt - p.lid_lip_h, zt)
    g = p.hinge.clearance
    plate = plate - blk(-(6 + g), 6 + g, p.bin_d / 2 + p.spine_d - 3, hy + 10, zt - 5, zt + p.lid_t + 1)
    for sx in (-1, 1):
        x0, x1 = sorted((sx * (6 + g), sx * (6 + g + 10)))
        plate = plate + cylx(br, x0, x1, hy, hz)
    return plate - cylx(p.hinge.pin_d / 2 + p.hinge.clearance / 2, -(17 + g), 17 + g, hy, hz)


def make_pin(p, L):
    return cylx(p.hinge.pin_d / 2, -17, 17, L.hinge_y, L.hinge_z)


def make_plinth(p, L):
    zb = p.base_t
    w = p.plinth_wall
    outer = round_vertical(blk(-L.x_half, L.x_half, L.y_front, L.y_back, zb, L.plinth_h), p.corner_r)
    inner = blk(-L.x_half_in, L.x_half_in, L.y_front + w, L.y_back - w, zb - 1, L.ceil_z)
    shell = outer - inner
    bx = L.boss_x
    for sx in (-1, 1):
        for by in L.boss_ys:
            shell = shell + cylz(3.5, zb, L.ceil_z + 0.5, sx * bx, by)
            shell = shell - cylz(p.m3_pilot / 2, zb - 1, zb + 12, sx * bx, by)
    # pilot holes for the screws that hold the bin on
    for sx in (-1, 1):
        for sy in (-1, 1):
            shell = shell - cylz(p.m3_pilot / 2, L.plinth_h - 4, L.plinth_h + 1, sx * 30, sy * 40)
    # rod hole and cable hole through the top plate
    shell = shell - cylz((p.rod_d + p.rod_clear) / 2, L.ceil_z - 1, L.plinth_h + 1, 0, L.rod_y)
    shell = shell - blk(-p.cable_ch_w / 2, p.cable_ch_w / 2, L.cable_y0, L.cable_y1, L.ceil_z - 1, L.plinth_h + 1)
    # USB-C access in the front wall
    ux = (L.board_x0 + L.board_x1) / 2
    uz = L.pcb_z1 + p.usb_z
    shell = shell - blk(ux - p.usb_slot_w / 2, ux + p.usb_slot_w / 2, L.y_front - 1, L.y_front + w + 1,
                        uz - p.usb_slot_h / 2, uz + p.usb_slot_h / 2)
    # status LEDs in the front wall
    for s in (-0.5, 0.5):
        shell = shell - cyly(3.0, L.y_front - 1, L.y_front + w + 1, p.plinth_led_x + s * 12, p.plinth_led_z)
    # power cable port in the rear wall
    port = (Pos(p.power_port_x, L.y_back - w / 2, p.power_port_z) * Rotation(90, 0, 0)
            * extrude(Ellipse(7.5, 4), amount=(w + 2) / 2, both=True))
    return shell - port


def make_tray(p, L):
    """Base plate that carries the board standoffs and the servo wall.
    The plate is fastened to the plinth with four screws; open the lid, pull the rod up, unscrew."""
    zb = p.base_t
    tray = round_vertical(blk(-L.x_half, L.x_half, L.y_front, L.y_back, 0, zb), p.corner_r)
    w = p.plinth_wall
    bx = L.boss_x
    for sx in (-1, 1):
        for by in L.boss_ys:
            tray = tray - cylz(p.m3_clear / 2, -1, zb + 1, sx * bx, by)
    # standoffs under the board
    b = p.board
    inset = b.mount_hole_inset + b.mount_hole_d / 2
    for x in (L.board_x0 + inset, L.board_x1 - inset):
        for y in (L.board_y0 + inset, L.board_y1 - inset):
            tray = tray + cylz(2.75, zb, L.pcb_z0, x, y)
            tray = tray - cylz(1.05, L.pcb_z0 - 5, L.pcb_z0 + 1, x, y)
    # servo wall with window and tab screw holes, plus a 1 mm shelf under the body
    s = p.servo
    xi = L.x_half_in - 0.2
    wall = blk(-xi, xi, L.y_tab, L.y_tab + p.partition_t, zb, L.ceil_z - 0.2)
    wall = wall - blk(L.servo_xc - s.body_l / 2 - s.clearance, L.servo_xc + s.body_l / 2 + s.clearance,
                      L.y_tab - 1, L.y_tab + p.partition_t + 1,
                      L.servo_zc - s.body_w / 2 - s.clearance, L.servo_zc + s.body_w / 2 + s.clearance)
    for sx in (-1, 1):
        wall = wall - cyly(0.8, L.y_tab - 1, L.y_tab + 3, L.servo_xc + sx * s.tab_hole_pitch / 2, L.servo_zc)
    tray = tray + wall
    tray = tray + blk(L.servo_xc - s.body_l / 2, L.servo_xc + s.body_l / 2, L.servo_y0, L.y_tab, zb, zb + 1)
    return tray


def make_rod(p, L):
    """Local frame: z = 0 at the crank pin, x = 0, y = 0 on the rod axis."""
    arm = p.servo.horn_arm
    foot = blk(-13, 13, -p.foot_t / 2, p.foot_t / 2, -5, L.foot_top)
    foot = foot - blk(-(arm / 2 + 1.2), arm / 2 + 1.2, -2, 2, -1.2, 1.2)
    return foot + cylz(p.rod_d / 2, L.foot_top - 0.5, L.foot_top + L.rod_len, 0, 0)


def make_sensor_plate(p, L):
    """Front plate of the sensor pod. Local frame: y = 0 at the plate back face."""
    se = p.sensor
    ox, oz = L.pod_in_x + 2 * p.pod_wall, L.pod_in_z + 2 * p.pod_wall
    plate = blk(-ox / 2, ox / 2, -p.pod_plate_t, 0, -oz / 2, oz / 2)
    plate = plate + blk(-(L.pod_in_x - 0.4) / 2, (L.pod_in_x - 0.4) / 2, 0, 2, -(L.pod_in_z - 0.4) / 2, (L.pod_in_z - 0.4) / 2)
    for sx in (-1, 1):
        plate = plate - cyly((se.transducer_d + 0.4) / 2, -p.pod_plate_t - 1, 3, sx * se.transducer_pitch / 2, 0)
    return plate


# ------------------------------------------------------------------ export
def to_bed(part, rot=(0, 0, 0)):
    part = Rotation(*rot) * part
    bb = part.bounding_box()
    return Pos(-(bb.min.X + bb.max.X) / 2, -(bb.min.Y + bb.max.Y) / 2, -bb.min.Z) * part


def main():
    p = Params.tidy()
    L = layout(p)
    out = Path(__file__).parent / "stl_step2"
    out.mkdir(exist_ok=True)
    parts = {
        "plinth": (make_plinth(p, L), (180, 0, 0)),          # open bottom up for printing? see docs
        "base_tray": (make_tray(p, L), (0, 0, 0)),
        "dustbin_body": (make_body(p, L), (0, 0, 0)),
        "lid": (make_lid(p, L), (180, 0, 0)),                 # plate on the bed, lip and knuckles up
        "push_rod": (make_rod(p, L), (-90, 0, 0)),            # printed lying down
        "hinge_pin": (make_pin(p, L), (0, 90, 0)),
        "sensor_plate": (make_sensor_plate(p, L), (90, 0, 0)),
    }
    for name, (part, rot) in parts.items():
        export_stl(to_bed(part, rot), str(out / f"{name}.stl"), tolerance=0.01, angular_tolerance=0.1)
        bb = to_bed(part, rot).bounding_box()
        print(f"{name:14s} {bb.size.X:6.1f} x {bb.size.Y:6.1f} x {bb.size.Z:6.1f} mm   vol {part.volume:9.0f}")
    print(f"\nplinth {2*L.x_half:.0f} x {L.y_back-L.y_front:.0f} x {L.plinth_h:.0f} mm, rod length {L.rod_len:.1f} mm")
    print(f"push point {L.push_d:.1f} mm from hinge, stroke {L.stroke:.0f} mm, lid opens to ~{L.open_angle:.0f} deg")


if __name__ == "__main__":
    main()
