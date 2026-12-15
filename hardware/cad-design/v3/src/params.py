"""Auto-DustBin v3 (direct-drive hinge) parameters (all dimensions in mm).

Two presets:
  Params.tidy()   -> the v2 default (cleaned-up v1 shape, what you print)
  Params.v1()     -> numbers measured from the v1 STLs, used only to check the
                     build pipeline reproduces v1 (see validate_v1.py)

Everything is a named field so a dimension is changed in exactly one place.
Groups marked STEP 2 are defined now but do not drive geometry yet.
"""
from dataclasses import dataclass, field, replace


# ---------------------------------------------------------------- electronics
@dataclass(frozen=True)
class Board:
    """Custom hand-wired perfboard controller. See docs/cad/BOARD.md and docs/cad/images/.
    length, width, total_height and the mounting hole numbers were supplied by the
    user. Fields marked (est) are estimates and should be verified with calipers."""
    length: float = 70.0          # long edge
    width: float = 50.0           # short edge
    thickness: float = 1.6        # (est) typical perfboard
    total_height: float = 24.0    # overall, lowest solder joint to top of tallest part (user supplied)
    underside_clear: float = 5.0  # (est) how far solder joints and wire loops stick out below the PCB, already inside total_height
    mount_hole_d: float = 2.5     # 4 corner holes (user measured)
    mount_hole_inset: float = 2.1 # hole edge distance from board edge (user measured)
    lead_reach_left: float = 11.0   # (est) jumper housings past the left long edge
    lead_reach_right: float = 17.0  # (est) jumper housings past the right long edge
    clearance: float = 1.0        # air gap around the board in an enclosure


@dataclass(frozen=True)
class Servo:
    """Keyestudio 9g micro servo (SG90 clone), measured from photos on 16 Dec 2026.
    Values marked (photo) were read off a calibrated photo (tab span 32.3 mm as the scale), so
    they are good to about 0.3 mm. Re-measure with calipers and edit them here, then rebuild.
    See docs/cad/SERVO-MEASUREMENTS.md for where each number is taken."""
    body_l: float = 22.2      # (photo) case length, along the tabs. Read 21.9
    body_w: float = 12.4      # case thickness (caliper)
    body_h: float = 22.4      # (photo) flat top face of the case to the bottom face, boss and shaft not included
    tab_span: float = 32.3    # overall length across mounting tabs (caliper)
    tab_t: float = 2.8        # (photo) tab thickness
    tab_hole_d: float = 2.0
    shaft_offset: float = 7.6   # (photo) shaft centre from the nearer end of the case. Was 6.0 (datasheet guess)
    tab_to_top: float = 3.5     # (photo) flat top face to the nearer face of the tab. Was 6.8 (guess)
    boss_d: float = 11.7        # (photo) round boss around the shaft
    boss_h: float = 4.3         # (photo) boss height above the flat top face
    boss_len: float = 15.3      # (photo) boss area reaches this far from the shaft end of the case (includes the small bump)
    shaft_len: float = 2.4      # (photo) spline above the boss
    clearance: float = 0.4

@dataclass(frozen=True)
class Sensor:
    """HC-SR04 ultrasonic sensor (the 45 x 24 side window in v1 is sized for it)."""
    pcb_l: float = 45.0
    pcb_w: float = 20.0
    transducer_d: float = 16.0
    transducer_pitch: float = 26.0   # centre to centre
    window_clearance: float = 0.0
    xducer_h: float = 12.0   # (est) transducer can height above PCB
    pcb_t: float = 1.6


@dataclass(frozen=True)
class Hinge:
    """Lid hinge pin and clearance."""
    pin_d: float = 3.0
    clearance: float = 0.4


# ---------------------------------------------------------------- main params
@dataclass(frozen=True)
class Params:
    # --- bin body
    bin_w: float = 80.0        # X outer
    bin_d: float = 100.0       # Y outer
    bin_h: float = 120.0       # Z outer
    wall_x: float = 4.0
    wall_y: float = 4.0
    floor_t: float = 4.0
    corner_r: float = 3.0      # outer vertical edge fillet, 0 = sharp (v1)

    # --- side window on +X wall (HC-SR04 mount in v1)
    win_w: float = 45.0        # along Y
    win_h: float = 24.0        # along Z
    win_y: float = 16.3        # centre, relative to bin centre
    win_z0: float = 89.0       # bottom edge height

    # --- LED holes on +X wall (red and green LED, GPIO 6 and 8)
    led_d: float = 6.0
    led_pitch: float = 12.0
    led_y: float = -28.0       # midpoint of the pair, relative to bin centre
    led_z: float = 106.0

    # --- cable port on +Y (back) wall, elliptical
    port_w: float = 15.0
    port_h: float = 12.0
    port_x: float = -26.5      # relative to bin centre
    port_z: float = 111.0

    # --- lid
    lid_t: float = 6.0
    lid_overhang_x: float = 2.0
    lid_overhang_y: float = 2.0
    lid_lip_h: float = 2.0     # locating lip under lid, 0 = none (v1)
    lid_lip_clearance: float = 0.3
    lid_lip_rear_gap: float = 11.6   # lip rear face this far in front of the hinge axis (v3 swing clearance)

    # --- legacy v1 electronics box (separate open-top box beside the bin).
    # Kept so v1 can be recreated; removed in the STEP 2 redesign.
    box_h: float = 71.0
    box_wall_x: float = 2.0
    box_wall_y: float = 2.0
    box_floor: float = 2.0
    box_inner_x: float = 0.0   # 0 = derive from board + clearance
    box_inner_y: float = 0.0

    # ======================= STEP 2 (flush outer shell) =======================
    # The bin cavity is bin_w - 2*wall_x by bin_d - 2*wall_y. Everything else (rear
    # column, front pod, plinth) is absorbed into thicker walls so the outside is one
    # flush box. Outer footprint is derived in build_parts.layout().
    plinth_wall: float = 3.0
    base_t: float = 3.0           # removable base tray plate
    top_t: float = 5.0            # plinth top plate under the bin
    board_gap: float = 1.0        # air under the lowest solder joint
    board_top_clear: float = 2.0  # air above the tallest part
    partition_t: float = 3.0      # wall that holds the servo tabs
    m3_clear: float = 3.4
    m3_pilot: float = 2.5
    usb_slot_on: bool = False     # front USB-C slot in the plinth (removed in the lit logo revision)
    power_port_on: bool = False   # rear cable port in the plinth (removed in the lit logo revision)
    usb_z: float = 11.0           # (est) USB-C centre above the PCB top
    usb_slot_w: float = 11.0
    usb_slot_h: float = 5.5
    power_port_x: float = 30.0    # elliptical cable port in the plinth rear
    power_port_z: float = 16.0
    # --- direct-drive hinge (v3). The servo shaft is the lid hinge axis. See docs/cad/REDESIGN-direct-drive.md
    hinge_drop: float = 15.0      # hinge axis below the bin rim. Sets how far the lid arms reach down
    lid_gap: float = 0.3
    lid_max_angle: float = 88.0   # working limit. Slot walls give a hard stop about 3 deg beyond it
    arm_t: float = 4.0            # thickness of the plain (pin) lid arm along x. The servo side arm is horn_hub_h + arm_wall thick
    arm_half: float = 4.5         # lid arm half width along y
    arm_clear: float = 0.4        # slot clearance around the swept arm
    arm_pin_x: float = -30.0      # plain hinge arm, centre x. Pin runs along x through the column
    arm_pin_clear: float = 0.2    # pin hole and arm hole clearance
    pin_hole_end: float = -23.0   # pin hole stops here (inside the column, past the arm slot)
    servo_wall_front: float = 2.5   # column wall between the cavity and the servo pocket
    servo_wall_end: float = 2.0     # column wall at the +x end beyond the servo
    servo_fit: float = 0.4          # pocket clearance around the servo body
    tab_slot_clear: float = 0.5
    horn_hub_h: float = 4.0         # (est) horn hub height, the part above the flat arm. MEASURE the horn you will use
    horn_arm_thk: float = 1.5       # (est) thickness of the flat arm part of the horn. MEASURE
    horn_gap: float = 0.2           # air gap between the boss top and the underside of the horn
    arm_wall: float = 2.5           # lid arm material over the horn hub (screw head sits in the first 1.5 mm)
    horn_len: float = 12.0          # horn arm trimmed to this radius so it stays below the lid plate
    horn_w: float = 7.0             # width of the horn arm
    horn_hub_d: float = 8.0
    horn_recess_clear: float = 0.25
    arm_engage: float = 4.0         # extra slot width on the -x side so the arm can slide onto the shaft
    cover_t: float = 2.0            # rear servo cover plate
    cover_air: float = 1.0          # air gap between the servo back and the cover
    cover_clear: float = 0.2
    screw_pilot: float = 1.8        # M2 self tapping pilot hole
    screw_clear: float = 2.4
    cond_w: float = 12.0            # servo cable conduit down to the plinth
    cond_d: float = 6.0
    coupon_on: bool = True
    # --- front pod (recessed into the front wall) and conduit
    pod_wall: float = 2.0         # wall between pod and cavity
    pod_plate_t: float = 2.0
    pod_wire_space: float = 4.0
    pod_pcb_clear: float = 1.4
    pod_rebate: float = 2.0       # step the front plate sits on, per side
    pod_z_below_rim: float = 32.0 # sensor centre below the bin rim
    led_zone: float = 11.0        # pod height above the sensor board for the two LEDs
    cable_ch_w: float = 12.0      # conduit shared by sensor and LED wires
    cable_ch_d: float = 5.0

    # --- lit KangaLife logo: a thin engraved window on the bin front with an LED bay behind it
    logo_on: bool = True
    logo_z: float = 38.0          # logo centre height above the bin base
    logo_plate_w: float = 76.0
    logo_plate_h: float = 24.0
    logo_plate_t: float = 2.0
    logo_etch: float = 1.2        # engraving depth, leaves plate_t - etch of translucent skin
    logo_fit: float = 0.1         # clearance per side between plate and rebate
    logo_bay_w: float = 70.0      # LED bay behind the plate
    logo_bay_h: float = 18.0
    logo_bay_d: float = 9.0
    logo_led_d: float = 5.0       # three 5 mm LEDs
    logo_led_pitch: float = 24.0
    logo_led_seat: float = 2.0    # seat depth in the back of the bay

    board: Board = field(default_factory=Board)
    servo: Servo = field(default_factory=Servo)
    sensor: Sensor = field(default_factory=Sensor)
    hinge: Hinge = field(default_factory=Hinge)

    # ---- derived
    @property
    def inner_w(self): return self.bin_w - 2 * self.wall_x
    @property
    def inner_d(self): return self.bin_d - 2 * self.wall_y
    @property
    def lid_w(self): return self.bin_w + 2 * self.lid_overhang_x
    @property
    def lid_d(self): return self.bin_d + 2 * self.lid_overhang_y
    @property
    def box_in_x(self):
        return self.box_inner_x or self.board.width + 2 * self.board.clearance
    @property
    def box_in_y(self):
        return self.box_inner_y or self.board.length + 2 * self.board.clearance

    @staticmethod
    def tidy() -> "Params":
        return Params()

    @staticmethod
    def v1() -> "Params":
        """Numbers measured from hardware/cad-design/v1/*.stl."""
        return Params(
            wall_x=4.0, wall_y=5.0, floor_t=4.5, corner_r=0.0,
            win_w=45.4, win_h=24.1, win_y=16.3, win_z0=89.0,
            led_d=6.0, led_pitch=12.0, led_y=-28.0, led_z=106.1,
            port_w=15.0, port_h=12.0, port_x=-26.5, port_z=111.0,
            lid_t=6.0, lid_overhang_x=5.0, lid_overhang_y=1.0, lid_lip_h=0.0,
            box_h=71.0, box_wall_x=2.0, box_wall_y=1.0, box_floor=1.0,
            box_inner_x=21.0, box_inner_y=50.0,
        )
