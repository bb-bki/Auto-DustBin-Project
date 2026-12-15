"""Write ready to slice plate files (3MF) from stl/ into plates/. Positions are for a 256 x 256 mm bed:
move parts around in your slicer if your bed is smaller. Run build_parts.py first."""
from pathlib import Path
import trimesh

root = Path(__file__).resolve().parent.parent
PLATES = {
    "plate1_coupon_test": [("coupon_body", 0, 0), ("coupon_lid", 40, 0)],
    "plate2_lid_and_tray": [("lid", 0, 0), ("base_tray", 100, 0)],
    "plate3_body_plinth_small_parts": [("dustbin_body", 0, 0), ("plinth", 100, 0), ("servo_cover", 0, -80),
                                       ("hinge_pin", 30, -80), ("sensor_plate", 60, -80), ("logo_plate", 120, -80)],
}
out = root / "plates"
out.mkdir(exist_ok=True)
for name, items in PLATES.items():
    sc = trimesh.Scene()
    for part, dx, dy in items:
        m = trimesh.load(root / "stl" / f"{part}.stl")
        m.apply_translation([dx - m.bounds[0][0], dy - m.bounds[0][1], -m.bounds[0][2]])
        sc.add_geometry(m, node_name=part, geom_name=part)
    b = sc.bounds
    sc.apply_translation([128 - (b[0][0] + b[1][0]) / 2, 128 - (b[0][1] + b[1][1]) / 2, 0])
    (out / f"{name}.3mf").write_bytes(sc.export(file_type="3mf"))
    print(name, [i[0] for i in items], sc.bounds.round(0).tolist())
