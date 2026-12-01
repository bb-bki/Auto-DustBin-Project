# Custom controller board

Hand-wired perfboard that carries the controller, level shifter and screw terminals.
Photos are in `reference/`:
- `board_side_profile.jpg` shows height, USB-C orientation and the standoff-free underside.
- `board_underside_wiring.jpg` shows the point-to-point wiring.
- `board_top_view.jpg` shows component layout and jumper leads.

## Dimensions
| Item | Value | Source |
|---|---|---|
| Length x width | 70 x 50 mm | You |
| Overall height | 24 mm, from the lowest solder joint to the top of the tallest part (includes the underside) | You |
| PCB thickness | 1.6 mm | Estimate, typical perfboard |
| Corner mounting holes | 4 holes, 2.5 mm dia, 2.1 mm from the board edges | You |
| Underside protrusion | about 5 mm of the 24 mm (solder joints and wire loops below the PCB) | Estimate |
| Jumper lead reach past board edge | about 11 mm left, 17 mm right (housings only, not the wire bend) | Estimate from photo scale |

These live in `Board` in `params.py`. Rows marked Estimate need checking with calipers.

The 2.5 mm holes are too small for M3. Use M2 or M2.5 screws and standoffs.

## What is on the board (from the photos)
- **Controller:** small ESP32-C3 development board with a USB-C port and RESET and BOOT buttons, plugged into female header sockets. The USB-C port faces a short edge of the board. Note `firmware/final/platformio.ini` targets `esp32-c3-devkitm-1`, which is a larger board. This looks like a smaller ESP32-C3 board, so the firmware target may be worth rechecking. It does not affect the enclosure.
- **Level shifter:** 4 channel bidirectional module on header pins, near the top edge. Matches the 5 V echo to 3.3 V requirement in `Research.md`.
- **Screw terminals (blue):** two 2-position blocks on the left edge, one 3-position block and one 4-position block on the right edge.
- **Jumper leads:** female Dupont connectors plug into the terminals and run horizontally off both long edges.
- **Underside:** hand point-to-point wiring with exposed solder joints. Needs standoffs, and must not touch metal or the servo.

## Terminal mapping (to be filled in)
Left, right, top and bottom follow `reference/board_top_view.jpg`, with the USB-C port at the bottom.

| Terminal block | Position | Pin | Connects to | Wire colour |
|---|---|---|---|---|
| Left upper (2 pos) | 1 | | | |
| | 2 | | | |
| Left lower (2 pos) | 1 | | | |
| | 2 | | | |
| Right upper (3 pos) | 1 | | | |
| | 2 | | | |
| | 3 | | | |
| Right lower (4 pos) | 1 | | | |
| | 2 | | | |
| | 3 | | | |
| | 4 | | | |

## Constraints for the STEP 2 compartment
These come from the board and are the reason the compartment is sized the way it will be. All use the numbers above.
1. **Height.** The 24 mm already includes the underside, so the internal height is 24 mm + 1 mm gap under the lowest joint + about 2 mm above = at least 27 mm.
2. **Footprint.** Board is 70 x 50 mm. The bin interior is 72 x 92 mm, so the 70 mm edge only just fits across the 72 mm width. With jumper leads, the footprint is about 50 + 11 + 17 = 78 mm across the lead direction, so the board should be turned with its 70 mm edge across X and the leads running along Y (92 mm available). Leads leave little room, so shorter or right-angle leads, or a base plinth slightly wider than the bin, are options to decide in STEP 2.
3. **Standoffs.** Four M2 or M2.5 standoffs at the corner holes, at least 6 mm tall (5 mm underside protrusion + 1 mm gap).
4. **USB-C access.** The port is needed to reprogram the controller, so the compartment needs a reachable opening or a removable panel on the short edge it faces.
5. **Servo and board share the compartment.** SG90 is 22.7 mm tall plus tabs, so the compartment layout has to place the servo beside the board, not above it.
