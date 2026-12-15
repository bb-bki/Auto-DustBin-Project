# v3 print test: results and what to do next

## Result of the first test print (16 Dec 2026)
| Check | Result |
|---|---|
| Lid arm in the coupon slot | Works well. Swings smoothly, so the arm slot design and clearances are good |
| Servo in the coupon pocket | **Does not fit.** The servo rests on top of the coupon and does not seat |
| Servo measurements | Tab span 32.3 mm, case thickness 12.4 mm. Photos in the team chat |

Cause: the CAD servo model was wrong (no boss, tab in the wrong place, shaft offset wrong). Details and the corrected numbers: `SERVO-MEASUREMENTS.md`. The model is now v3.1 and passes a new check that slides the servo in from the rear.

## Next print (v3.1), in this order
Files are in `hardware/cad-design/v3/plates/` (made for a 256 x 256 mm bed, rearrange if yours is smaller). Do NOT use `OLD-v3.0-bin-DO-NOT-PRINT.3mf`.
| Step | Plate | Contents | Time | Then |
|---|---|---|---|---|
| 1 | `plate1_coupon_test.3mf` | coupon_body, coupon_lid | about 1 hour | Do the fit checks below. Stop here if anything fails |
| 2 | `plate2_lid_and_tray.3mf` | lid, base_tray | several hours | Lid has a thicker servo side arm now, so the old lid is no use |
| 3 | `plate3_body_plinth_small_parts.3mf` | dustbin_body, plinth, servo_cover, hinge_pin, sensor_plate, logo_plate | longest, many hours | Print only after step 1 passes |

## Before you print anything
Measure the horn you will use (hub height, arm thickness, hub diameter, arm width). It was not in the photos. See `SERVO-MEASUREMENTS.md`. Update `params.py` if they differ from the estimates, rebuild, and re-export the plates.

## Fit checks on the new coupon (step 1)
1. Cut the servo tab nearest the shaft off flush with the case (the short side, about 7.6 mm from the shaft centre). Keep the other tab.
2. The servo slides into the pocket from the open back face without force. The boss goes into its wider cut, and the lower tab goes into its slot. It should seat fully.
3. The servo is not loose (no more than about 0.5 mm of play).
4. The horn (trimmed arm, 12 mm from the shaft centre) fits on the shaft and the coupon lid arm sits over it, with the hub in its pocket and the flat arm in its slot.
5. The arm still swings 0 to 88 degrees by hand and stops on the slot wall.
6. Note the cable: where it leaves the servo, and whether it has room to run down the channel at the bottom.
Record the results in the table below.

## Decision
- **All pass:** print step 2 and step 3, then assemble using `DESIGN-v3.md`.
- **Still does not fit:** measure the exact gap with calipers, change the matching number in `src/params.py` (`Servo` class), rebuild with `build_parts.py` and `check_assembly.py`, and reprint only the coupon. Do not print the large parts.
- **Anything binds, stalls or breaks:** stop, take photos, write down what happened.

## Results (fill in)
| Check | Pass or fail | Measured or notes |
|---|---|---|
| 1 Tab trimmed | | |
| 2 Slides in and seats | | |
| 3 Play | | |
| 4 Horn and arm | | |
| 5 Swing 0 to 88 degrees | | |
| 6 Cable | | |

Checked by and date:

## Known risks to watch
- The lid goes over centre at about 75 degrees, so the servo must pull it closed. A lid that stays up when power is cut is expected.
- The shaft of a 9g servo is not made for side load. Watch for the horn tilting under the lid weight.
- A continuous rotation servo has no position feedback. Do not run it past the stops. The firmware for that is not updated yet.
