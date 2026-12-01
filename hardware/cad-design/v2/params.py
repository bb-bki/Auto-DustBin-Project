"""Auto-DustBin v2 parameters (all dimensions in mm).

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
    """Custom hand-wired perfboard controller. See BOARD.md and reference/ photos.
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
    """SG90 micro servo (STEP 2). Standard published dimensions."""
    body_l: float = 22.5
    body_w: float = 12.2
    body_h: float = 22.7      # body without horn
    tab_span: float = 32.5    # overall length across mounting tabs
    tab_t: float = 2.5
    tab_hole_d: float = 2.0
    shaft_offset: float = 6.0   # shaft centre from body end
    horn_arm: float = 16.0      # crank radius = rod stroke (pin in horn hole 16 mm from shaft)
    tab_to_top: float = 6.8     # (est) tab face to the shaft end face of the body
    tab_hole_pitch: float = 27.5  # (est) tab screw hole spacing
    horn_thk: float = 1.5       # (est) horn arm thickness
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
    """Lid hinge (STEP 2)."""
    pin_d: float = 3.0
    barrel_d: float = 6.0   # equals lid thickness so barrels stay flush with the plate
    clearance: float = 0.4
    open_angle_deg: float = 78.0   # reach measured by check_step2.py; servo 0..90 deg per Research.md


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

    # --- legacy v1 electronics box (separate open-top box beside the bin).
    # Kept so v1 can be recreated; removed in the STEP 2 redesign.
    box_h: float = 71.0
    box_wall_x: float = 2.0
    box_wall_y: float = 2.0
    box_floor: float = 2.0
    box_inner_x: float = 0.0   # 0 = derive from board + clearance
    box_inner_y: float = 0.0

    # ======================= STEP 2 =======================
    # --- plinth (holds board and servo, hidden under the bin)
    plinth_wall: float = 3.0
    base_t: float = 3.0           # removable base tray plate
    top_t: float = 5.0            # plinth top plate under the bin
    board_gap: float = 1.0        # air under the lowest solder joint
    board_top_clear: float = 2.0  # air above the tallest part
    reveal: float = 3.0           # plinth sticks out past spine and rib by this (also room for the M2 pin screw head behind the rod foot)
    partition_t: float = 3.0      # wall that holds the servo tabs
    m3_clear: float = 3.4
    m3_pilot: float = 2.5
    usb_z: float = 11.0           # (est) USB-C centre above the PCB top
    usb_slot_w: float = 11.0
    usb_slot_h: float = 5.5
    plinth_led_x: float = 30.0    # centre of the LED pair on the plinth front
    plinth_led_z: float = 22.0
    power_port_x: float = 30.0    # elliptical cable port in the plinth rear
    power_port_z: float = 16.0
    # --- rear spine (push rod channel and hinge)
    spine_w: float = 16.0
    spine_d: float = 10.0
    rod_d: float = 3.0
    rod_clear: float = 0.4
    foot_t: float = 2.2
    # --- front rib and sensor pod
    rib_w: float = 14.0
    rib_d: float = 8.0
    cable_ch_w: float = 10.0
    cable_ch_d: float = 4.0
    pod_wall: float = 2.0
    pod_plate_t: float = 2.0
    pod_wire_space: float = 4.0
    pod_z_below_rim: float = 20.0
    pod_pcb_clear: float = 1.4
    lid_gap: float = 0.3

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
