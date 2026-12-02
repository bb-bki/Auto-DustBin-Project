"""Check the v1-faithful rebuild (_out/v1_exact/) against the original v1 STLs.
Run build_v1_recreation.py --v1 first. Reports volume error and surface distance."""
from pathlib import Path
import numpy as np
import trimesh

here = Path(__file__).resolve().parent
v1dir = here.parents[2] / "v1"

def load_aligned(path):
    m = trimesh.load(path)
    m.apply_translation(-m.bounds[0])      # compare shape, not position
    return m

def pair(v1_mesh, new_path):
    a, b = v1_mesh, load_aligned(new_path)
    pts_a, _ = trimesh.sample.sample_surface(a, 20000)
    pts_b, _ = trimesh.sample.sample_surface(b, 20000)
    d_ab = trimesh.proximity.closest_point(b, pts_a)[1]
    d_ba = trimesh.proximity.closest_point(a, pts_b)[1]
    d = np.concatenate([d_ab, d_ba])
    return a.volume, b.volume, d.mean(), np.percentile(d, 99), d.max()

v1 = trimesh.load(v1dir / "dustbin_container.stl")
body, box = sorted(v1.split(only_watertight=False), key=lambda p: -len(p.faces))
for m in (body, box):
    m.apply_translation(-m.bounds[0])
lid = load_aligned(v1dir / "dustbin_lid.stl")

print(f"{'part':24s}{'v1 vol':>10s}{'new vol':>10s}{'err %':>8s}{'mean d':>8s}{'p99 d':>8s}{'max d':>8s}")
for name, ref, f in (("dustbin_body", body, "dustbin_body.stl"),
                     ("dustbin_lid", lid, "dustbin_lid.stl"),
                     ("electronics_box_legacy", box, "electronics_box_legacy.stl")):
    va, vb, mean, p99, mx = pair(ref, here / "_out" / "v1_exact" / f)
    print(f"{name:24s}{va:10.0f}{vb:10.0f}{100*(vb-va)/va:8.2f}{mean:8.3f}{p99:8.3f}{mx:8.3f}")
