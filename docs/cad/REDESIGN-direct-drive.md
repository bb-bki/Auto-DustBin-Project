# Redesign: direct-drive hinge

**Status: modelled and interference-checked as v3 (`hardware/cad-design/v3/`, `DESIGN-v3.md`). Test print in progress, nothing proven yet.** This file is the original plan and reasoning. The first section below records what changed when it was built. The rest is left as planned, so numbers marked `approx` are superseded by `DESIGN-v3.md`. The video and deck describe the old push rod and need updating after this design is tried and tested (see the end of this file).

Why we are doing this: `LESSONS.md`.

## As built (v3), what differs from this plan
| Plan | As built |
|---|---|
| Hinge axis 7 to 8 mm below the rim (`approx`) | 13 mm below the rim. The servo had to be turned vertical to fit in the rear column |
| Servo with shaft along x, body flat | Servo vertical (long axis along z, shaft up, shaft along x). Upper mounting tab trimmed off, lower tab trapped in a slot |
| Reuse the old rod channel as a conduit | A new 7.7 x 6 mm cable conduit from the pocket through the column and plinth ceiling |
| Servo pocket location unspecified | Inserted from the rear and closed by a 2 mm cover plate with two M2 self tapping screws |
| Lid arm slots | Each slot is the swept volume of its arm, so the slot end wall is the hard stop (first contact 91.25 degrees, working limit 88) |
| Option B (hump) as fallback | Not needed. A 4 mm lower ledge behind the hinge axis clears the lid's rear edge instead |
| Not anticipated | The lid lip's rear face has to sit 11.6 mm in front of the hinge axis, or it hits the rear wall at 2 to 10 degrees |
| Footprint unchanged | 3 mm deeper at the back (129.8 vs 126.8 mm) |
| Torque margin about 3 times solid | Unchanged. Lid goes over centre at about 75 degrees, so the servo must pull it closed |

The test plan steps 1 to 6 below became `PRINT-TEST-v3.md`, the coupon, and `check_assembly.py` (already updated for the new geometry).

## Decisions already made
| Question | Answer |
|---|---|
| Mechanism | Direct-drive hinge: the servo turns the lid itself |
| Servo | Support both a positional servo (SG90 style) and a continuous rotation one (MG90S as bought), designing with the continuous one in mind |
| What can be reprinted | Bin body, lid, base tray and plinth |

## Idea
The servo shaft sits on the lid's hinge axis. The horn is screwed to an arm on the lid, so when the shaft turns, the lid turns. There is no rod, no slot, no crank pin, no channel to line up, and no sideways load.

```
side view, lid open (not to scale)

          lid
         /
        /   <- horn screwed to a lid arm
  ====(o)======   <- servo shaft on the hinge axis, below the rim
  |  servo in the rear column  |
```

| | Old (push rod) | New (direct drive) |
|---|---|---|
| Moving joints | Horn pin in slot, rod in channel, rod on lid, hinge | Hinge only (the servo shaft is the hinge at one end) |
| Parts that must line up | Body channel, plinth channel, tray servo wall, slot | Servo pocket and lid arm, both in the same part family |
| Sideways load | Yes, grows with lid angle | None |
| Torque margin (stall rating) | about 1.4 times, solid lid | about 3 times solid lid, about 6 times at 15 to 20 percent infill (`approx`) |
| Angle | Set by crank geometry (86 degrees at servo 90) | Servo angle equals lid angle, 88 degrees with the existing hard stop |

## The geometry problem and the plan
The SG90 body extends at least 6.1 mm above its shaft axis. The current hinge axis is only about 3 mm above the bin rim (`lid_gap` 0.3 mm plus half the 6 mm lid). A servo with its shaft on that axis would poke through the lid.

Working choice (Option A):
- Drop the hinge axis about 7 to 8 mm below the rim (`approx`).
- Give the lid two hinge arms that reach down beside the rear column into slots cut in it.
- Put the servo in the rear column at one end, with its shaft along x (left to right). Rough position: servo body from x about 17 to 39.7 mm (`approx`), the horn on the outside of the servo, screwed to one lid arm.
- The other end keeps a plain pin hinge, so the lid is held square (the same reason we added the second hinge in revision 3).

Fallback (Option B), if Option A makes the rear column too weak: keep the hinge axis where it is and add a raised hump on the lid over the servo. Simpler to model, uglier, and breaks the flush outline.

Decide between A and B when the CAD is built, using the test coupon below.

## What changes
| Part | Change |
|---|---|
| Bin body | Servo pocket and cable path in the rear column. Slots for the lid arms. Old rod channel removed |
| Lid | Hinge arms that drop below the rim. A horn mount. Keep the lip, the lead-in chamfer and the 88 degree stop lugs |
| Plinth | Remove the rod hole in the ceiling. Add a conduit for the servo cable (the old rod channel is a good place: widen it to about 8 x 4 mm, `approx`) |
| Base tray | Remove the servo partition. The board standoffs stay |
| Push rod | Deleted |
| Sensor pod, LEDs, logo plate, flush outline | Unchanged |
| Hinge pin | One pin for the plain hinge end |

Parameters to add in `params.py`: hinge axis drop below the rim, servo x position, pocket clearances, horn mount size, cable conduit size. Parameters to remove: `rod_d`, `rod_w`, `rod_clear`, `foot_t`, `rod_wall`, `rod_to_hinge`, `horn_arm` use.

## Both servo types
| | Positional (SG90 style) | Continuous (MG90S as bought) |
|---|---|---|
| Open | Write 88 degrees | Drive in the open direction for a timed move, then stop |
| Close | Write 0 degrees | Drive the other way for a timed move plus a short over-run |
| Position | Held by the servo | Not known. The 88 degree stop lugs and the closed seat act as end stops |
| Idle | Detach or hold | Keep a neutral pulse (1500 microseconds) |

The firmware on branch `fix/esp32-servo-firmware` already has both modes (`SERVO_MODE` 0 and 1) and a serial tuning console. For the continuous servo, set the open time just long enough to reach the stop, and the over-run just long enough to seat the lid. The stall against a hard stop must stay short. A follow-up option is a micro switch in a small pocket at the closed position so the controller can home itself.

## Risks
- The SG90 output shaft is not made to carry side loads. The lid is light (about 40 g at 15 to 20 percent infill) and the plain hinge at the other end carries part of it, but this must be checked with the real lid. A metal gear servo or a printed support lug are the fallbacks.
- A continuous servo with timed moves will drift over many cycles. The end stops cover this, but the firmware must always drive into the stop, never stop short of it.
- Rear column strength with a servo pocket and lid arm slots. Check on the coupon.
- Servo cable and wire routing through the column to the plinth.
- The bought servo's exact dimensions may differ from the SG90 numbers in `params.py`. Measure it.

## Test plan (before reprinting everything)
1. Print a coupon: a short slice of the rear column with the servo pocket, one lid arm and the horn mount. Check the servo fits, the horn clears, and the lid arm swings through 0 to 88 degrees by hand.
2. Confirm the servo type with a neutral 1500 microsecond pulse.
3. Run the servo on the coupon with the firmware tuning console to find open and close times.
4. Decide Option A or B.
5. Reprint body, lid, tray and plinth. Fit the board and run the full cycle at least 100 times.
6. Update `check_assembly.py` for the new geometry (sweep the lid arm and horn through 0 to 88 degrees, with positive controls) and rebuild the STLs.
7. Only then re-render the video and finish the deck (below).

## What must be updated after it works
| Item | Why |
|---|---|
| `params.py`, `build_parts.py`, `check_assembly.py`, `build_demo.py`, STLs | New geometry |
| `DESIGN.md`, `CHANGES.md`, `docs/cad/README.md` | They still describe the push rod |
| Assembly guide PDF | Rod and servo pages describe the old mechanism |
| Deck (`reveal/deck/build-deck.mjs`) | Slides 3, 4, 5, 11 and 16 describe the push rod and carry a status chip, and slides 8 to 10 show the original firmware. Slides 12 to 15 (what went wrong, findings, next design, test plan) are already added. Remove their `PROPOSED` chips and rewrite the next design slide once tested |
| Reveal video (`reveal/src`) | See below |
| `public/smart-bin.glb` in the reveal project | Must be rebuilt from the new demo model |

### The reveal video needs updating
The current video, `reveal/out/kangalife-reveal-v5-web.mp4`, shows the push rod design. Do not publish it as the final product film. After the direct-drive design has been tried and tested, change at least:
- `reveal/src/Overlay2.tsx`: the SERVO HORN and PUSH ROD callouts, the LID DRIVE and LID labels, and the tag line "ONE SERVO. ONE ROD. ZERO TOUCH."
- `reveal/src/timeline2.ts`: the rod rise (`ROD_LEVER`, `HORN_ARM`, `rodRise`, `hornAngle`), the lid angle drive, and the `drive` and `rod` part groups
- `reveal/src/Scene2.tsx`: the rod and horn highlighting
- `reveal/public/smart-bin.glb`: rebuild from the new demo model and check the mesh names with `node tools/inspect-glb.mjs`
- Then re-render with the commands in `reveal/README.md` and replace the stills used by the deck (`out/stills/final.jpg`, `out/stills/anatomy.jpg`).
