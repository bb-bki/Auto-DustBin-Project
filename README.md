# Auto-DustBin

A hands-free smart bin. An ultrasonic sensor sees a hand, a servo lifts the lid, two LEDs show the state. Electronics are hidden in the base, the bin looks like one clean block.

**Current status (9 Dec 2026):** the v2 push rod mechanism jammed on the printed build. It is replaced by a v3 direct-drive hinge (the servo shaft is the lid hinge). The first v3 test print (16 Dec) showed the lid arm works but the servo did not fit, because the CAD servo dimensions were guesses. v3.1 uses measured servo dimensions and is ready to print, coupon first. See `docs/cad/PRINT-TEST-v3.md`.

## Where things are
| Path | What it is |
|---|---|
| `hardware/cad-design/v3/` | Current CAD (direct drive, v3.1). Python build123d, STLs, and ready to slice plate files in `plates/` |
| `hardware/cad-design/v2/` | Push rod CAD. Kept for reference, superseded by v3 |
| `hardware/cad-design/v1/`, `prototypes/` | First meshes (STL only) |
| `docs/cad/` | Design, changes, lessons, test checklists. Start with `docs/cad/README.md` |
| `firmware/final/` | Current ESP32-C3 firmware (PlatformIO). `firmware/PoC/` is the proof of concept |
| `hardware/pin_connections.md`, `hardware/schematic.png` | Wiring |
| `docs/test-results.md` | Lab test sheet for the firmware behaviour |
| `Research.md` | Sensor and servo background |
| `reveal/` | Product film (Remotion) and slide deck. Both still show the v2 push rod |

## Read first
1. `docs/cad/LESSONS.md` for what went wrong and why we changed the design.
2. `docs/cad/DESIGN-v3.md` for the current design and assembly.
3. `docs/cad/PRINT-TEST-v3.md` for what to print and check next, and `docs/cad/SERVO-MEASUREMENTS.md` for the servo and horn numbers.

## Branches
| Branch | Purpose |
|---|---|
| `dev` | Integration branch. Push changes here via a pull request |
| `feat-cad-v3` | v3 direct-drive CAD and docs |
| `feat-kangalife-reveal` | Film, deck, mistakes and findings write-up |
| `fix/esp32-servo-firmware` | Firmware that supports positional and continuous servos, a serial tuning console, and `firmware/servo_test/`. Not merged yet and not updated for v3 |

## Known open items
- The horn dimensions in `params.py` are estimates, and the servo cable exit position is unchecked.
- v3.1 coupon not yet printed. Print `plates/plate1_coupon_test.3mf` first and do not print the body until it passes. Measure the horn first.
- Firmware has not been updated for the direct-drive lid (needs 0 to 88 degrees, or timed moves into the stops for a continuous servo).
- Lid stops opening about 30 s after start-up. Needs a serial log (`SENSOR FAULT`, uptime, reset reason).
- Assembly guide PDF, deck and film still describe the push rod.
