# Servo measurements used in the CAD

The servo is a Keyestudio 9g micro servo (an SG90 style clone, labelled "MICRO SERVO 9G"). The first print (16 Dec 2026) showed the servo did not fit, because several of its dimensions in `params.py` were datasheet guesses. They are now taken from photos of the real servo. This file says what is used and how to check each number.

## Why the first print failed
The coupon pocket was built for a plain box with a tab 6.8 mm from the top face and the shaft 6.0 mm from the end. The real servo differs:
| What | Modelled in v3.0 | Real servo (photos) | Effect |
|---|---|---|---|
| Round boss around the shaft | None | 11.7 mm wide, 4.3 mm tall, and a small bump beside it | The boss hit the narrow lid arm slot, so the servo could not seat |
| Tab position (flat top face to nearer face of the tab) | 6.8 mm | about 3.5 mm | The tab slot was in the wrong place, so the tab hit solid wall |
| Shaft centre from the nearer end of the case | 6.0 mm | about 7.6 mm | Servo sat about 1.6 mm too high in its pocket |
| Tab thickness | 2.5 mm | about 2.8 mm | Slot slightly tight |
| Case thickness | 12.2 mm | 12.4 mm (caliper) | Pocket only 0.25 mm per side |
The CAD checks passed anyway, because the model of the servo was wrong. `check_assembly.py` now also slides the servo in from the rear and has controls that fail on the old wrong numbers.

## Values now in `src/params.py` (class `Servo`)
| Name | Value | Source | Check with calipers |
|---|---|---|---|
| `tab_span` | 32.3 mm | caliper | Tip of one tab to tip of the other |
| `body_w` | 12.4 mm | caliper | Case thickness, across the label face to the back |
| `body_l` | 22.2 mm | photo, read 21.9 | Case length, between the tab ends of the case, not including the tabs |
| `body_h` | 22.4 mm | photo | Flat top face of the case (where the boss starts) down to the bottom face |
| `tab_t` | 2.8 mm | photo | Thickness of one tab |
| `tab_to_top` | 3.5 mm | photo | Flat top face to the nearer face of the tab |
| `shaft_offset` | 7.6 mm | photo | Centre of the shaft to the NEARER end of the case, measured along the case length |
| `boss_d` | 11.7 mm | photo | Diameter of the big round boss |
| `boss_h` | 4.3 mm | photo | Boss top to the flat top face of the case |
| `boss_len` | 15.3 mm | photo | From the shaft end of the case to the far edge of the small bump beside the boss |
| `shaft_len` | 2.4 mm | photo | Spline above the boss |

Photo values are good to about 0.3 mm. The pocket has 0.4 mm clearance per side on the case, 0.5 mm around the tab and 0.4 mm around the boss, so an error of this size still fits. Anything bigger needs the number changed in `params.py`.

## The horn is still a guess (measure it before printing the lid)
The horn was not in the photos. Measure the one you will use and set these in `params.py` (class `Params`):
| Name | Value now | What it is |
|---|---|---|
| `horn_hub_h` | 4.0 mm (est) | Height of the hub, the part that sits on the spline. The flat arm is at the bottom of it |
| `horn_arm_thk` | 1.5 mm (est) | Thickness of the flat arm part |
| `horn_hub_d` | 8.0 mm (est) | Hub diameter |
| `horn_w` | 7.0 mm (est) | Width of the arm |
| `horn_len` | 12 mm | Arm is trimmed to this radius from the shaft centre. Do not leave it longer |
The lid arm on the servo side is `horn_hub_h + 2.5 mm` thick, so changing the hub height changes the lid. Reprint the lid after any change here.
The centre screw must reach through the arm wall, the hub and into the shaft: use an M2 screw about 8 mm long. The 4 mm screw from the servo kit is too short.

## Cable
Where the cable leaves the servo was not visible in the photos (it looks cut off). The cable conduit assumes the cable leaves from the bottom end, 13.5 mm or more from the top face. Check before printing the body.

## Change a number and rebuild
```
cd hardware/cad-design/v3
python src/build_parts.py       # new STLs
python src/check_assembly.py    # must say ALL PASS
python src/export_plates.py     # new plate files
```
