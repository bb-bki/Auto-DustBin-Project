# Auto-DustBin CAD

The CAD is parametric Python ([build123d](https://github.com/gumyr/build123d)), so every dimension is a named parameter. v1 was STL meshes only. v2 rebuilt it as code (push rod). v3 replaces the push rod with a direct-drive hinge.

## Status
| Version | State |
|---|---|
| v1 | Meshes only. Reference |
| v2 (push rod) | Built and checked, but the rod jammed on the printed build. Superseded |
| v3 (direct drive) | Modelled and interference-checked (lid swept 0 to 88 degrees, with controls). Test print in progress. Not yet shown to work. See `PRINT-TEST-v3.md` |

## Documents (this folder)
| File | Purpose |
|---|---|
| `DESIGN-v3.md` | Current design: how it works, parts, numbers, assembly, risks |
| `PRINT-TEST-v3.md` | What to check on the test print, results table, and when to print plate 2 |
| `LESSONS.md` | What went wrong with v2, what we found, rules for new designs |
| `REDESIGN-direct-drive.md` | The plan and reasons behind v3, with an as-built section |
| `CHANGES.md` | Every change from v1 with the reason (revision 4 is v3) |
| `DESIGN.md` | v2 design. Still valid for the shell, sensor pod, LEDs and logo. Its push rod parts are superseded |
| `BOARD.md` | The custom controller board, constraints, blank terminal mapping table |
| `images/` | Board photos, `section_closed.png` (v2) and `section_v3_direct_drive.png` (v3) |

## Code
| Path | Purpose |
|---|---|
| `hardware/cad-design/v3/` | Current. `src/params.py`, `build_parts.py`, `check_assembly.py`, `preview_section.py`, `build_demo.py`, `stl/`, `demo/`. See its README |
| `hardware/cad-design/v2/` | Push rod version, plus `src/legacy/` (v1 recreation proof). See its README |

## Use (v3)
```
cd hardware/cad-design/v3
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python src/build_parts.py       # writes stl/
python src/check_assembly.py    # interference checks and controls
python src/preview_section.py   # section drawing
python src/build_demo.py        # demo assembly into demo/
```
Change a number in `src/params.py`, rerun, reprint. `stl/bin.3mf` is a slicer project with the two build plates. It does not update itself when the STLs change, so rebuild the plates after changing parameters.

## v1 recreation proof (v2 legacy folder)
The v2 code reproduced v1 within these errors, which is why the parametric method is trusted for geometry:
| Part | Volume error | Mean surface distance | Max surface distance |
|---|---|---|---|
| Bin body | 0.06 % | 0.002 mm | 0.049 mm |
| Lid | 0.00 % | 0.000 mm | 0.000 mm |
| Electronics box | 0.10 % | 0.001 mm | 0.005 mm |

Matching the model is not the same as working when printed. The v2 push rod passed every check and still jammed. That is why v3 has a coupon test first.
