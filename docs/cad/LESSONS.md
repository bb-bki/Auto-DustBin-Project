# Lessons: what went wrong, what we found

Written 9 December 2026, after the push rod mechanism kept jamming on the printed build. This is an honest record so the next design does not repeat the same mistakes. Status of each item is marked `fixed`, `worked around`, `open` or `inference` (our best explanation, not proven).

## Short version
- The CAD checks passed, and the build still jammed. The checks look at the model, but the printed parts were tighter than the model, and the mechanism had too many places where a small misalignment binds.
- The push rod design (servo, horn, pin in a slot, square rod, channel through two parts, lid contact) is a chain of five tight fits. Any one of them can jam. It worked "sometimes", which is the sign of marginal binding, not of a single bug.
- Several firmware problems were hidden behind the hardware ones, and one early firmware diagnosis was wrong.
- Decision: replace the mechanism with a direct-drive hinge. See `REDESIGN-direct-drive.md`.

## Timeline of what happened
| # | What happened | Cause | Status |
|---|---|---|---|
| 1 | Push rod did not fit the printed channel | Rod was modelled 3.0 mm in a 3.4 mm channel. Printed channels come out smaller than modelled (first layer squish, undersized holes), so 0.2 mm per side was not enough | fixed in two steps (2.6 mm, then 2.2 mm shaft) |
| 2 | Still too much friction at 2.6 mm | Same cause. We reduced the size in steps instead of printing a fit test first | fixed (2.2 mm shaft) |
| 3 | Bambu Studio still reported 2.6 mm | That number was the foot plate, not the shaft. The foot sets the part's bounding box. We explained it and kept the foot so the tray partition did not move | worked around |
| 4 | Servo pushed the rod side to side and jammed (photos) | The horn pin is a threaded M2 screw. It binds in a 2.4 mm slot, and the crank pushes the rod sideways as it turns | fixed on paper: slot 3.6 x 22 mm, foot 30 mm wide. Not retested |
| 5 | Assembly guide showed a horn and the user said they did not have one | The guide used a part name the user did not recognise. The horn is the black arm that comes with the servo | answered in chat. The guide is being replaced anyway |
| 6 | Servo did not move though the log said "bin open" | First guess was wrong (see below). Measurements later showed the board was driving the signal correctly | see items 7 and 8 |
| 7 | Wrong diagnosis: we said the standard Servo library does not support the ESP32 | The user's servo had moved before, so the library was not the whole story. We said the diagnosis was uncertain, but switched to ESP32Servo and a bare LEDC test sketch anyway | fixed, but the claim was overconfident |
| 8 | Original SG90 dead | Power measured 5.2 V. Signal averaged about 80 mV when closed and about 0.27 V when open, which is what a valid servo pulse train looks like on a multimeter. So board and firmware were driving it. `inference`: the servo was damaged by stalling against the jam | worked around (new servo) |
| 9 | Replacement MG90S spun constantly | It is a continuous rotation servo. The pulse sets speed and direction, there is no position feedback, and it looks the same as the positional one | fixed: firmware supports both types |
| 10 | Firmware did not turn green reliably and did not always close | Original loop was blocking: 10 ms trigger pulse, one second delay, no echo timeout, one reading decided everything | fixed: non-blocking state machine, debounced votes, echo timeout |
| 11 | Servo spun the wrong way and went past 88 degrees | Direction and run time were guesses. A continuous servo needs a timed move and a hard stop | fixed in firmware, needs calibration on the real build |
| 12 | Lid stops opening about 30 seconds after power up | Not diagnosed. Candidates: sensor stuck or timing out, controller reset or brown out, power bank switching off at low current | open. Needs the serial log (look for `SENSOR FAULT`, uptime, reset reason) |
| 13 | Body STL regenerated and differed by about 300 mm3 from the committed one | Unexplained. We committed it without finding out why | open. Check before printing |

## Findings
### Mechanism
- Printed fit is not model fit. FDM holes and channels print about 0.2 to 0.4 mm tighter than modelled. Any sliding fit needs a printed coupon first, not a guess.
- A rod that pushes a tilting lid loads itself sideways. The side force is roughly the lift force times tan(lid angle), so friction against the channel wall grows as the lid opens.
- A crank and slot adds a second sideways load: the pin pulls the rod toward the servo as it turns.
- The rod foot had only 0.5 mm of clearance to the plinth ceiling at full stroke (29.5 mm against 30 mm). Printed parts do not hold 0.5 mm.
- The rod ran through the body wall and the plinth ceiling. Two printed parts had to line up to a few tenths of a millimetre, which printed parts do not do reliably.
- "It worked for a while and we cannot repeat it" fits marginal binding. More clearance helps, but a mechanism with this many tight joints stays fragile.

### Servo
- SG90 stall torque is about 1.6 to 1.8 kg cm, which is about 0.16 to 0.18 N m.
- The lid needs about 0.06 N m to hold level when printed solid (about 95 g), and about 0.03 N m at 15 to 20 percent infill (about 40 g). Numbers from `DESIGN.md`: 7.9 N at 7.2 mm.
- The crank design had only about 1.4 times margin on the solid lid. A direct drive turns the lid itself, so the margin is about 3 times solid and about 6 times at light infill, measured against stall torque.
- A positional servo (0 to about 180 degrees) holds an angle by itself. A continuous servo does not: it needs timed moves, hard stops and some way to know where it is.
- The SG90 body always extends at least 6.1 mm above the shaft axis, whatever the orientation. This matters for the new hinge.

### Firmware
- `arduino-libraries/Servo` does not list the ESP32 in its architectures. `madhephaestus/ESP32Servo` does (v3.x) and is now used.
- A blocking loop with a long delay makes the device feel dead. Use a state machine and `millis()`.
- Always put a timeout on `pulseIn` and ignore echoes shorter than 1 cm.
- Debounce with votes (3 of the last 5 readings) so one stray reading cannot open or close the lid.
- Keep a neutral pulse on a continuous servo while idle, or it may creep.
- The sandbox cannot run PlatformIO (servers blocked), so the new firmware was syntax checked with stub headers and its logic simulated on a PC. It has not been compiled for the board by us.

### Process
- Our model checks (`check_assembly.py`) are sound for geometry, but they cannot tell us about friction, printed tolerance or alignment between parts. Do not treat "all checks pass" as "will work".
- We changed the model several times in a row without a physical test between changes. Test one change at a time.
- Photos from the user found the real fault (pin in the slot) faster than any amount of analysis. Ask for photos earlier.

## v3.0 first print (16 Dec 2026)
| # | What happened | Cause | Status |
|---|---|---|---|
| 14 | The servo did not fit the printed coupon. The lid arm worked well | The CAD servo was a plain box from datasheet guesses. The real servo has a boss around the shaft, the tab is 3.3 mm closer to the top, and the shaft is 1.6 mm further from the end | fixed in v3.1, untested |
| 15 | All CAD checks passed on v3.0 | The checks only tested the seated position, with the wrong servo model | fixed: servo is now slid in from the rear, with controls that fail on the old numbers |
| 16 | We never measured the servo before modelling it | Dimensions marked (est) in `params.py` were trusted | fixed: measured from photos. Horn still to measure |

## Rules for the next design
1. Fewer moving joints. Prefer a single rotating joint over a slider.
2. No sliding fit with less than 0.5 mm per side in a printed part, and no mechanism that depends on two printed parts lining up.
3. Print a small test coupon of any new fit before reprinting big parts.
4. Know the servo type before designing around it. Test with a neutral 1500 microsecond pulse: a positional servo holds still, a continuous one creeps or spins.
5. Give every moving part a hard stop at both ends, so a continuous servo cannot run on.
6. Keep the lid light (15 to 20 percent infill) so the servo has margin.
7. Change one thing at a time and test it.
8. Measure the real part (with photos of it next to calipers) before modelling anything around it. A dimension marked (est) is not a measurement.
9. Check the assembly path, not just the final position. Slide each part in from where your hand will be.

## Where the fixes live
| Item | Location |
|---|---|
| Rod fit and slot changes | `hardware/cad-design/v2/src/params.py`, `docs/cad/CHANGES.md` ("Rod fit fix") |
| Firmware rewrite, both servo types, serial tuning console | branch `fix/esp32-servo-firmware`, `firmware/final/` |
| Bare servo test sketch | branch `fix/esp32-servo-firmware`, `firmware/servo_test/` |
| Assembly guide (rod and servo diagrams) | `Auto-DustBin-assembly-guide.pdf`. Describes the old rod design, so it will be replaced |
| Replacement design (v3.1, measured servo, not yet printed) | `docs/cad/DESIGN-v3.md`, `hardware/cad-design/v3/`, plan in `docs/cad/REDESIGN-direct-drive.md` |
| Test print checklist | `docs/cad/PRINT-TEST-v3.md` |
