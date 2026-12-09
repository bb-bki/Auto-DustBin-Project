# Auto-DustBin

A hands-free smart bin. An ultrasonic sensor sees a hand, a servo lifts the lid, two LEDs show the state. Electronics are hidden in the base, the bin looks like one clean block.

**Current status (9 Dec 2026):** the v2 push rod mechanism jammed on the printed build. It is replaced by a v3 direct-drive hinge (the servo shaft is the lid hinge). v3 is modelled and interference-checked, and the first test print is in progress. See `docs/cad/PRINT-TEST-v3.md`.

## Where things are
| Path | What it is |
|---|---|
| `hardware/cad-design/v3/` | Current CAD (direct drive). Python build123d, STLs, `bin.3mf` with the two build plates |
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
3. `docs/cad/PRINT-TEST-v3.md` for what to check on the test print and when to print the rest.

## Branches
| Branch | Purpose |
|---|---|
| `dev` | Integration branch. Push changes here via a pull request |
| `feat-cad-v3` | v3 direct-drive CAD and docs |
| `feat-kangalife-reveal` | Film, deck, mistakes and findings write-up |
| `fix/esp32-servo-firmware` | Firmware that supports positional and continuous servos, a serial tuning console, and `firmware/servo_test/`. Not merged yet and not updated for v3 |

## Known open items
- Test print not yet checked. Plate 2 (body, plinth, cover) is not to be printed until it passes.
- Firmware has not been updated for the direct-drive lid (needs 0 to 88 degrees, or timed moves into the stops for a continuous servo).
- Lid stops opening about 30 s after start-up. Needs a serial log (`SENSOR FAULT`, uptime, reset reason).
- Assembly guide PDF, deck and film still describe the push rod.
