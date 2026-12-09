# Final design: hidden electronics, flush shell, hinge, servo push rod, front sensor

> **Status, 9 December 2026:** the push rod mechanism described below jammed on the printed build and is being replaced by a direct-drive hinge. See `LESSONS.md` for what went wrong and `DESIGN-v3.md` for the replacement (modelled and checked, test print in progress). The rest of this file (flush shell, sensor pod, LEDs, logo, hinge, stop) still applies unless the redesign says otherwise.


Goal: nothing electronic inside the bin, everything hidden so it looks clean, a lid hinge, a servo that pushes the lid up from below with a stick, the distance sensor and indicator LEDs built into the front with their wiring routed to the bottom compartment, a hard stop on the lid, and one flush outside surface.

Built by `src/build_parts.py`, checked by `src/check_assembly.py`. Every number comes from `src/params.py`. Print-ready STL files are in `hardware/cad-design/v2/stl/`. Side section: `images/section_closed.png`.

## Parts
| Part | Size (mm) | Print pose | Notes |
|---|---|---|---|
| `plinth` | 86 x 126.8 x 32 (35 assembled) | Upside down, top plate on the bed | Hollow shell, open at the bottom. Closed on all sides (USB-C slot and power port removed). |
| `base_tray` | 86 x 126.8 x 30 | Flat | Plate, 4 board standoffs, servo wall. Everything electronic mounts to it. |
| `dustbin_body` | 86 x 126.8 x 126 | Upright | One flush outer block with a 72 x 92 x 116 mm cavity, sensor pod, conduit, rod channel, two hinge knuckles, lid stop faces, logo rebate and LED bay. |
| `lid` | 86 x 132.8 x 8 | Plate down, lip and knuckles up | Flush with the body. Four knuckles (two per hinge) and two stop lugs behind the hinge. |
| `push_rod` | 26 x 150 x 3 | Lying flat | square 3 x 3 mm rod, 141.5 mm long, slotted foot. |
| `hinge_pin` | 3 x 24, print two | Lying flat | Or cut two 24 mm lengths of 3 mm filament or rod. |
| `logo_plate` | 76 x 24 x 2 | Engraved face up | White or natural PLA so the logo glows. Glue into the rebate. |
| `sensor_plate` | 50.2 x 36.2 x 2 | Flat | Front plate: two 16.4 mm sensor holes and two 6 mm LED holes. |

## Demo model
`hardware/cad-design/v2/demo/` holds the whole assembly in place. The GLB files are coloured per part (open in any 3D viewer, Blender, Windows 3D Viewer). Electronics are simple stand-ins sized from `params.py`, not real models. `demo_open.glb` shows the lid at 80 degrees with the servo at 68 degrees and the rod raised to match. `demo_open_cutaway.glb` also removes the right half of the shells so the board, servo and rod show. `demo_closed.stl` merges everything into one mesh and is for viewing only. Rebuild with `python src/build_demo.py`.

## How it works
1. The HC-SR04 sees a hand at the front. The controller (on the tray, in the plinth) turns the SG90 from 0 to 90 degrees.
2. The servo lies on its side, shaft pointing back. A horn with a 16 mm crank pin drives a horizontal slot in the foot of the rod (crank and slider). The rod only moves up and down, so the pin slides sideways in the slot while lifting the foot 16 mm.
3. The rod runs up a 3.4 mm square channel in the rear wall and its top touches the underside of the lid 7.2 mm in front of the hinge axis.
4. The lid hinges about its back edge. When the servo returns to 0 the rod drops and the lid closes under its own weight.
5. Hard stop: at 88 degrees the flat face of each lid lug lands on a matching face in the body. The servo cannot push the lid further, and neither can a hand.

Measured by `check_assembly.py`: at servo 90 degrees the rod reaches a lid angle of 86 degrees, just under the 88 degree stop. Servo angle needed to hold the lid at 60, 70 and 80 degrees is 27, 40 and 68 degrees.

## Flush outside
The bin, plinth, tray and lid share one outline of 86 x 126.8 mm with 3 mm rounded vertical corners, so the sides run straight from the floor to the lid. The cavity is unchanged (72 x 92 x 116 mm), so extra wall material fills the space between the cavity and the outline. The rear wall is thick because it carries the rod channel and hinge, and the front wall is thick because it holds the sensor pod and conduit.

Print note: the body is about 506 cm3 of material if solid. Print it at 10 to 15 percent infill with 3 or 4 perimeters. The lid is about 77 cm3.

## Sensor pod with LEDs
The pod is recessed into the front wall, with a 2 mm rebate so the front plate sits level with the outside face.
- Two 16.4 mm holes, 26 mm apart, hold the HC-SR04 transducers.
- Two 6 mm LED holes, 12 mm apart, sit 16.2 mm above the sensor centre. The pod is 11 mm taller than the sensor board to make room.
- One 12 x 5 mm conduit leaves the bottom of the pod, runs down the front wall and through the plinth top plate. The sensor wires (4) and both LED pairs (4) share it.
- The old LED holes on the plinth front are removed.

## Dimensions and why
| Decision | Value | Reason |
|---|---|---|
| Footprint | 86 x 126.8 mm, 35 mm plinth, 155 mm to the rim | Board is 50 wide and its jumper leads add about 28 mm across, so the plinth interior must be about 80 mm wide. 43 mm each side of centre is that plus walls. Depth holds the pod, the cavity, the rod wall and the hinge. |
| Plinth height | 35 mm | Board 24 mm + 1 mm gap + 2 mm top clearance + 3 mm tray + 5 mm top plate. |
| Board orientation | 70 mm edge front to back, leads run sideways, USB-C faces front | Leads leave the long edges, so this puts them along the 80 mm wide direction. USB-C faces front so there is a slot to reprogram it. |
| Board standoffs | 4, 6 mm tall, 2.1 mm pilot for M2.5 screws | Underside protrudes about 5 mm, plus 1 mm gap. Holes are 2.5 mm so M3 does not fit. |
| Tray screws | 4 M3 at the rear half and the sides | Leads fill the board zone, so front corner screws would hit them. |
| Servo | SG90 on its side, tabs screwed to a partition wall | Fits the 27 mm interior. The servo inserts from the front with the tray out. |
| Crank radius and stroke | 16 mm | The foot must stay under the plinth ceiling. Clearance at full stroke is 0.5 mm (foot top 29.5 mm vs ceiling 30 mm). |
| Rod | 3 mm dia, 3.4 mm channel | Printable and stiff, guided along its whole length. |
| Push point | 7.2 mm in front of the hinge | Close to the hinge so a 16 mm stroke opens the lid a long way. |
| Hinge | Two hinges at x = +/-29 mm, each 3 knuckles (lid, body, lid), 6 mm barrels, 3 mm pin, 0.4 mm clearance | Barrels equal the lid thickness so they stay flush. Mounted at the rear so it hides behind the lid edge. |
| Lid | 86 x 132.8 x 6 mm plate plus 2 mm lip, 0.3 mm gap | Flush with the body. Lip locates it on the cavity. |
| Lid stop | 88 degrees, face to face | Rod reach is 86 degrees at servo 90, so the stop is a safety limit, not a working limit. |
| Bin to plinth | 4 M3 screws from inside the bin floor | Simple and strong. |

## Service and assembly order
1. Print all parts. Solder the 4 sensor wires and the LED wires (no headers, to save depth), push the plate into the pod rebate.
2. Feed all wires down the conduit into the plinth.
3. Servo: screw the tabs to the partition, fit the horn pointing toward +X at servo 0 degrees.
4. Board: fit onto the four standoffs, connect the terminals.
5. Rod: thread it up from below through the plinth top plate and rear wall, engage the foot over the horn pin (M2 screw through the horn hole at 16 mm radius, head behind the foot).
6. Slide the tray into the plinth and fix with 4 screws. Fix the bin to the plinth. Fit the lid with the hinge pin.

To service: open the lid, pull the rod up and out, undo the 4 tray screws.

## Checks (`check_assembly.py`)
All pass (exit code 0): board, leads and servo clear of plinth and tray; horn sweep clear; rod clear of body, plinth, tray, servo and lid both closed and fully up; hinge pin sits in its holes; sensor plate fits its rebate; body, tray and plinth do not overlap; lid clear of the body at 0 to 88 degrees (checked at 10, 20, 30, 45, 60, 70, 80, 85, 87.5 and 88). Positive controls prove the test detects overlaps: the board underside against the standoffs, the raised rod against the lid, and the lid forced to 91 and 96 degrees against the stop all must (and do) collide.

Tightest clearances: foot top 0.5 mm under the ceiling at full stroke, lowest solder joint 4.0 mm above the tray top.

## Firmware note
`firmware/final/src/main.cpp` opens the lid with `servo.write(104)`. With this crank that swings the pin outside the foot slot and would jam it. Use 90 degrees or less (80 degrees of lid needs about 68). Not changed yet.

## Lid weight and servo torque (estimate)
Lid is about 77 cm3, about 95 g solid PLA. Holding it needs about 7.9 N at the 7.2 mm push point. An SG90 (1.8 kg cm stall at 4.8 V) gives about 11 N at the 16 mm crank, so only about 1.4 times margin at 100 percent infill. Print the lid at 15 to 20 percent infill (about 40 g, over 3 times margin) and keep the rod channel clean.

## Assumptions to test fit (marked est in params.py)
- SG90 tab geometry: tab to shaft-end face 6.8 mm, tab hole pitch 27.5 mm, horn thickness 1.5 mm. Print the tray first and test the servo and horn.
- USB-C centre 11 mm above the PCB top. Check the slot lines up with the connector.
- Jumper lead reach (11 mm left, 17 mm right) and board position.
- HC-SR04 transducer height 12 mm, 4 mm wire space in the pod, LED height and 6 mm LED size (5 mm LEDs with bezels also fit).
- 0.4 mm clearances (rod channel, hinge, slot) suit a typical FDM printer. Adjust in `params.py`.
- A thin square 3 x 3 mm rod prints best lying down. If it flexes, use 3 mm steel or carbon rod and print the foot only.

## Not done yet
- Terminal mapping on the board (blank table in `BOARD.md`).
- Power supply and how the 5 V cable is dressed.
- Firmware angle change.


## Revision 3 summary
Second hinge so the lid cannot sway, lead-in chamfer on the lid lip, USB-C slot and rear cable port removed (flags in `params.py`), and a lit KangaLife logo with a bay for three 5 mm LEDs. See rows 32 to 37 in `CHANGES.md`. All interference checks pass (exit code 0), including the new logo and hinge checks.
