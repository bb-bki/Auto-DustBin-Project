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
| 12 | Parameters added for later | None | `Board` (custom 70 x 50 x 24 mm perfboard, from your photos), `Servo` (SG90), `Sensor` (HC-SR04), `Hinge` | You asked for servo and board parameters. Defined now, used in the final design. Board is documented in `BOARD.md` with reference photos in `images/`. |
| 13 | Electronics out of the bin | Box sat beside the bin, sensor and LEDs in the bin wall | Not yet changed | Done in the final design (rows 14 to 30). The legacy box is kept only so v1 can be recreated. |

## Open items to verify
- PCB thickness, underside protrusion (about 5 mm of the 24 mm) and jumper lead reach are still estimates (marked `(est)` in `params.py`). Measure and update.
- Terminal mapping is a blank table in `BOARD.md` for someone else to fill in.

## Validation
`src/legacy/validate_v1_recreation.py` rebuilds v1 from the v1 preset and compares surfaces. Worst case deviation is 0.05 mm, volumes within 0.1 %. This shows the script faithfully reproduces v1, so the tidy changes above are the only differences.

## Final design (v2): hidden electronics, flush shell, hinge, servo push rod, front sensor with LEDs
Full design, numbers and reasons are in `DESIGN.md`. Rows 14 to 23 were the first version of the redesign. Rows 24 to 28 are the second round of changes (LEDs, hard stop, flush walls, tidy). Where a later row replaces an earlier one it says so.

| # | Change | Reason |
|---|---|---|
| 14 | New base plinth under the bin holding the board and servo | You chose a slightly wider base plinth. The custom board (70 x 50 mm) plus its jumper leads needs about 80 mm of interior width, which the 72 mm bin interior cannot give. All electronics now live here, so nothing electronic is inside the bin. |
| 15 | Removable base tray carries board standoffs and the servo wall | Electronics stay hidden but can be serviced: open the lid, pull the rod up, undo four screws, the tray comes out with everything mounted. |
| 16 | SG90 mounted on its side behind a partition, crank pin driving a slot in the rod foot | Fits the 27 mm tall interior. A 0 to 90 degree servo turn gives a 16 mm rod stroke, matching the 0 to 90 degree range in `Research.md`. |
| 17 | 3 mm push rod runs up a channel in the rear wall and lifts the lid from below | The stick mechanism you asked for. The wall hides the rod and carries the hinge, so nothing shows outside. |
| 18 | Pin hinge at the rear (lid, body, lid knuckles, 3 mm pin) | Lid opens about its back edge. The rod pushes 7.2 mm in front of the hinge axis. Replaced by two hinges in row 32. |
| 19 | HC-SR04 moved to a front pod near the top, wiring channel down into the plinth | Sensor on the front as you wanted, with no electronics or wires inside the bin. |
| 20 | v1 side window, LED holes and cable port removed from the bin | They were for electronics inside the bin. The bin cavity is now plain and empty. |
| 21 | USB-C slot and power cable port moved to the plinth | They sit at the electronics level. The USB-C slot is on the front wall so the controller can be reprogrammed. Both removed again in row 34. |
| 22 | Four M3 screws fix the bin to the plinth from inside the bin floor | Simple and strong. |
| 23 | Interference checks (`src/check_assembly.py`) | Proves board, servo, rod stroke and lid swing do not collide, and that the check itself works (positive controls that must fail). |
| 24 | LEDs moved up into the sensor pod, above the HC-SR04, in two 6 mm holes in the front plate, 12 mm apart | You asked for it. Indicators now sit at the front where people look, directly above the sensor. Replaces the LED holes on the plinth front from row 21, which are removed. |
| 25 | LED wires share the sensor's 12 x 5 mm conduit down to the plinth | You asked for it. One hidden route for all front wiring. Conduit widened from 10 x 4 to 12 x 5 mm to fit the sensor wires plus two LED pairs. |
| 26 | Hard stop on the lid at 88 degrees | You asked for it. A flat face on each lid lug lands face to face on a matching face in the body, so the lid cannot be driven past 88 degrees by the servo or by hand. A flat face is used because a corner grazing the wall did not stop the lid in testing. Checked: the lid at 91 and 96 degrees collides with the body (control), and 0 to 88 degrees is clear. |
| 27 | Lid opening limited to 88 degrees, servo limited to 90 degrees | The rod can raise the lid to 86 degrees at servo 90, which is just under the 88 degree stop, so the servo never fights the stop. Holding the lid at 80 degrees needs servo 68 degrees. |
| 28 | Whole outside made flush: the bin, plinth and tray share one outline of 86 x 126.8 mm, and the lid matches it | You asked for it. v2 first had a wider plinth, a rear spine and a front rib sticking out. Extra wall material now fills these in so the sides are one continuous surface from floor to lid. The cavity is unchanged at 72 x 92 x 116 mm. Cost: the body is much more solid (about 506 cm3), so print it at low infill (10 to 15 percent). |
| 29 | Sensor pod recessed into the front wall, sensor plate flush with the front face | Part of making the outside flush. The pod no longer protrudes. A 2 mm rebate holds the plate so it sits level with the wall. |
| 30 | Lid is a flat plate flush with the body footprint (corners rounded), with the 2 mm locating lip kept underneath | Matches the flush body. The lid now covers the full footprint, so there is no ledge. |
| 31 | Folder tidied | Scripts in `src/`, legacy v1 recreation in `src/legacy/`, final STL in `stl/`, demo in `demo/`. All documents and images moved to `docs/cad/` at the repo root. Superseded outputs (old `stl/`, `stl_step2/`, `stl_v1check/`) deleted, because they were out of date and could be printed by mistake. The legacy script now writes its output to a git-ignored `_out/` folder. |

## Revision 3: second hinge, guides, no plinth holes, lit logo
| # | Change | Reason |
|---|---|---|
| 32 | Two pin hinges at x = +29 and -29 mm replace the single central hinge. Each is 22.8 mm wide: an 8 mm bin knuckle between two 7 mm lid knuckles, on its own 3 x 24 mm pin | With one narrow hinge in the middle the lid could rock and swing side to side. Two hinges 58 mm apart hold it square, and the lid knuckles trap each bin knuckle so the lid can only slide 0.8 mm along the axis per hinge. Print the hinge pin twice. Spacing, widths and pin overhang are `Hinge.x_pos`, `body_half`, `lid_len`, `pin_over` in `params.py`. |
| 33 | 0.8 mm lead-in chamfer on the bottom edge of the lid's locating lip | The 2 mm lip already centres the lid on the cavity. The chamfer lets it guide itself in as the lid closes, even if it lands slightly off. The two 3 mm lugs behind the hinge and the 88 degree stop are unchanged. |
| 34 | USB-C slot (plinth front) and power cable port (plinth rear) removed. Switches `usb_slot_on` and `power_port_on` in `params.py` bring them back | You asked for it. The rear oval hole was the power cable port, so the plinth is now fully closed. Reprogramming or powering the controller now means taking the base tray out (4 screws) or turning a switch back on. |
| 35 | Lit KangaLife logo on the bin front, below the sensor: new `logo_plate` part (76 x 24 x 2 mm) with the logo engraved 1.2 mm deep, leaving a 0.8 mm skin that glows when lit from behind | You asked for it. The mark follows `Logo.tsx` in the reveal project and the wordmark is built from simple strokes, so no font is needed to rebuild it. Print the plate engraved face up in white or natural PLA. Strokes are 1.2 mm or more. |
| 36 | LED bay behind the logo: 70 x 18 x 9 mm pocket in the front wall, with three 5.2 mm LED seats 24 mm apart in its back face. The bay joins the existing wiring conduit | Room for three 5 mm LEDs facing forward, about 3 mm behind the skin. LED wires run through the bay to the conduit and down to the plinth. The bay stops 8.6 mm short of the bin cavity (checked). Plate fits a rebate in the front face and is glued in. |
| 37 | Interference checks extended | New checks: logo plate fits its rebate, LED bay does not break into the cavity or touch the sensor plate, and both hinge pins sit in their holes. Lid is still clear of the body from 0 to 88 degrees. |
| 38 | Push rod is now square, 3 x 3 mm, and the foot plate is 3 mm thick to match. The rod channels in the body and plinth are 3.4 mm square. The servo sits 0.4 mm further forward to make room for the thicker foot | A round rod printed standing up wobbled and was hard to print. A square rod and foot share one flat face, so the whole part lies flat on the bed (about 600 mm2 of bed contact) with no supports. Square channel and flat rod top also give a flatter contact on the lid underside. Parameters `rod_d` (now the square side) and `foot_t` in `params.py`. All interference checks still pass. |

## Firmware note
`firmware/final/src/main.cpp` previously opened the lid with `servo.write(104)`, which swings the crank pin outside the foot slot and goes past the 88 degree lid stop. It now writes 88, which is within the 90 degree crank range and just under the stop. The lid reaches about 85 degrees at full stroke.

## Rod fit fix
Update 2: the foot slot is now 3.6 mm tall and 22 mm long (was 2.4 x 18.4), and the foot is 30 mm wide, so a threaded screw pin in the horn cannot bind or hit the slot ends.

Update: still too much friction at 2.6 mm, so `rod_w` is now 2.2 mm and the foot stays 2.6 mm with the shaft flush to one face. The older text below describes the first attempt.

The 3.0 mm square rod was too tight in the 3.4 mm channels once printed. New `rod_w` = 2.6 mm sets the printed shaft and `foot_t` = 2.6 mm so they still share one flat face. The channels stay 3.4 mm (`rod_d` + `rod_clear`), giving 0.4 mm of slack per side. Assembly checks pass. Body, plinth and tray STLs were regenerated because the servo tab position follows `foot_t`.

Open items: see "Assumptions to test fit" in `DESIGN.md`.

## Revision 4: direct-drive hinge (v3, modelled, test print in progress)
| # | Change | Reason |
|---|---|---|
| 39 | Push rod, rod channels, tray servo partition, foot slot, knuckle hinges and stop lugs removed. Servo shaft sits on the lid hinge axis and turns the lid directly | The push rod kept jamming after rows 38 and the rod fit fix. Too many tight fits in a row, and a sideways load that grows with the lid angle. Details in `LESSONS.md` |
| 40 | Hinge axis 13 mm below the rim (not 7 to 8 as first planned). Lid has two arms that swing in slots in the rear column | The servo body stands at least 6.1 mm above its shaft and would hit the lid at the old hinge height. Turning the servo vertical needed the extra drop |
| 41 | Servo vertical in the rear column, inserted from the back and closed by a screwed cover plate. Upper tab trimmed, lower tab trapped in a slot | Only way to fit the servo and keep the outline flush |
| 42 | Arm slots generated by sweeping the arm 0 to 88 degrees, so the slot wall is the hard stop | The stop cannot drift away from the arm geometry |
| 43 | Rear column top lowered to a ledge 4 mm below the rim, lid lip rear face held 11.6 mm in front of the hinge axis | The lid's rear edge and lip swing backward as it opens. Checks at 2 to 10 degrees found the clash |
| 44 | Cable conduit (7.7 x 6 mm) from the servo pocket through the column and plinth | Replaces the rod channel |
| 45 | Supports positional and continuous servos, designed around the continuous one | The servo we bought is continuous. Needs end stops and timed moves in firmware, which is not done yet |
| 46 | Coupon parts (`coupon_body`, `coupon_lid`) added | Print the fit test before the big parts. Rule 3 in `LESSONS.md` |
| 47 | Footprint 3 mm deeper at the back (129.8 vs 126.8 mm) | Servo pocket and cover need the depth |

Status: modelled, `check_assembly.py` passes with controls, STLs and `bin.3mf` exist. Not printed or tested. Design: `DESIGN-v3.md`. Test: `PRINT-TEST-v3.md`. Reasons: `REDESIGN-direct-drive.md`.

## Revision 5: v3.1, servo model corrected after the first print
| # | Change | Reason |
|---|---|---|
| 48 | Servo numbers replaced with values read from photos of the real servo (shaft 7.6 mm from the end, tab 3.5 mm from the top face, tab 2.8 mm, case 12.4 mm thick, boss 11.7 x 4.3 mm). See `SERVO-MEASUREMENTS.md` | The v3.0 coupon showed the servo did not fit. The model used datasheet guesses that were wrong |
| 49 | Boss cut added in the rear column, open to the back | The round boss around the shaft is wider than the lid arm slot and stands 4.3 mm above the case |
| 50 | Hinge axis 13 to 15 mm below the rim, rear ledge 3.6 mm below the rim, footprint 130.3 mm deep | The shaft sits further from the case end, so the pocket top rose. 15 mm keeps a 3.4 mm roof over the pocket |
| 51 | Servo side lid arm 6.5 mm thick with a two level horn pocket (hub plus flat arm). New parameters `horn_hub_h`, `horn_arm_thk`, `horn_gap`, `arm_wall` | The horn has a tall hub and sits on top of the boss, not directly on the case |
| 52 | Pocket clearance 0.25 to 0.4 mm per side, tab slot clearance 0.3 to 0.5 mm | Printed pockets come out small. The measured case is 0.2 mm thicker than the datasheet value |
| 53 | `check_assembly.py` slides the servo in from the rear and has controls that fail on the old wrong dimensions | The first checks only tested the final seated position with a wrong servo model, so they passed |
| 54 | Plate files (`plates/*.3mf`) and `export_plates.py` added, old `bin.3mf` renamed `OLD-v3.0-bin-DO-NOT-PRINT.3mf` | The old plate contained the v3.0 parts, which no longer fit |

## Mistakes and findings
Written up in `LESSONS.md`.
