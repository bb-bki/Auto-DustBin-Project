# Auto-DustBin CAD v2 (parametric)

v1 was exported as STL meshes only, so it could not be edited. v2 rebuilds it in
Python with [build123d](https://github.com/gumyr/build123d) so every dimension is a named parameter.

## Status
- **STEP 1 (done): parametric recreation of v1 with tidy-ups.** Body, lid, legacy electronics box.
- **STEP 2 (built, needs test fit): redesign.** Wider base plinth holds the board and servo, servo push rod lifts the lid from below, rear hinge, HC-SR04 in a front pod with its wiring routed into the plinth. Nothing electronic is inside the bin. See `DESIGN_STEP2.md`.

## Files
| File | Purpose |
|---|---|
| `params.py` | All dimensions. `Params.tidy()` is the v2 default, `Params.v1()` holds the numbers measured from v1. |
| `build_v2.py` | Builds the parts and writes STL. |
| `validate_v1.py` | Proves the pipeline reproduces v1 (uses the `--v1` preset). |
| `stl/` | Print-ready STL from the tidy preset. Each part sits at the origin, flat on the bed. |
| `build_step2.py` | Builds the STEP 2 parts into `stl_step2/`. |
| `check_step2.py` | Interference checks for STEP 2 (27 checks plus positive controls). |
| `preview_step2.py` | Draws a side section of the assembly to `reference/step2_section.png`. |
| `DESIGN_STEP2.md` | STEP 2 design, numbers, reasons, assumptions to test fit. |
| `stl_step2/` | Print-ready STL for STEP 2, each in its print orientation. |
| `stl_v1check/` | v1-faithful rebuild, used only by the validation script. |
| `CHANGES.md` | Every change from v1 and the reason for it. |
| `BOARD.md` | The custom controller board: dimensions, layout, constraints for the enclosure. |
| `reference/` | Photos of the board (side, underside, top). |

## Use
```
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python build_v2.py              # writes stl/
python build_v2.py --v1         # writes stl_v1check/
python validate_v1.py           # compares stl_v1check/ to ../v1/
python build_step2.py           # writes stl_step2/
python check_step2.py           # interference checks, exit code 1 on failure
python preview_step2.py         # side section image
```
Change a number in `params.py`, rerun `build_v2.py`, reprint.

## Validation result (v1-faithful preset vs original v1 STL)
| Part | Volume error | Mean surface distance | Max surface distance |
|---|---|---|---|
| Bin body | 0.06 % | 0.002 mm | 0.049 mm |
| Lid | 0.00 % | 0.000 mm | 0.000 mm |
| Electronics box | 0.10 % | 0.001 mm | 0.005 mm |

Print orientation: body upright, lid plate down (locating lip faces up), box upright.
