# v3 design: direct-drive hinge

**Status: v3.1. The first test print (v3.0) showed the lid arm works but the servo did not fit, because the servo model was wrong. v3.1 uses measured servo numbers (`SERVO-MEASUREMENTS.md`) and passes a new slide-in check. Not yet printed.** Build the coupon first (see `PRINT-TEST-v3.md`). Why the push rod was dropped: `LESSONS.md`. Plan and reasons: `REDESIGN-direct-drive.md`. Code: `hardware/cad-design/v3/`. Section drawing: `images/section_v3_direct_drive.png`.

## How it works
The servo shaft is the lid's hinge axis. The horn nests in a recess in a lid arm and is clamped by one screw, so when the shaft turns, the lid turns. A second lid arm turns on a plain 3 mm pin at the other end of the column. There is no rod, slot, crank pin or push channel.

| | v2 (push rod) | v3 (direct drive) |
|---|---|---|
| Moving joints | Horn pin in slot, rod in channel, rod on lid, hinge | Servo shaft and one plain pin |
| Hinge axis | 3.3 mm above the rim | 15 mm below the rim |
| Servo | In the plinth, behind a tray partition | In the rear column of the bin body, at the +x end |
| Parts removed | | Push rod, rod channels, tray partition, two knuckle hinges, stop lugs |
| Footprint | 86 x 126.8 mm | 86 x 130.3 mm (3.5 mm deeper at the back) |
| Lid angle | Set by the crank | Equals the servo angle |

## Parts (all in `hardware/cad-design/v3/stl/`)
| Part | Notes |
|---|---|
| `dustbin_body` | Rear column holds the servo pocket (open to the back), lower tab slot, two lid arm slots, cable conduit, pin bore, cover rebate. Print upright. The pocket roof is a 23 mm bridge, so expect to need supports or good bridging |
| `lid` | Plate with the lip and two arms (servo side and plain). Print plate down, arms up |
| `plinth` | Rod hole replaced by a cable conduit |
| `base_tray` | Board standoffs only. Partition removed |
| `servo_cover` | Plate that closes the back of the servo pocket. Two M2 self tapping screws |
| `hinge_pin` | 3 x 19.5 mm. Or cut 3 mm filament or rod |
| `sensor_plate`, `logo_plate` | Unchanged |
| `coupon_body`, `coupon_lid` | Fit test pieces. Print these first |

## Numbers (from `params.py` and `layout()`)
| Item | Value |
|---|---|
| Hinge axis | 15 mm below the rim (was 13 in v3.0), at y = 55.1 mm (cavity centre = 0). Deeper so the real servo (shaft 7.6 mm from its end) leaves a roof over the pocket |
| Servo | Long axis vertical, shaft up, shaft along x, flat top face at x = 18.6 mm, body to x = 41 mm. The round boss (11.7 mm wide, 4.3 mm tall) sits in its own cut in front of the top face. The tab nearest the shaft is trimmed off, the other tab goes in its slot. Slides in from the back |
| Lid arms | 9 mm wide. Servo side arm is 6.5 mm thick (horn hub 4 mm plus 2.5 mm wall), x 7.6 to 14.1, with the horn nested in a two level pocket. Plain arm 4 mm thick at x = -30 |
| Slots | Each slot is the swept volume of its arm (0 to 88 degrees, 0.4 mm clearance), so the slot wall is the hard stop. Measured stop: the lid first touches the body at 91.25 degrees, 3 degrees beyond the 88 degree working limit |
| Rear ledge | The column top behind the hinge axis is 3.6 mm below the rim, so the lid's rear edge swings clear |
| Lid lip | Rear face moved 11.6 mm in front of the hinge axis. A lip at the old position would hit the rear wall as the lid starts to open |
| Cable | Conduit 7.7 x 6 mm from the bottom of the servo pocket down through the column and the plinth ceiling |
| Horn | Trim the horn arm to 12 mm radius so it stays under the lid plate. Hub height 4 mm and arm 1.5 mm are estimates, measure yours. Use an M2 screw about 8 mm long for the centre screw |
| Over centre | The open lid's centre of mass passes over the hinge at about 75 degrees (estimate). Above that the lid falls open against the stop, so the servo has to pull it closed |
| Torque | About 0.03 N m (light infill) to 0.06 N m (solid) to hold the closed lid, against about 0.17 N m SG90 stall. Estimates |

## Assembly (planned)
1. Print and test the coupon first.
2. Prepare the servo: cut the mounting tab nearest the shaft flush with the case (the short side). Trim the horn arm to 12 mm radius.
3. Wire the sensor and LEDs as before and push the wires down their conduit.
4. Feed the servo cable down the servo conduit and slide the servo into its pocket from the back, shaft end toward the centre, lower tab into its slot.
5. Set the servo to the closed position. Press the horn on the shaft pointing straight up.
6. Fit the cover plate with two M2 self tapping screws.
7. Lower the lid with the servo side arm about 4 mm to the -x side of its final position, then slide it +x until the horn seats in the arm recess. Fit the M2 centre screw (with a small washer) through the arm into the shaft.
8. Slide the hinge pin in from the left end face through the bore and the plain arm. A drop of glue holds it.
9. Move the lid by hand with the servo unpowered (it should swing freely 0 to 88 degrees and stop on the slot wall), then power it.

## Test before printing the big parts
Print `plate1_coupon_test.3mf` (`coupon_body.stl`, `coupon_lid.stl`, about an hour). They are cut from the real parts, so they carry the same pocket, boss cut, tab slot, arm slot, rebate, ledge and arm. The v3.0 coupon showed the arm swings well but the servo did not fit (`PRINT-TEST-v3.md`). With a servo in the v3.1 coupon:
- The servo slides in from the back without force, and the lower tab seats in its slot.
- The trimmed horn nests in the arm recess and the shaft turns freely.
- The arm swings by hand from 0 to 88 degrees without touching anything and stops on the slot wall.
- Measure the servo you actually have (the MG90S bought may differ from the SG90 numbers) and tell me the numbers that differ.

## Risks and things that changed from the plan
- The SG90 shaft is not built for side loads. The lid is light and the plain arm carries part of it, but test with the real lid.
- Footprint is 3 mm deeper at the back. The servo pocket and the cover need that depth.
- The column behind the hinge axis is lowered 4 mm and the arm slots are open to the back. Both show from behind. This is cosmetic.
- The servo pocket is open to the back and the roof is a long bridge. Print it carefully.
- A continuous servo has no position memory, so firmware must drive into the closed seat and the slot stop (see `REDESIGN-direct-drive.md`). The firmware lives on branch `fix/esp32-servo-firmware` and has not been changed for v3.
- Still estimates: horn hub height, arm thickness and hub diameter, and the cable exit position. Servo numbers are from photos and good to about 0.3 mm (`SERVO-MEASUREMENTS.md`).
- `check_assembly.py` shows the geometry clears. It cannot show that printed parts will not bind. That is why the coupon comes first.

## Checks (`hardware/cad-design/v3/src/check_assembly.py`)
All pass. The lid and horn are swept from 0 to 88 degrees against the body, cover and servo. The servo is also slid in from the rear to check the actual path. Eleven positive controls prove the test can fail: board underside against the standoffs, logo bay against its plate, the lid forced to 94 and 100 degrees (hard stop), the servo moved 1 mm into the front wall, the pin moved 1.6 mm, the lid sunk 1 mm, and four wrong servos (old tab position, wider boss, thicker case, longer case) that must fail to slide in.
