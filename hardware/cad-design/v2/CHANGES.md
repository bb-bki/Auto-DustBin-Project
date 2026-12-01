# v1 to v2 changes (STEP 1: recreation with tidy-ups)

## What v1 actually contained (measured from the STL files)
| Item | Measured in v1 | What it appears to be |
|---|---|---|
| `dustbin_container.stl` body | 80 x 100 x 120 mm, open top, walls 4 mm (X) / 5 mm (Y), floor 4.5 mm | The bin |
| Side window, +X wall | 45.4 x 24.1 mm at z 89 to 113 | HC-SR04 mount (board is 45 x 20 mm) |
| Two round holes, +X wall | 6 mm dia, 12 mm apart, z 106 | Red and green LEDs (GPIO 6 and 8 in firmware) |
| Oval hole, +Y wall | 15 x 12 mm at z 111 | Cable port |
| Second solid in the same STL | 25 x 52 x 71 mm open box, walls 2 / 1 mm, floor 1 mm, sitting 25 mm beside the bin | Electronics box |
| `dustbin_lid.stl` | 90 x 102 x 6 mm flat slab | Lid |

Items marked "appears to be" are inferred from size and firmware pin use. Confirm them.

## Changes
| # | Change | v1 | v2 | Reason |
|---|---|---|---|---|
| 1 | Whole model parametric | Mesh only | build123d script, one named value per dimension | Mesh could not be edited. Needed so servo, board and sensor dimensions can change without remodelling. |
| 2 | Wall thickness | 4 mm (X), 5 mm (Y) | 4 mm all round | One value is easier to print and tune. 5 mm on two sides had no structural reason. |
| 3 | Floor thickness | 4.5 mm | 4 mm | Matches wall thickness, rounder number. |
| 4 | Outer vertical edges | Sharp | 3 mm fillet | Cleaner look (the goal is a clean, hidden-electronics bin), and sharp corners lift and crack on prints. |
| 5 | Side window | 45.4 x 24.1 | 45 x 24 | Rounded to clean values. The HC-SR04 board is 45 x 20 mm so it still fits. Window position unchanged. |
| 6 | LED and port sizes and positions | Measured | Kept (z 106.1 rounded to 106) | No reason to change in a recreation. |
| 7 | Lid size | 90 x 102 (5 mm overhang in X, 1 mm in Y) | 84 x 104 (2 mm overhang all round) | v1 overhang was uneven and 5 mm sticks out far. Even overhang looks cleaner. |
| 8 | Lid locating lip | None | 2 mm lip, 0.3 mm clearance, fits inside the bin | v1 lid just sat on top and could slide off. The lip locates it. Lip faces up in print orientation so no supports are needed. |
| 9 | Electronics box inner size | 21 x 50 mm | 52 x 72 mm (board 50 x 70 plus 1 mm each side) | The v1 interior (21 x 50) could not hold the actual custom board (70 x 50 x 24 mm, see `BOARD.md`). Derived from the board parameters so it follows the board. |
| 10 | Electronics box walls | 2 / 1 mm, floor 1 mm | 2 mm all round, floor 2 mm | 1 mm walls are fragile in print. |
| 11 | Part placement | Parts scattered on one plane (lid 250 mm away) | Each part at origin, flat on the bed | Ready to slice. |
| 12 | Parameters added for later | None | `Board` (custom 70 x 50 x 24 mm perfboard, from your photos), `Servo` (SG90), `Sensor` (HC-SR04), `Hinge` | You asked for servo and board parameters. Defined now, used in STEP 2. Board is documented in `BOARD.md` with reference photos in `reference/`. |
| 13 | Electronics out of the bin | Box sat beside the bin, sensor and LEDs in the bin wall | Not yet changed | Needs the STEP 2 redesign. The legacy box is kept only so v1 can be recreated. |

## Open items to verify
- PCB thickness, underside protrusion (about 5 mm of the 24 mm) and jumper lead reach are still estimates (marked `(est)` in `params.py`). Measure and update.
- Terminal mapping is a blank table in `BOARD.md` for someone else to fill in.

## Validation
`validate_v1.py` rebuilds v1 from the v1 preset and compares surfaces. Worst case deviation is 0.05 mm, volumes within 0.1 %. This shows the script faithfully reproduces v1, so the tidy changes above are the only differences.

## STEP 2 (built): hidden electronics, hinge, servo push rod, front sensor
Full design, numbers and reasons are in `DESIGN_STEP2.md`. Summary of what changed from the STEP 1 model and why:

| # | Change | Reason |
|---|---|---|
| 14 | New base plinth, 86 x 124 x 35 mm, under the bin | You chose a slightly wider plinth. The custom board (70 x 50 mm) plus its jumper leads needs about 80 mm of interior width, which the 72 mm bin interior cannot give. All electronics now live here, so nothing electronic is inside the bin. |
| 15 | Removable base tray carries board standoffs and the servo wall | Electronics stay hidden but can still be serviced: open lid, pull the rod up, undo four screws, tray comes out with everything mounted. |
| 16 | SG90 mounted on its side behind a partition, crank pin driving a slot in the rod foot | Fits the 27 mm tall plinth. A 0 to 90 degree servo turn gives a 16 mm rod stroke, matching the 0 to 90 degree range in `Research.md`. |
| 17 | 3 mm push rod runs up a channel in a rear spine and lifts the lid from below | The stick mechanism you asked for. The spine hides the rod and carries the hinge, so the rod is invisible from outside. |
| 18 | Pin hinge on the rear spine (lid, body, lid knuckles, 3 mm pin) | Lid opens about its back edge. The rod pushes 7.2 mm in front of the hinge axis. Measured reach is 78 degrees. |
| 19 | HC-SR04 moved to a front pod near the top, with a wiring channel down a front rib into the plinth | Sensor on the front as you wanted, with no electronics or wires inside the bin. |
| 20 | v1 side window, LED holes and cable port removed from the bin | They were for electronics inside the bin. The bin shell is now plain. |
| 21 | LED holes, USB-C slot and power cable port moved to the plinth | They sit at the electronics level. USB-C slot is on the front wall so the controller can be reprogrammed. |
| 22 | Four M3 screws fix the bin to the plinth from inside the bin floor | Simple and strong. |
| 23 | Interference checks (`check_step2.py`) | Proves board, servo, rod stroke and lid swing do not collide, and that the check itself works (positive controls). |

Open items: see the "Assumptions to test fit" list in `DESIGN_STEP2.md`.
