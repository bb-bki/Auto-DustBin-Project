# v3 print test: what to check

**Status: plate 1 printing (started 9 Dec). Nothing is verified yet.**

## Where the files are
`hardware/cad-design/v3/stl/bin.3mf` holds both build plates, made from the STLs in the same folder.

| Plate | Contents | State |
|---|---|---|
| 1 | coupon_body, coupon_lid, lid, base_tray | Printing now |
| 2 | dustbin_body, plinth, servo_cover, hinge_pin, sensor_plate, logo_plate | Do NOT print until plate 1 passes |

Design and numbers: `docs/cad/DESIGN-v3.md`. Why we changed: `docs/cad/LESSONS.md`.

## What you need
- The servo that will go in the bin (the MG90S we bought). Do not trust the SG90 numbers in the CAD. We need its real measurements.
- Calipers, a 3 mm drill bit or 3 mm filament offcut for pin tests, a craft knife, an M2 screw if available.

## Checks on plate 1 (after cooling, before changing anything)
Tick each one and write the result in the table at the bottom.

1. **Print quality.** Coupon body pocket and slots are clean, no stringing or collapsed bridge over the servo pocket roof. The lid arms are straight and not warped.
2. **Servo measurements (calipers).** Body L x W x H, tab span, tab thickness, distance from tab to top, shaft height above the case, horn width and length. Compare with the CAD: body 22.5 x 12.2 x 22.7, tab span 32.5, tab thickness 2.5, tab to top 6.8 (estimate), horn trimmed to 12 mm radius.
3. **Servo fit.** Trim the upper tab off the servo. It should slide into the coupon pocket from the back without force, and the lower tab should sit in its slot. Note any tight or loose spots.
4. **Horn and arm.** Trimmed horn sits in the arm recess on the coupon lid, and the shaft turns freely.
5. **Swing.** With the servo in place, move the arm by hand from 0 to 88 degrees. It must not rub, and it should stop on the slot wall at the end.
6. **Pin.** A 3 mm pin or filament slides through the pin bore and the plain arm hole without force and without wobble.
7. **Power test (servo on a bench supply or the servo test sketch on branch `fix/esp32-servo-firmware` (`firmware/servo_test/`)).** The lid arm lifts itself through its full travel. Listen for stalling or buzzing.
8. **Full lid and tray.** Lid fits the body outline by eye. Tray has its board standoffs and no partition.
9. **Cosmetics.** Look at the rear ledge, open arm slots and cover rebate. Say if any of it is unacceptable.

## Decision
- **All pass:** print plate 2 from `bin.3mf` and assemble using `DESIGN-v3.md` (Assembly section). Update `docs/cad/CHANGES.md` with the as-built result.
- **Minor fit issue (tight or loose by under 0.5 mm):** change the matching value in `hardware/cad-design/v3/src/params.py` (`servo_fit`, `tab_slot_clear`, `arm_clear`, `arm_pin_clear`, `horn_recess_clear`), then run `python src/build_parts.py` and `python src/check_assembly.py`, reprint only the coupon, and do not print plate 2 yet.
- **Servo dimensions differ:** write the real numbers in the table below and tell Luca. The CAD needs updating before plate 2.
- **Anything binds, stalls or breaks:** stop, take photos, and write down what happened. Do not print plate 2.

## Results (fill in)
| Check | Pass or fail | Measured or notes |
|---|---|---|
| 1 Print quality | | |
| 2 Servo measurements | | |
| 3 Servo fit | | |
| 4 Horn and arm | | |
| 5 Swing | | |
| 6 Pin | | |
| 7 Power test | | |
| 8 Lid and tray | | |
| 9 Cosmetics | | |

Checked by and date:

## Known risks to watch
- The lid goes over centre at about 75 degrees, so the servo must pull it closed. A lid that stays up when power is cut is expected.
- The SG90 and MG90S shaft is not made for side load. Watch for the horn tilting under the lid weight.
- A continuous rotation servo has no position feedback. Do not run it past the stops; the firmware for that is not updated yet.
