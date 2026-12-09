"""Demo assembly: every printed part in place plus simple stand-ins for the electronics.
Writes ./demo/: demo_closed.glb, demo_open.glb, demo_open_cutaway.glb (coloured) and
demo_closed.stl (all parts merged, single colour). Stand-ins are NOT print parts.

Run: python build_demo.py
"""
import math
import tempfile
from pathlib import Path
import numpy as np
import trimesh
from build123d import Pos, Rotation, Axis, export_stl
from params import Params
from build_parts import (layout, blk, cylx, cyly, cylz, make_body, make_lid, make_pin,
                         make_plinth, make_tray, make_cover, make_sensor_plate,
                         make_logo_plate, logo_origin, servo_solid, horn_solid)

p = Params.tidy()
L = layout(p)
b, s, se = p.board, p.servo, p.sensor

COL = {  # RGBA
    "body": (170, 185, 200, 255), "lid": (240, 150, 60, 255), "plinth": (110, 190, 130, 255),
    "tray": (190, 140, 200, 255), "cover": (230, 80, 80, 255), "hinge_pin": (60, 60, 60, 255),
    "sensor_plate": (120, 170, 220, 255), "logo_plate": (255, 255, 255, 255),
    "pcb": (30, 140, 60, 255), "terminal": (40, 90, 200, 255), "esp": (20, 50, 140, 255),
    "usb": (190, 190, 190, 255), "servo": (40, 60, 150, 255), "horn": (240, 240, 240, 255),
    "hcsr04_pcb": (30, 70, 160, 255), "can": (200, 200, 200, 255), "led": (255, 230, 60, 255), "logo_leds": (255, 230, 60, 255),
}


def electronics(phi):
    """Stand-ins in assembled coordinates. phi = servo crank angle in degrees (0 closed, 90 open)."""
    out = {}
    pcb = blk(L.board_x0, L.board_x1, L.board_y0, L.board_y1, L.pcb_z0, L.pcb_z1)
    out["pcb"] = pcb
    zt = L.pcb_z1
    t = None
    for x0, y0, ln in ((L.board_x0 + 1, L.board_y0 + 6, 10), (L.board_x0 + 1, L.board_y0 + 26, 10),
                       (L.board_x1 - 9, L.board_y1 - 24, 15), (L.board_x1 - 9, L.board_y0 + 4, 20)):
        blkx = blk(x0, x0 + 8, y0, y0 + ln, zt, zt + 10)
        t = blkx if t is None else t + blkx
    out["terminal"] = t
    cx = (L.board_x0 + L.board_x1) / 2
    ey0 = L.board_y0 + 3
    out["esp"] = blk(cx - 9, cx + 9, ey0, ey0 + 22.5, zt + 8, zt + 9.2)
    out["usb"] = blk(cx - 4.5, cx + 4.5, ey0 - 1, ey0 + 7, zt + 9.2 - 0.0, zt + 12.5)
    out["shifter"] = blk(cx - 6.5, cx + 6.5, L.board_y1 - 24, L.board_y1 - 7, zt + 6, zt + 7.2)
    out["servo"] = servo_solid(p, L)
    out["horn"] = horn_solid(p, L, phi)
    # HC-SR04 behind the sensor plate
    pcb_y = L.y_front + se.xducer_h
    out["hcsr04_pcb"] = blk(-se.pcb_l / 2, se.pcb_l / 2, pcb_y, pcb_y + se.pcb_t, L.pod_zc - se.pcb_w / 2, L.pod_zc + se.pcb_w / 2)
    out["can"] = cyly(se.transducer_d / 2, L.y_front, pcb_y, -se.transducer_pitch / 2, L.pod_zc) \
        + cyly(se.transducer_d / 2, L.y_front, pcb_y, se.transducer_pitch / 2, L.pod_zc)
    # two LEDs above the sensor, domes flush with the front face, legs back into the pod
    out["led"] = cyly(p.led_d / 2 - 0.2, L.y_front, L.y_front + p.pod_plate_t + 5, -p.led_pitch / 2, L.pod_zc + L.led_dz) \
        + cyly(p.led_d / 2 - 0.2, L.y_front, L.y_front + p.pod_plate_t + 5, p.led_pitch / 2, L.pod_zc + L.led_dz)
    if p.logo_on:
        zc, yb1 = L.bin_z0 + p.logo_z, L.y_front + p.logo_plate_t + p.logo_bay_d
        led = None
        for i in (-1, 0, 1):
            c = cyly(p.logo_led_d / 2, yb1 - 7.7 + p.logo_led_seat, yb1 + p.logo_led_seat, i * p.logo_led_pitch, zc)
            led = c if led is None else led + c
        out["logo_leds"] = led
    return out


def scene(opened: bool, cutaway: bool) -> dict:
    phi = 80 if opened else 0     # servo angle equals lid angle in the direct drive
    lid = make_lid(p, L)
    if opened:
        lid = lid.rotate(Axis((0, L.hinge_y, L.hinge_z), (1, 0, 0)), -phi)
    parts = {
        "body": make_body(p, L), "lid": lid, "plinth": make_plinth(p, L), "tray": make_tray(p, L),
        "cover": make_cover(p, L), "hinge_pin": make_pin(p, L),
        "sensor_plate": Pos(0, L.y_front + p.pod_plate_t, L.pod_zc) * make_sensor_plate(p, L),
    }
    if p.logo_on:
        parts["logo_plate"] = logo_origin(p, L) * make_logo_plate(p, L)
    parts.update(electronics(phi))
    if cutaway:   # slice through the servo so the mechanism shows (keeps x <= 24)
        cut = blk(24.0, 200, -300, 300, -10, 400)
        for k in ("body", "plinth", "tray", "lid", "cover", "servo"):
            parts[k] = parts[k] - cut
    return parts


def to_trimesh(parts, tmp):
    meshes = {}
    for name, part in parts.items():
        f = tmp / f"{name}.stl"
        export_stl(part, str(f), tolerance=0.02, angular_tolerance=0.2)
        m = trimesh.load(f)
        key = {"shifter": "esp"}.get(name, name)
        m.visual.face_colors = np.tile(COL[key], (len(m.faces), 1))
        meshes[name] = m
    return meshes


def main():
    out = Path(__file__).resolve().parent.parent / "demo"
    out.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp())
    for fname, opened, cut in (("demo_closed", False, False), ("demo_open", True, False), ("demo_open_cutaway", True, True)):
        meshes = to_trimesh(scene(opened, cut), tmp)
        sc = trimesh.Scene(meshes)
        sc.export(str(out / f"{fname}.glb"))
        print(f"{fname}.glb  parts={len(meshes)} bounds={np.round(sc.bounds, 0).tolist()}")
        if fname == "demo_closed":
            merged = trimesh.util.concatenate(list(meshes.values()))
            merged.export(str(out / "demo_closed.stl"))
            print("demo_closed.stl faces", len(merged.faces))


if __name__ == "__main__":
    main()
