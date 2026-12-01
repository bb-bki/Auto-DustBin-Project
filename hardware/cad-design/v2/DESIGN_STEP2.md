# STEP 2 design: hidden electronics, hinge, servo push rod, front sensor

Goal (from you): nothing electronic inside the bin, everything hidden so it looks clean, a lid hinge, a servo that pushes the lid up from the bottom with a stick, and the distance sensor built into the front with its wiring routed to the bottom compartment. You chose a slightly wider base plinth.

Built by `build_step2.py`, checked by `check_step2.py`, all numbers come from `params.py`. Parts are exported in print orientation to `stl_step2/`. Side section: `reference/step2_section.png`.

## Parts
| Part | Size (mm) | Print pose | Notes |
|---|---|---|---|
| `plinth` | 86 x 124 x 32 (35 assembled) | Upside down, top plate on the bed | Hollow shell, open at the bottom. USB-C slot, LED holes, power port. |
| `base_tray` | 86 x 124 x 30 | Flat | Plate + 4 board standoffs + servo wall. Everything electronic mounts to it. |
| `dustbin_body` | 80 x 132 x 126 | Upright | Bin shell + rear spine (rod channel, hinge knuckle) + front rib + sensor pod. Cavity is empty. |
| `lid` | 84 x 118 x 8 | Plate down, lip and knuckles up | Two hinge knuckles, notch for the body knuckle. |
| `push_rod` | 26 x 150 x 3 | Lying flat | 3 mm rod, 141.5 mm long, with a slotted foot. |
| `hinge_pin` | 3 x 34 | Lying flat | Or cut 34 mm of 3 mm filament or rod. |
| `sensor_plate` | 50 x 25 x 4 | Flat | Front plate of the sensor pod with two 16.4 mm holes. |

## How it works
1. The HC-SR04 sees a hand at the front. The controller (on the tray, in the plinth) turns the SG90 from 0 to 90 degrees.
2. The servo lies on its side, shaft pointing back. A horn with a 16 mm crank pin drives a horizontal slot in the foot of the rod (crank and slider). The rod can only move up and down, so the pin slides sideways in the slot while lifting the foot 16 mm.
3. The rod runs up a 3.4 mm channel through the plinth top plate and the rear spine, and its top touches the underside of the lid 7.2 mm in front of the hinge axis.
4. The lid hinges about its back edge. When the servo returns to 0 the rod drops and the lid closes under its own weight.

Measured by `check_step2.py`: the fully raised rod can reach the lid up to 78 degrees. At 78 degrees the lid is nearly upright, so the opening is plenty for waste.

## Dimensions and why
| Decision | Value | Reason |
|---|---|---|
| Plinth footprint | 86 x 124 mm, 35 mm tall | Board is 50 wide and its jumper leads add about 28 mm across, so the interior must be about 80 mm wide. Depth holds the 70 mm board plus the servo zone. Sticks out 3 mm past the spine and rib so it reads as a deliberate base. Height is board 24 mm + 1 mm gap + 2 mm top clearance + 3 mm tray + 5 mm top plate. |
| Board orientation | 70 mm edge front to back, leads run sideways, USB-C faces front | Leads leave the long edges, so this puts them along the 80 mm wide direction. USB-C faces the front so there is a slot to reprogram it. |
| Board standoffs | 4, 6 mm tall, 2.1 mm pilot for M2.5 screws | Underside protrudes about 5 mm, plus 1 mm gap. Holes are 2.5 mm so M3 does not fit. |
| Tray screws | 4 M3, all in the rear half | The leads fill the sides in the board zone, so front corner screws would hit them. A rear half placement keeps clear. |
| Servo | SG90 on its side, tabs screwed to a partition wall | Fits the 27 mm interior height. A tab screw wall is stiffer than a pocket and the servo can be inserted from the front with the tray out. |
| Crank radius and stroke | 16 mm | Ceiling limit: the foot must stay under the plinth ceiling. Clearance at full stroke is 0.5 mm. |
| Servo angle | 0 closed, 90 open | One quarter turn of the crank, matching `Research.md`. |
| Rod | 3 mm dia, 3.4 mm channel | Printable and stiff enough as it is guided along its whole length. |
| Push point | 7.2 mm in front of the hinge | Close to the hinge so a 16 mm stroke opens the lid a long way. |
| Hinge | 3 knuckles (lid, body, lid), 6 mm barrels, 3 mm pin, 0.4 mm clearance | Barrels equal the lid thickness so they stay flush. Rear mounting hides it behind the spine. |
| Lid | 84 x 118 x 6 mm plate, 2 mm lip, 0.3 mm gap | Even 2 mm overhang, lip locates it on the bin. |
| Sensor pod | 50 x 25 mm, 17.6 mm deep, 20 mm below the rim | The HC-SR04 is 45 x 20 mm with 12 mm tall transducers, so a shallow pod on the upper front keeps it hand height and outside the bin. Front plate holds the transducers 26 mm apart. |
| Sensor wiring | 10 x 4 mm channel in a 14 x 8 mm front rib, through the plinth top plate | Hides the wires and takes them straight to the plinth. |
| LEDs, power port, USB slot | LED pair on the plinth front, oval power port at the rear, USB-C slot at the front | Moved from the bin wall so the bin has no holes and the electronics holes sit at electronics level. |
| Bin to plinth | 4 M3 screws from inside the bin floor | Simple and strong. |

## Service and assembly order
1. Print all parts. Fit the sensor on its plate, solder the 4 wires (no header, to save depth) and push the plate into the pod.
2. Servo: screw the tabs to the partition with two small screws, fit the horn pointing toward +X at servo 0 degrees.
3. Board: fit onto the four standoffs, plug in the jumper leads.
4. Rod: from below, thread the rod up through the plinth top plate and spine, engage the foot over the horn pin. Pin is an M2 screw through the horn hole at 16 mm radius, going through the foot slot, with its head in the 2.6 mm gap behind the foot.
5. Slide the tray into the plinth and fix with 4 screws. Fix the bin to the plinth. Fit the lid with the hinge pin.

To service: open the lid, pull the rod up and out, undo the 4 tray screws.

## Checks (check_step2.py)
27 checks, all passing: board and leads clear of plinth, tray and servo; servo clear of everything; horn sweep clear; rod clear of body, plinth, tray and servo both closed and fully up; lid clear of the body at 0, 10, 20, 30, 45, 60 and 66 degrees; hinge pin sits in its holes. Two positive controls prove the intersection test really detects overlaps. Tightest clearances: foot top 0.5 mm under the ceiling at full stroke, lowest solder joint 1 mm above the tray.

## Firmware note
`firmware/final/src/main.cpp` opens the lid with `servo.write(104)`. With this crank, 104 degrees swings the pin outside the foot slot and would jam it. Use 90 degrees (`Research.md` also says 90).

## Lid weight and servo torque (estimate)
Lid is about 70 cm3, so about 88 g solid PLA. Its centre of mass is about 57 mm from the hinge, so holding it needs about 0.049 N m, or about 6.8 N at the 7.2 mm push point. An SG90 (1.8 kg cm stall at 4.8 V) gives about 11 N at the 16 mm crank, so only about 1.6 times margin at 100 percent infill. Print the lid at 15 to 20 percent infill (about 40 g, over 3 times margin) and keep the rod channel clean.

## Assumptions to test fit (all marked est in params.py)
- SG90 tab geometry: tab to shaft-end face 6.8 mm, tab hole pitch 27.5 mm, horn thickness 1.5 mm. Print only the tray and test the servo and horn first.
- USB-C centre 11 mm above the PCB top. Check the slot lines up with the connector.
- Jumper lead reach (11 mm left, 17 mm right) and the board position inside the plinth.
- Transducer height 12 mm and 4 mm wire space in the pod.
- 0.4 mm clearances (rod channel, hinge, slot) are for a typical FDM printer. Loosen or tighten in `params.py`.
- A thin 3 mm rod prints best lying down. If it flexes, use a 3 mm steel or carbon rod and print the foot only.

## Not done yet
- Terminal mapping on the board (blank table in `BOARD.md`).
- Power supply and how the 5 V cable is dressed.
- Decorative touches (the plinth reveal is plain). Tell me if you want chamfers, a flush access panel instead of the tray, or a different pod shape.
