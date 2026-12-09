# Auto-DustBin CAD v2 (parametric)

v1 was exported as STL meshes only, so it could not be edited. v2 rebuilds it in Python with [build123d](https://github.com/gumyr/build123d) so every dimension is a named parameter. Final print parts are in `hardware/cad-design/v2/stl/`.

## Status
Revision 3 (push rod) is built and interference-checked, but the push rod jammed on the printed build. A direct-drive hinge is proposed to replace it (not yet modelled or tested). See `LESSONS.md` and `REDESIGN-direct-drive.md`.

Revision 3 summary: Hidden electronics in a base plinth, servo push rod lifting a hinged lid, HC-SR04 and two LEDs in the front, hard stop on the lid, flush outside walls.

## Documents (this folder)
| File | Purpose |
|---|---|
| `DESIGN.md` | The design, numbers, reasons, assembly order, assumptions to test fit |
| `CHANGES.md` | Every change from v1 with the reason |
| `LESSONS.md` | What went wrong, what we found, rules for the next design |
| `REDESIGN-direct-drive.md` | Proposed replacement for the push rod (not yet built or tested) |
| `BOARD.md` | The custom controller board, constraints, blank terminal mapping table |
| `images/` | Board photos and the assembly section drawing |

## Code (`hardware/cad-design/v2/`)
| Path | Purpose |
|---|---|
| `src/params.py` | All dimensions (servo, board, sensor, hinge, enclosure). `Params.tidy()` is the default, `Params.v1()` holds numbers measured from v1 |
| `src/build_parts.py` | Builds the printable parts into `stl/` |
| `src/check_assembly.py` | Interference checks with positive controls, exit code 1 on failure |
| `src/preview_section.py` | Draws the side section to `docs/cad/images/section_closed.png` |
| `src/build_demo.py` | Demo assembly with electronics stand-ins into `demo/` |
| `src/legacy/` | Step 1 recreation of v1 and its validation, kept as proof the method reproduces v1 |
| `stl/` | Print-ready STL, each part in its print orientation |
| `demo/` | `demo_closed.glb`, `demo_open.glb`, `demo_open_cutaway.glb`, `demo_closed.stl` (not for printing) |

## Use
```
cd hardware/cad-design/v2
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python src/build_parts.py       # writes stl/
python src/check_assembly.py    # interference checks
python src/preview_section.py   # section image
python src/build_demo.py        # demo assembly into demo/
```
Change a number in `src/params.py`, rerun the scripts, reprint.

## v1 recreation proof (legacy)
```
python src/legacy/build_v1_recreation.py --v1
python src/legacy/validate_v1_recreation.py
```
| Part | Volume error | Mean surface distance | Max surface distance |
|---|---|---|---|
| Bin body | 0.06 % | 0.002 mm | 0.049 mm |
| Lid | 0.00 % | 0.000 mm | 0.000 mm |
| Electronics box | 0.10 % | 0.001 mm | 0.005 mm |
