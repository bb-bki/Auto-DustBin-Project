// Usage: node deck/build-deck.mjs   (needs out/stills/*.jpg, see README)
import pptxgen from 'pptxgenjs';

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
pres.title = 'Auto-DustBin: features, specs and how we made it';
pres.author = 'Luca';

const BG = '05080C', PANEL = '0D141B', CYAN = '3DE6FF', TEXT = 'EAF8FF', DIM = '8FB9C8';
const HEAD = 'Arial', MONO = 'Courier New';
const bg = (s) => { s.background = {color: BG}; };

const title = (s, kicker, text) => {
	s.addText(kicker, {x: 0.7, y: 0.45, w: 8, h: 0.35, fontFace: MONO, fontSize: 12, color: CYAN, charSpacing: 4, margin: 0, isTextBox: true});
	s.addText(text, {x: 0.7, y: 0.85, w: 11.9, h: 0.8, fontFace: HEAD, fontSize: 36, bold: true, color: TEXT, margin: 0, isTextBox: true});
};
const LOGO = 'out/logo/lockup-trim.png'; // 1600 x ~512
const brand = (s) => s.addImage({path: LOGO, x: 10.25, y: 0.5, w: 2.4, h: 0.4206, altText: 'KangaLife logo'});
const footer = (s, n) => s.addText(`KANGALIFE  /  AUTO-DUSTBIN  /  ${n}`, {x: 0.7, y: 7.0, w: 6, h: 0.3, fontFace: MONO, fontSize: 10, color: DIM, margin: 0, isTextBox: true});

const ORANGE = 'FF8A3D';
import fs from 'node:fs';
const CLASSMATE_PHOTO = 'out/photos/classmate-bin.jpg';
const hasClassmate = fs.existsSync(CLASSMATE_PHOTO);
const chip = (s, text, w = 3.6) => {
	s.addShape(pres.ShapeType.roundRect, {x: 10.0 - w, y: 0.45, w, h: 0.34, fill: {color: BG}, line: {color: ORANGE, width: 1}, rectRadius: 0.17, objectName: 'Status chip'});
	s.addText(text, {x: 10.0 - w, y: 0.45, w, h: 0.34, fontFace: MONO, fontSize: 9.5, bold: true, color: ORANGE, align: 'center', valign: 'middle', margin: 0, isTextBox: true});
};

// ---- code slide helpers
const KW = /^(def|class|return|for|import|from|in|if|and|lambda|None|True|False|try|except)$/;
const CCOL = '6F8E9C', SCOL = 'FFB86B';
const codeRuns = (src) => {
	const out = [];
	const lines = src.split('\n');
	lines.forEach((ln, li) => {
		const parts = [];
		const re = /(#.*$)|(f?"[^"]*")|([A-Za-z_]\w*)|(\s+|.)/g;
		let m;
		while ((m = re.exec(ln))) {
			let color = TEXT;
			if (m[1]) color = CCOL; else if (m[2]) color = SCOL; else if (m[3] && KW.test(m[3])) color = CYAN;
			parts.push({text: m[0], options: {color}});
		}
		if (!parts.length) parts.push({text: ' ', options: {color: TEXT}});
		parts[parts.length - 1].options.breakLine = li < lines.length - 1;
		out.push(...parts);
	});
	return out;
};
const codePanel = (sl, {x, y, w, src, fs = 10, label, name}) => {
	const n = src.split('\n').length;
	const lh = fs * 1.32;
	const h = (n * lh) / 72 + 0.62;
	sl.addShape(pres.ShapeType.roundRect, {x, y, w, h, fill: {color: '0A1117'}, line: {color: '1B2A35', width: 1}, rectRadius: 0.08, objectName: name});
	sl.addText(label, {x: x + 0.25, y: y + 0.13, w: w - 0.5, h: 0.28, fontFace: MONO, fontSize: 10, color: CYAN, charSpacing: 2, margin: 0, isTextBox: true});
	sl.addText(codeRuns(src), {x: x + 0.25, y: y + 0.5, w: w - 0.45, h: (n * lh) / 72 + 0.05, fontFace: MONO, fontSize: fs, lineSpacing: lh, margin: 0, valign: 'top', isTextBox: true});
	return y + h;
};
const walkStep = (sl, i, head, body, x, y, w) => {
	sl.addShape(pres.ShapeType.ellipse, {x, y, w: 0.42, h: 0.42, fill: {color: CYAN}, line: {color: CYAN, width: 0}, objectName: `Step ${i}`});
	sl.addText(String(i), {x, y, w: 0.42, h: 0.42, fontFace: HEAD, fontSize: 14, bold: true, color: BG, align: 'center', valign: 'middle', margin: 0, isTextBox: true});
	sl.addText(head, {x: x + 0.6, y: y - 0.02, w: w - 0.6, h: 0.35, fontFace: HEAD, fontSize: 15, bold: true, color: TEXT, margin: 0, isTextBox: true});
	sl.addText(body, {x: x + 0.6, y: y + 0.36, w: w - 0.6, h: 1.0, fontFace: HEAD, fontSize: 12, color: DIM, margin: 0, valign: 'top', isTextBox: true});
};

// 1 Title: exact last frame of the 58 s reveal (text and logo are part of the frame)
let s = pres.addSlide(); bg(s);
s.addImage({path: 'out/stills/final.jpg', x: 0, y: 0, w: 13.333, h: 7.5, altText: 'KangaLife Auto-DustBin title: the closed smart bin with the KangaLife logo and the line "The bin that opens before you touch it."'});
s.addNotes('This is the final frame of the 58 second reveal, so the film hands over to the deck with no visible jump. KangaLife Auto-DustBin: the bin that opens before you touch it. ESP32-C3, HC-SR04 and a servo lid drive.');

// 2 Features
s = pres.addSlide(); bg(s);
brand(s); title(s, '01 / FEATURES', 'Wave a hand, the lid opens');
const feats = [
	['Hands-free lid', 'An HC-SR04 ultrasonic sensor sees a hand at 20 cm or closer. An SG90 servo lifts the lid.'],
	['Hidden electronics', 'Controller, servo and wiring live in a base plinth. Nothing electronic sits inside the bin.'],
	['Flush, clean shell', 'Bin, plinth and lid share one 86 x 126.8 mm outline with 3 mm rounded corners.'],
	['Safe and serviceable', 'An 88 degree hard stop protects the servo. The base tray slides out for service.'],
];
feats.forEach(([h, b], i) => {
	const x = 0.7 + (i % 2) * 6.05, y = 2.0 + Math.floor(i / 2) * 2.4;
	s.addShape(pres.ShapeType.roundRect, {x, y, w: 5.85, h: 2.1, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.12, objectName: `Card ${i + 1}`});
	s.addText(String(i + 1).padStart(2, '0'), {x: x + 0.35, y: y + 0.3, w: 0.8, h: 0.4, fontFace: MONO, fontSize: 16, color: CYAN, margin: 0, isTextBox: true});
	s.addText(h, {x: x + 1.2, y: y + 0.25, w: 4.4, h: 0.5, fontFace: HEAD, fontSize: 22, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText(b, {x: x + 1.2, y: y + 0.85, w: 4.4, h: 1.05, fontFace: HEAD, fontSize: 15, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
footer(s, '02');
s.addNotes('Four features. Every structural part is 3D printed. The firmware opens the lid at 20 cm or closer; the 88 degree stop sits just beyond the 86 degrees the rod reaches at servo 90.');

// 3 Printed parts
s = pres.addSlide(); bg(s);
brand(s); title(s, '02 / 3D PRINTED PARTS', 'Eight printed parts, six bought ones');
const printed = [
	['Bin body', 'Holds the waste, carries the rod channel and hinge seat'],
	['Lid', '6 mm plate with a 2 mm locating lip and an 88 degree stop'],
	['Plinth', 'Hides every electronic part inside the shared outline'],
	['Tray', 'Carries the board stack and slides out for service'],
	['Push rod', 'Square 3 mm rod, 141.5 mm long, prints flat'],
	['Hinge pin', 'Two 3 mm pins, one in each of the two rear hinges'],
	['Sensor plate', '2 mm front plate with the HC-SR04 and two LED holes'],
	['Logo plate', 'Engraved KangaLife logo that glows over three LEDs'],
];
printed.forEach(([h, b], i) => {
	const y = 1.95 + i * 0.62;
	s.addText(String(i + 1).padStart(2, '0'), {x: 0.7, y, w: 0.6, h: 0.5, fontFace: MONO, fontSize: 16, bold: true, color: CYAN, margin: 0, isTextBox: true});
	s.addText(h, {x: 1.35, y, w: 2.1, h: 0.5, fontFace: HEAD, fontSize: 17, bold: true, color: TEXT, margin: 0, valign: 'top', isTextBox: true});
	s.addText(b, {x: 3.45, y, w: 3.6, h: 0.6, fontFace: HEAD, fontSize: 13, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
s.addImage({path: 'out/stills/anatomy.jpg', x: 7.5, y: 1.95, w: 5.13, h: 2.886, altText: 'Exploded view of the printed parts and electronics'});
s.addShape(pres.ShapeType.roundRect, {x: 7.5, y: 5.1, w: 5.13, h: 1.55, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.1, objectName: 'Bought parts'});
s.addText('BOUGHT, NOT PRINTED', {x: 7.75, y: 5.2, w: 4.6, h: 0.3, fontFace: MONO, fontSize: 11, color: CYAN, charSpacing: 3, margin: 0, isTextBox: true});
s.addText('ESP32-C3 controller, HC-SR04 sensor, SG90 servo, level shifter, screw terminals and a USB connector.', {x: 7.75, y: 5.55, w: 4.6, h: 1.0, fontFace: HEAD, fontSize: 14, color: TEXT, margin: 0, valign: 'top', isTextBox: true});
chip(s, 'PUSH ROD UNDER REVIEW', 3.3);
footer(s, '03');
s.addNotes('Every structural part comes off a 3D printer. Only the electronics and the servo are bought. Part list comes from build_parts.py: body, lid, hinge pin (print two), plinth, tray, rod, sensor plate and logo plate.');

// 4 v1 versus v2
s = pres.addSlide(); bg(s);
brand(s); title(s, '03 / V1 VERSUS V2', 'From a mesh to a designed machine');
const th = (t) => ({text: t, options: {bold: true, color: CYAN, fontFace: MONO, fontSize: 12, fill: {color: PANEL}}});
const rowsCmp = [
	['Source', 'STL meshes only, not editable', 'Python script (build123d), one named value per dimension'],
	['Walls', '4 mm (X), 5 mm (Y), floor 4.5 mm, sharp corners', '4 mm all round, 4 mm floor, 3 mm rounded corners'],
	['Lid', 'Flat 90 x 102 x 6 mm slab that just sat on top', 'Flush plate, 2 mm locating lip, two rear pin hinges, 88 degree hard stop'],
	['Electronics', 'Separate box beside the bin', 'Hidden in a base plinth on a removable tray (four screws)'],
	['Sensor and LEDs', 'Side window and two 6 mm holes in the bin wall', 'HC-SR04 in a front pod, two LEDs above it, one 12 x 5 mm conduit'],
	['Lid drive', 'None', 'SG90 crank, square 3 mm push rod, 16 mm stroke'],
	['Outline', 'Lid overhangs the bin, box sits alongside', 'Everything flush on one 86 x 126.8 mm outline'],
	['Print files', 'STL meshes', 'Eight STLs, each in its print pose'],
];
const cell = (t, i, c) => ({text: t, options: {color: c === 1 ? DIM : TEXT, bold: c === 0, fontFace: HEAD, fontSize: 12.5, fill: {color: i % 2 ? '0A1117' : '070C11'}, valign: 'middle'}});
s.addTable([[th('AREA'), th('V1'), th('V2')], ...rowsCmp.map((r, i) => r.map((t, c) => cell(t, i, c)))], {
	x: 0.7, y: 1.85, w: 11.93, colW: [2.1, 4.4, 5.43], rowH: [0.38, ...rowsCmp.map(() => 0.55)], border: {type: 'solid', color: '1B2A35', pt: 1}, margin: [0.05, 0.12, 0.05, 0.12], objectName: 'V1 v2 table',
});
chip(s, 'LID DRIVE BEING REDESIGNED', 3.9);
footer(s, '04');
s.addNotes('Walk down the rows. v1 was a set of meshes: a bin, a flat lid slab and a box of electronics beside it. v2 hides the electronics in a plinth, adds a hinged lid driven by a servo push rod, and is built from code so every number can change.');

// 5 Why we changed it
s = pres.addSlide(); bg(s);
brand(s); title(s, '04 / PROBLEMS SOLVED', 'Six problems, six fixes');
const why = [
	['Editable', 'A mesh. Changing a servo or board size meant remodelling.', 'A script. Change one value and rebuild every part.'],
	['Hidden electronics', 'Sensor and LED holes in the bin wall, electronics box beside it.', 'Electronics sit in the base plinth, sensor in a front pod.'],
	['Moves by itself', 'A lid that sat on top with nothing to open it.', 'A hinged lid lifted by a servo push rod, stopped at 88 degrees.'],
	['No side to side sway', 'One narrow hinge let the lid rock and swing sideways.', 'Two hinges 58 mm apart, plus a lead-in chamfer on the lid lip.'],
	['Rod prints flat', 'A round rod printed standing up wobbled and was hard to print.', 'A square 3 x 3 mm rod and foot that lie flat on the bed.'],
	['Easier to print', 'Sharp edges and a lid that overhangs the bin.', '3 mm rounded corners, a flush lid, every part in its print pose.'],
];
why.forEach(([h, a, b], i) => {
	const x = 0.7 + (i % 3) * 4.05, y = 1.9 + Math.floor(i / 3) * 2.55;
	s.addShape(pres.ShapeType.roundRect, {x, y, w: 3.85, h: 2.4, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.12, objectName: `Problem ${i + 1}`});
	s.addText(h, {x: x + 0.3, y: y + 0.18, w: 3.3, h: 0.4, fontFace: HEAD, fontSize: 17, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText('WAS', {x: x + 0.3, y: y + 0.72, w: 0.55, h: 0.25, fontFace: MONO, fontSize: 10, bold: true, color: 'FF8A3D', margin: 0, isTextBox: true});
	s.addText(a, {x: x + 0.95, y: y + 0.7, w: 2.7, h: 0.65, fontFace: HEAD, fontSize: 11.5, color: DIM, margin: 0, valign: 'top', isTextBox: true});
	s.addText('NOW', {x: x + 0.3, y: y + 1.5, w: 0.55, h: 0.25, fontFace: MONO, fontSize: 10, bold: true, color: CYAN, margin: 0, isTextBox: true});
	s.addText(b, {x: x + 0.95, y: y + 1.48, w: 2.7, h: 0.8, fontFace: HEAD, fontSize: 11.5, color: TEXT, margin: 0, valign: 'top', isTextBox: true});
});
chip(s, 'ROD FIXES SUPERSEDED, SEE LATER SLIDES', 4.7);
footer(s, '05');
s.addNotes('Six problems and how each was solved. Editable: v1 was meshes, v2 is a script, proven against v1 to within 0.05 mm. Sway: the single central hinge let the lid rock, so there are now two hinges 58 mm apart. Rod: a round 3 mm rod printed standing up wobbled, so it is now square and prints lying flat with its foot on the same face.');

// 6 Designed to print
s = pres.addSlide(); bg(s);
brand(s); title(s, '05 / DESIGNED TO PRINT', 'One parameter file drives every part');
const dtp = [
	['Parametric CAD', 'Built in Python with build123d. Every dimension is a named value in params.py.'],
	['Print-ready STL', 'build_parts.py writes one STL per part, already in its print orientation.'],
	['Checked before printing', 'check_assembly.py tests clearances, hinge and stop. All checks pass.'],
	['Change a number, reprint', 'Edit params.py, rerun the scripts, print the new part.'],
];
dtp.forEach(([h, b], i) => {
	const y = 1.95 + i * 1.05;
	s.addShape(pres.ShapeType.ellipse, {x: 0.7, y: y + 0.05, w: 0.22, h: 0.22, fill: {color: CYAN}, line: {color: CYAN, width: 0}, objectName: `Dot ${i + 1}`});
	s.addText(h, {x: 1.2, y, w: 5.2, h: 0.4, fontFace: HEAD, fontSize: 19, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText(b, {x: 1.2, y: y + 0.42, w: 5.2, h: 0.55, fontFace: HEAD, fontSize: 14, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
const stats = [['0.06%', 'volume error rebuilding the v1 body in code'], ['0.049 mm', 'largest surface deviation from the v1 model'], ['0.3 mm', 'seat gap between lid and body']];
stats.forEach(([n, l], i) => {
	const y = 1.95 + i * 1.5;
	s.addShape(pres.ShapeType.roundRect, {x: 7.3, y, w: 5.33, h: 1.3, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.1, objectName: `Stat ${i + 1}`});
	s.addText(n, {x: 7.6, y: y + 0.15, w: 2.5, h: 1.0, fontFace: HEAD, fontSize: 30, bold: true, color: CYAN, margin: 0, valign: 'middle', isTextBox: true});
	s.addText(l, {x: 10.1, y: y + 0.15, w: 2.4, h: 1.0, fontFace: HEAD, fontSize: 13, color: DIM, margin: 0, valign: 'middle', isTextBox: true});
});
footer(s, '06');
s.addNotes('v1 was STL only and could not be edited. v2 recreates it in code and the recreation matches the v1 model to within 0.06 percent volume and 0.049 mm. Physical test fit is still the next step.');

// 7 Code: parameters
s = pres.addSlide(); bg(s);
brand(s); title(s, '06 / THE CAD CODE', 'One file holds every dimension');
let yy = codePanel(s, {x: 0.7, y: 1.85, w: 8.45, fs: 10, name: 'Code params servo', label: 'hardware/cad-design/v2/src/params.py', src: `@dataclass(frozen=True)
class Servo:
    """SG90 micro servo (STEP 2). Standard published dimensions."""
    body_l: float = 22.5
    body_w: float = 12.2
    body_h: float = 22.7      # body without horn
    tab_span: float = 32.5    # overall length across mounting tabs
    tab_t: float = 2.5
    tab_hole_d: float = 2.0
    shaft_offset: float = 6.0   # shaft centre from body end
    horn_arm: float = 16.0      # crank radius = rod stroke (pin in horn hole 16 mm from shaft)`});
codePanel(s, {x: 0.7, y: yy + 0.2, w: 8.45, fs: 10, name: 'Code params v1 preset', label: 'params.py  /  the v1 preset', src: `    @staticmethod
    def v1() -> "Params":
        """Numbers measured from hardware/cad-design/v1/*.stl."""
        return Params(
            wall_x=4.0, wall_y=5.0, floor_t=4.5, corner_r=0.0,`});
walkStep(s, 1, 'One value per item', 'Each component is a frozen dataclass with a default and a comment. horn_arm = 16.0 is the crank radius, which is also the rod stroke.', 9.5, 1.95, 3.2);
walkStep(s, 2, 'Change a value, rebuild', 'Every part script reads from this one Params object, so editing a number updates every part that uses it.', 9.5, 3.5, 3.2);
walkStep(s, 3, 'v1 lives on as a preset', 'Params.v1() holds numbers measured from the old STLs, so the script can rebuild v1 and prove it matches.', 9.5, 5.05, 3.2);
footer(s, '07');
s.addNotes('Start at the top with Servo. Every dimension is a field with a default and a comment. horn_arm is the crank radius, which sets the rod stroke. Then the v1 preset: the same Params class filled with numbers measured from the old meshes. That is how we proved the script reproduces v1 before changing anything.');

// 8 Code: firmware setup
s = pres.addSlide(); bg(s);
brand(s); title(s, '07 / THE FIRMWARE: SETUP', 'Wiring it up in code');
let y8 = codePanel(s, {x: 0.7, y: 1.85, w: 8.45, fs: 10, name: 'Code firmware pins', label: 'firmware/final/src/main.cpp  /  globals', src: `Adafruit_NeoPixel strip(1, 10, NEO_GRB + NEO_KHZ800); // 1 LED on GPIO10
Servo servo;`});
codePanel(s, {x: 0.7, y: y8 + 0.2, w: 8.45, fs: 10, name: 'Code firmware setup', label: 'main.cpp  /  setup()', src: `void setup() {
  Serial.begin(115200);
  Serial.println("Hello, Auto Dust Bin v3!");

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(REDD_PIN, OUTPUT);
  pinMode(GREE_PIN, OUTPUT);
  servo.attach(SERV_PIN);

  strip.begin();
  strip.setBrightness(30);
  strip.show();
  strip.setPixelColor(0, strip.Color(0,255,0)); // RED
  strip.show();
}`});
walkStep(s, 1, 'Two global objects', 'One NeoPixel strip of length 1 on GPIO10, and one Servo object that setup() attaches to its pin.', 9.5, 1.95, 3.2);
walkStep(s, 2, 'Set each pin\'s role', 'setup() runs once. Trigger and the LEDs are outputs, echo is an input, and the servo is attached to its pin.', 9.5, 3.5, 3.2);
walkStep(s, 3, 'Serial and the status pixel', 'Serial runs at 115200 for debugging, and the on-board NeoPixel on GPIO10 is dimmed to 30 and switched on.', 9.5, 5.05, 3.2);
chip(s, 'ORIGINAL FIRMWARE, REWRITTEN SINCE', 4.5);
footer(s, '08');
s.addNotes('Walk through the pin constants, then setup(): serial for debugging, pin modes, servo attach, then the single NeoPixel. Heads up: the NeoPixel colour is (0,255,0), which is green, but the comment says RED. Worth fixing the comment.');

// 8 Code: firmware sensing
s = pres.addSlide(); bg(s);
brand(s); title(s, '08 / THE FIRMWARE: SENSING', 'The ESP32-C3 listens with an ultrasonic sensor');
yy = codePanel(s, {x: 0.7, y: 1.85, w: 8.45, fs: 10, name: 'Code firmware pins', label: 'firmware/final/src/main.cpp  /  pins', src: `constexpr uint8_t TRIG_PIN = 3;
constexpr uint8_t ECHO_PIN = 1;
constexpr uint8_t REDD_PIN = 6;
constexpr uint8_t GREE_PIN = 8;
constexpr uint8_t SERV_PIN = 5;

constexpr uint8_t THRESHOLD_CM = 20; // This is the distance from sensor in cm to open lid`});
codePanel(s, {x: 0.7, y: yy + 0.2, w: 8.45, fs: 11, name: 'Code firmware measure', label: 'main.cpp  /  loop(): take a reading', src: `digitalWrite(TRIG_PIN, HIGH);
delay(10);
digitalWrite(TRIG_PIN, LOW);

int distance = pulseIn(ECHO_PIN, HIGH);
distance = distance / 58; // Converts raw input to centimetres`});
walkStep(s, 1, 'Pins, then a ping', 'Each pin is a named constant. Pulsing TRIG high for 10 ms starts an HC-SR04 measurement.', 9.5, 1.95, 3.2);
walkStep(s, 2, 'Time the echo', 'pulseIn() measures how long the ECHO pin stays high, in microseconds.', 9.5, 3.5, 3.2);
walkStep(s, 3, 'Time to centimetres', 'Dividing the echo time by 58 gives distance in cm. A reading of 0 means no echo came back.', 9.5, 5.05, 3.2);
chip(s, 'ORIGINAL FIRMWARE, REWRITTEN SINCE', 4.5);
footer(s, '09');
s.addNotes('Three lines fire the sensor, pulseIn times the echo, and dividing by 58 converts microseconds to centimetres. THRESHOLD_CM is declared at 20 cm, but the comparisons on the next slide use the literal 20.');

// 9 Code: firmware decision
s = pres.addSlide(); bg(s);
brand(s); title(s, '09 / THE FIRMWARE: DECIDING', 'Three states: error, closed, open');
codePanel(s, {x: 0.7, y: 1.85, w: 8.45, fs: 11, name: 'Code firmware logic', label: 'firmware/final/src/main.cpp  /  loop(): act on it', src: `if (distance == 0) { // sensor not working or connected
  servo.write(0);
  digitalWrite(REDD_PIN, LOW);
  digitalWrite(GREE_PIN, LOW);
  Serial.println("ERROR");
} else if (distance > 20) { // Close the bin
  servo.write(0);
  digitalWrite(REDD_PIN, HIGH);
  digitalWrite(GREE_PIN, LOW);
  Serial.println("Bin closed");
} else if (distance <= 20) { // Open the bin
  servo.write(88);
  digitalWrite(REDD_PIN, LOW);
  digitalWrite(GREE_PIN, HIGH);
  Serial.println("Bin open");
}

delay(1000); // Wait 1s`});
walkStep(s, 1, 'Error: both LEDs off', 'No echo means the sensor is unplugged or faulty, so the lid stays shut and both LEDs go dark.', 9.5, 1.95, 3.2);
walkStep(s, 2, 'Closed: red on', 'Anything further than 20 cm keeps the servo at 0 degrees, the lid down, and the red LED lit.', 9.5, 3.5, 3.2);
walkStep(s, 3, 'Open: green on', 'Within 20 cm the servo turns the crank to 88 degrees, the push rod lifts the lid, and the LEDs flip to green. The loop repeats every second.', 9.5, 5.05, 3.2);
chip(s, 'ORIGINAL FIRMWARE, REWRITTEN SINCE', 4.5);
footer(s, '10');
s.addNotes('This is the same behaviour as the reveal film: red when closed, green when open. Servo angle is the crank angle, and the lid angle follows from the push rod. The open case writes 88 degrees, matching the 88 degree lid hard stop in the CAD design.');

// 10 How it works
s = pres.addSlide(); bg(s);
brand(s); title(s, '10 / HOW IT WORKS', 'From hand to open lid in four steps');
const steps = [['SENSE', 'HC-SR04 pings. Echo returns within 20 cm.'], ['DECIDE', 'ESP32-C3 reads the echo and picks open or closed.'], ['DRIVE', 'Servo crank lifts a 3 mm rod, 16 mm stroke.'], ['LIFT', 'Rod pushes the lid 7.2 mm in front of the hinge.']];
steps.forEach(([h, b], i) => {
	const x = 0.7 + i * 3.05;
	s.addShape(pres.ShapeType.ellipse, {x, y: 2.2, w: 0.9, h: 0.9, fill: {color: PANEL}, line: {color: CYAN, width: 2}, objectName: `Step ${i + 1} marker`});
	s.addText(String(i + 1), {x, y: 2.2, w: 0.9, h: 0.9, align: 'center', valign: 'middle', fontFace: MONO, fontSize: 24, bold: true, color: CYAN, margin: 0, isTextBox: true});
	if (i < 3) s.addShape(pres.ShapeType.line, {x: x + 1.05, y: 2.65, w: 1.9, h: 0, line: {color: CYAN, width: 1.5, endArrowType: 'triangle'}, objectName: `Arrow ${i + 1}`});
	s.addText(h, {x, y: 3.35, w: 2.8, h: 0.5, fontFace: HEAD, fontSize: 22, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText(b, {x, y: 3.95, w: 2.75, h: 1.2, fontFace: HEAD, fontSize: 15, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
s.addShape(pres.ShapeType.roundRect, {x: 0.7, y: 5.6, w: 11.9, h: 1.0, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.1, objectName: 'Closing note'});
s.addText('When the hand leaves, the servo returns to 0 and the lid closes under its own weight. The rod only moves up and down, so the crank pin slides in a slot in its foot.', {x: 1.0, y: 5.65, w: 11.3, h: 0.9, fontFace: HEAD, fontSize: 15, color: TEXT, margin: 0, valign: 'middle', isTextBox: true});
chip(s, 'PUSH ROD, BEING REPLACED', 3.4);
footer(s, '11');
s.addNotes('Crank and slider. At servo 90 degrees the rod reaches about 86 degrees of lid angle, just under the 88 degree stop.');


// 11 What went wrong
s = pres.addSlide(); bg(s);
brand(s); title(s, '11 / WHAT WENT WRONG', 'The push rod jammed, and we learned why');
const wrong = [
	['Rod too tight', 'Printed channel came out tighter than the model and the rod rubbed.', 'Fit was guessed, not tested. We shrank the rod 3.0, 2.6, 2.2 mm in steps.'],
	['Pin jammed in the slot', 'The servo pushed the rod sideways and it stuck.', 'A threaded M2 pin binds in a 2.4 mm slot. The slot is now 3.6 mm.'],
	['Wrong first diagnosis', 'We blamed the servo library for a servo that did not move.', 'Overconfident. The signal was fine. The old servo was likely damaged by the jam.'],
	['Wrong servo type', 'The replacement MG90S spun nonstop.', 'It is a continuous rotation servo with no position feedback.'],
	['Fragile firmware', 'Missed hands, lid slow to close, and dead after 30 s.', 'Blocking loop and no echo timeout. Rewritten. The 30 s fault is still open.'],
	['Checks not enough', 'Every CAD check passed and it still jammed.', 'Checks see geometry, not friction or printed tolerance.'],
];
wrong.forEach(([h, a, b], i) => {
	const x = 0.7 + (i % 3) * 4.05, y = 1.9 + Math.floor(i / 3) * 2.55;
	s.addShape(pres.ShapeType.roundRect, {x, y, w: 3.85, h: 2.4, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.12, objectName: `Mistake ${i + 1}`});
	s.addText(h, {x: x + 0.3, y: y + 0.18, w: 3.3, h: 0.4, fontFace: HEAD, fontSize: 17, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText('WHAT', {x: x + 0.3, y: y + 0.72, w: 0.6, h: 0.25, fontFace: MONO, fontSize: 10, bold: true, color: ORANGE, margin: 0, isTextBox: true});
	s.addText(a, {x: x + 0.98, y: y + 0.7, w: 2.7, h: 0.7, fontFace: HEAD, fontSize: 11.5, color: DIM, margin: 0, valign: 'top', isTextBox: true});
	s.addText('WHY', {x: x + 0.3, y: y + 1.5, w: 0.6, h: 0.25, fontFace: MONO, fontSize: 10, bold: true, color: CYAN, margin: 0, isTextBox: true});
	s.addText(b, {x: x + 0.98, y: y + 1.48, w: 2.7, h: 0.85, fontFace: HEAD, fontSize: 11.5, color: TEXT, margin: 0, valign: 'top', isTextBox: true});
});
footer(s, '12');
s.addNotes('Be straight about this. Six things went wrong. The rod and slot problems were fit and tolerance: printed parts are tighter than the model and we adjusted sizes without a test print. The first firmware diagnosis was overconfident. The MG90S we bought is a continuous rotation servo, which behaves very differently from the SG90 the design was built around. The firmware was rewritten as a non blocking state machine. One fault is still open: the lid stops opening about 30 seconds after power up, and we need the serial log to diagnose it. Full write up: docs/cad/LESSONS.md.');

// 12 What we found
s = pres.addSlide(); bg(s);
brand(s); title(s, '12 / WHAT WE FOUND', 'Five findings that shape the next design');
const found = [
	['Printed fit is not model fit', 'Printed channels run 0.2 to 0.4 mm tight. Print a small coupon first.'],
	['A rod on a tilting lid loads sideways', 'Side force grows with the lid angle, so friction grows as it opens.'],
	['Too many tight joints in a row', 'Horn pin, slot, rod, two channels and the lid contact all had to line up.'],
	['Servo type changes everything', 'Positional holds an angle. Continuous needs timed moves and hard stops.'],
	['Passing checks is not proof', 'Model checks cannot see friction. Change one thing and test it.'],
];
found.forEach(([h, b], i) => {
	const y = 1.95 + i * 0.97;
	s.addShape(pres.ShapeType.ellipse, {x: 0.7, y: y + 0.05, w: 0.22, h: 0.22, fill: {color: CYAN}, line: {color: CYAN, width: 0}, objectName: `Dot ${i + 1}`});
	s.addText(h, {x: 1.2, y, w: 6.2, h: 0.4, fontFace: HEAD, fontSize: 18, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText(b, {x: 1.2, y: y + 0.41, w: 6.2, h: 0.5, fontFace: HEAD, fontSize: 13.5, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
const stats2 = [['0.5 mm', 'foot clearance to the ceiling at full stroke'], ['1.4x', 'torque margin of the crank design'], ['6.1 mm', 'SG90 body above its shaft, so the hinge axis must drop']];
stats2.forEach(([n, l], i) => {
	const y = 1.95 + i * 1.5;
	s.addShape(pres.ShapeType.roundRect, {x: 7.9, y, w: 4.73, h: 1.3, fill: {color: PANEL}, line: {color: '1B2A35', width: 1}, rectRadius: 0.1, objectName: `Finding stat ${i + 1}`});
	s.addText(n, {x: 8.15, y: y + 0.15, w: 1.9, h: 1.0, fontFace: HEAD, fontSize: 28, bold: true, color: CYAN, margin: 0, valign: 'middle', isTextBox: true});
	s.addText(l, {x: 10.05, y: y + 0.15, w: 2.45, h: 1.0, fontFace: HEAD, fontSize: 12.5, color: DIM, margin: 0, valign: 'middle', isTextBox: true});
});
footer(s, '13');
s.addNotes('Findings. One: printed holes and channels print smaller than modelled. Two: a rod pushing a tilting lid pushes sideways on itself, more as the lid opens. Three: the push rod chain had five tight fits, so it only worked sometimes. Four: a continuous servo has no position memory. Five: all the model checks passed and the build still jammed. Numbers: 0.5 mm of clearance at the top of the stroke, a torque margin of about 1.4 times for the crank on a solid lid, and the SG90 body always sticks 6.1 mm or more above its shaft, which drives the new hinge layout.');

// 13 Next design
s = pres.addSlide(); bg(s);
brand(s); title(s, '13 / NEXT DESIGN', 'Direct drive: the servo turns the lid');
chip(s, 'V3.1 MODELLED, COUPON TESTED ONCE', 4.2);
// schematic (not to scale)
s.addText('SIDE VIEW, SCHEMATIC, NOT TO SCALE', {x: 0.7, y: 1.85, w: 6.2, h: 0.3, fontFace: MONO, fontSize: 10, color: DIM, charSpacing: 2, margin: 0, isTextBox: true});
s.addShape(pres.ShapeType.roundRect, {x: 2.6, y: 4.1, w: 4.2, h: 2.4, fill: {color: '0A1117'}, line: {color: '2A3E4B', width: 1.25}, rectRadius: 0.05, objectName: 'Bin outline'});
s.addText('BIN', {x: 3.6, y: 5.0, w: 2.2, h: 0.4, fontFace: MONO, fontSize: 14, color: DIM, align: 'center', margin: 0, isTextBox: true});
s.addShape(pres.ShapeType.roundRect, {x: 0.9, y: 4.1, w: 1.7, h: 2.4, fill: {color: PANEL}, line: {color: CYAN, width: 1.5}, rectRadius: 0.05, objectName: 'Rear column'});
s.addText('REAR COLUMN\nWITH SERVO', {x: 0.95, y: 5.35, w: 1.6, h: 0.7, fontFace: MONO, fontSize: 9.5, color: CYAN, align: 'center', valign: 'middle', margin: 0, isTextBox: true});
s.addShape(pres.ShapeType.rect, {x: 0.9, y: 3.95, w: 5.9, h: 0.13, fill: {color: '5A7A88'}, line: {color: '5A7A88', width: 0}, objectName: 'Lid closed'});
s.addText('Lid closed', {x: 3.9, y: 3.62, w: 2.5, h: 0.28, fontFace: HEAD, fontSize: 11, color: DIM, align: 'right', margin: 0, isTextBox: true});
s.addShape(pres.ShapeType.line, {x: 1.75, y: 2.35, w: 1.45, h: 2.35, flipV: true, line: {color: CYAN, width: 3, dashType: 'dash'}, objectName: 'Lid open'});
s.addText('Lid open, 88 degrees max', {x: 3.35, y: 2.3, w: 3.2, h: 0.3, fontFace: HEAD, fontSize: 11, color: CYAN, margin: 0, isTextBox: true});
s.addShape(pres.ShapeType.ellipse, {x: 1.53, y: 4.5, w: 0.44, h: 0.44, fill: {color: CYAN}, line: {color: BG, width: 2}, objectName: 'Servo shaft'});
s.addText('Servo shaft = hinge axis, below the rim', {x: 0.7, y: 6.62, w: 6.2, h: 0.3, fontFace: HEAD, fontSize: 11.5, color: TEXT, margin: 0, isTextBox: true});
const nd = [
	['One joint, no rod', 'The shaft sits on the hinge axis and the horn is screwed to a lid arm. No rod, slot or channel to jam.'],
	['Hinge axis drops below the rim', 'The servo body rises above its shaft, so the axis sits 15 mm below the rim. Lid arms swing in slots, and the slot wall is the hard stop.'],
	['Both servo types', 'Positional: write 88 degrees. Continuous: a timed move into a hard stop at each end.'],
	['More torque margin', 'About 3x on a solid lid and 6x at light infill, against 1.4x for the crank. Estimates, not yet measured.'],
];
nd.forEach(([h, b], i) => walkStep(s, i + 1, h, b, 7.3, 1.95 + i * 1.2, 5.33));
footer(s, '14');
s.addNotes('Designed in CAD as v3.1 and test printed once as a small coupon (next slide). The servo shaft is the hinge, so there is no rod, no slot and no channel. Because the servo body stands above its shaft, the hinge axis has to move below the rim, 15 mm in the current model, and the lid gets arms that swing in slots in the rear column. We decided to support both servo types, with the continuous one in mind, and the bin body, lid, tray and plinth will be reprinted. The picture is a schematic only. Full write up: docs/cad/DESIGN-v3.md and docs/cad/REDESIGN-direct-drive.md.');

// 14 First print of the new design
s = pres.addSlide(); bg(s);
brand(s); title(s, '14 / FIRST PRINT OF THE NEW DESIGN', 'The arm works. The servo did not fit.');
chip(s, 'COUPON PRINTED 16 DEC', 3.3);
const photos = [
	['out/photos/coupon_servo.jpg', 'Servo on the coupon: it will not sit in the pocket', 'Photo of the real servo resting on top of the printed coupon, not seated in its pocket'],
	['out/photos/calipers.jpg', 'Measuring the real servo: 32.3 mm across the tabs', 'Photo of calipers reading 32.3 mm across the mounting tabs of the micro servo'],
	['out/photos/coupon_arm.jpg', 'Printed lid arm in its slot: it swings well', 'Photo of the printed coupon with the lid arm sitting in its slot'],
];
photos.forEach(([path, cap, alt], i) => {
	const x = 0.7 + i * 2.97;
	s.addImage({path, x, y: 1.85, w: 2.775, h: 3.7, altText: alt});
	s.addText(cap, {x, y: 5.62, w: 2.775, h: 0.7, fontFace: HEAD, fontSize: 11.5, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
s.addShape(pres.ShapeType.roundRect, {x: 9.75, y: 1.85, w: 2.88, h: 3.7, fill: {color: PANEL}, line: {color: ORANGE, width: 1.5}, rectRadius: 0.1, objectName: 'Why it failed'});
s.addText('WHY IT FAILED', {x: 9.95, y: 1.98, w: 2.5, h: 0.3, fontFace: MONO, fontSize: 11, bold: true, color: ORANGE, charSpacing: 2, margin: 0, isTextBox: true});
s.addText([
	{text: 'Our servo model was a guess.', options: {bold: true, color: TEXT, breakLine: true}},
	{text: 'The real one has a round boss around the shaft, a tab about 3 mm closer to the top, and a shaft 1.6 mm further from the end.', options: {color: DIM, breakLine: true}},
	{text: ' ', options: {breakLine: true}},
	{text: 'The CAD checks still passed.', options: {bold: true, color: TEXT, breakLine: true}},
	{text: 'They tested the final position with the wrong servo. The model is fixed and now also slides the servo in from the back.', options: {color: DIM}},
], {x: 9.95, y: 2.4, w: 2.5, h: 3.8, fontFace: HEAD, fontSize: 12, margin: 0, valign: 'top', paraSpaceAfter: 2, isTextBox: true});
footer(s, '15');
s.addNotes('First physical test of the direct drive design, a small coupon that carries the servo pocket and one lid arm. The good news: the lid arm swings smoothly in its slot, so the arm and slot design works. The bad news: the servo does not fit. We had modelled it from datasheet numbers. Photos of the real servo showed a raised round boss around the shaft that the model did not have, a mounting tab 3 mm closer to the top than we assumed, and a shaft 1.6 mm further from the end. The model has been corrected using measurements from these photos and now has a check that slides the servo in from the back, with controls that fail on the old wrong numbers. The corrected coupon is ready to print. Lesson: measure the real part before modelling around it. Details: docs/cad/SERVO-MEASUREMENTS.md.');

// 15 Where we are
s = pres.addSlide(); bg(s);
brand(s); title(s, '15 / WHERE WE ARE', 'Paused here. The next print is ready.');
chip(s, 'PAUSED FOR THE BREAK', 3.1);
const plan = [
	[true, 'Print a coupon: servo pocket and lid arm', 'Arm works, servo did not fit'],
	[true, 'Measure the real servo and fix the model', 'New numbers, slide in check added'],
	[false, 'Reprint the coupon and test the servo', 'Next. File is ready'],
	[false, 'Measure the horn, then print lid, body, tray', 'Horn size is still an estimate'],
	[false, 'Tune open and close times, run 100 cycles', 'Firmware needs updating for direct drive'],
	[false, 'Update the deck and re-render the video', 'After the new design is tested'],
];
plan.forEach(([done, t2, note], i) => {
	const y = 1.95 + i * 0.78;
	s.addShape(pres.ShapeType.ellipse, {x: 0.7, y, w: 0.5, h: 0.5, fill: {color: done ? CYAN : PANEL}, line: {color: CYAN, width: 1.5}, objectName: `Plan marker ${i + 1}`});
	s.addText(done ? 'OK' : String(i + 1), {x: 0.7, y, w: 0.5, h: 0.5, align: 'center', valign: 'middle', fontFace: MONO, fontSize: done ? 12 : 15, bold: true, color: done ? BG : CYAN, margin: 0, isTextBox: true});
	s.addText(t2, {x: 1.45, y: y - 0.04, w: 5.8, h: 0.34, fontFace: HEAD, fontSize: 15.5, bold: done, color: TEXT, margin: 0, valign: 'middle', isTextBox: true});
	s.addText(note, {x: 1.45, y: y + 0.28, w: 5.8, h: 0.28, fontFace: HEAD, fontSize: 11.5, color: DIM, margin: 0, valign: 'middle', isTextBox: true});
});
s.addShape(pres.ShapeType.roundRect, {x: 7.8, y: 1.95, w: 4.83, h: 2.15, fill: {color: PANEL}, line: {color: CYAN, width: 1.25}, rectRadius: 0.12, objectName: 'Ready note'});
s.addText('READY TO PRINT', {x: 8.1, y: 2.1, w: 4.3, h: 0.3, fontFace: MONO, fontSize: 12, bold: true, color: CYAN, charSpacing: 2, margin: 0, isTextBox: true});
s.addText('Corrected model, slicer plates and a step by step test sheet are in the repo, branch feat-cad-v3. Coupon first (about an hour), then the lid and tray, then the body.', {x: 8.1, y: 2.5, w: 4.3, h: 1.5, fontFace: HEAD, fontSize: 13.5, color: TEXT, margin: 0, valign: 'top', isTextBox: true});
s.addShape(pres.ShapeType.roundRect, {x: 7.8, y: 4.3, w: 4.83, h: 2.25, fill: {color: PANEL}, line: {color: ORANGE, width: 1.75}, rectRadius: 0.12, objectName: 'Video note'});
s.addText('THE VIDEO NEEDS UPDATING', {x: 8.1, y: 4.45, w: 4.3, h: 0.3, fontFace: MONO, fontSize: 12, bold: true, color: ORANGE, charSpacing: 2, margin: 0, isTextBox: true});
s.addText('The reveal film still shows the push rod ("One servo. One rod. Zero touch."). Do not publish it as final. Re-render after the direct drive is tested.', {x: 8.1, y: 4.85, w: 4.3, h: 1.6, fontFace: HEAD, fontSize: 13, color: DIM, margin: 0, valign: 'top', isTextBox: true});
footer(s, '16');
s.addNotes('Where the project stands. Two steps are done: the first coupon print and the model fix. We are pausing here for now. The corrected files are in the repo on branch feat-cad-v3, with plates ready to slice and a test sheet, so the next print can happen over the break. The horn size is still an estimate and needs measuring before the lid is printed. The firmware has not been updated for the direct drive lid yet. The film and this deck still describe the push rod in places and need a final pass once the new design is tested.');

if (hasClassmate) {
	s = pres.addSlide(); bg(s);
	brand(s); title(s, '16 / ANOTHER BIN', 'A classmate built one too');
	s.addImage({path: CLASSMATE_PHOTO, x: 0.7, y: 1.85, w: 7.2, h: 4.75, sizing: {type: 'contain', w: 7.2, h: 4.75}, altText: "A classmate's bin, designed in Tinkercad and nearly fully assembled"});
	const cm = [
		['Designed in Tinkercad', 'A different route to the same idea: a bin that opens on its own.'],
		['Nearly assembled', 'Built and put together by a classmate, close to finished.'],
		['Our route', 'Parametric code in Python, with checks before every print.'],
	];
	cm.forEach(([h, b], i) => walkStep(s, i + 1, h, b, 8.4, 1.95 + i * 1.5, 4.2));
	footer(s, '17');
	s.addNotes("A classmate designed his own bin in Tinkercad and has almost finished assembling it. Tinkercad is quick and visual. Ours is parametric code, which lets us change one number and rebuild every part, and run checks before printing.");
}

// 3 Specs
const specKick = hasClassmate ? '17' : '16';
s = pres.addSlide(); bg(s);
brand(s); title(s, `${specKick} / TECHNICAL SPECS`, 'The numbers behind the print');
const rows = [
	['Controller', 'ESP32-C3, external 5 V supply, common ground'],
	['Sensor', 'HC-SR04 (TRIG GPIO 3, ECHO via level shifter to GPIO 1)'],
	['Actuator', 'Micro 9g servo on GPIO 5. Printed v2: 16 mm crank and push rod. v3.1: direct drive, 0 to 88 degrees'],
	['Status LEDs', 'Red GPIO 6 (closed), green GPIO 8 (open)'],
	['Open threshold', '20 cm (firmware)'],
	['Bin cavity', '72 x 92 x 116 mm'],
	['Overall', 'Printed v2: 86 x 126.8 mm, 155 mm to rim. v3.1 (not yet printed): 86 x 130.3 mm, 155 mm to rim'],
	['Lid', '6 mm plate, 2 mm locating lip, 0.3 mm gap, 88 degree stop'],
	['Torque margin', 'Crank about 1.4x solid, over 3x light infill. Direct drive about 3x and 6x (estimates)'],
];
const tbl = rows.map(([a, b]) => [
	{text: a, options: {fontFace: MONO, fontSize: 13, color: CYAN, bold: true}},
	{text: b, options: {fontFace: HEAD, fontSize: 14, color: TEXT}},
]);
s.addTable(tbl, {x: 0.7, y: 1.95, w: 11.9, colW: [2.6, 9.3], rowH: 0.52, fill: {color: PANEL}, border: {type: 'solid', pt: 0.75, color: '1B2A35'}, valign: 'middle', margin: [0, 0.2, 0, 0.2]});
chip(s, 'PRINTED BUILD IS V2, V3.1 IN CAD', 4.4);
footer(s, String(Number(specKick) + 1));
s.addNotes('Numbers come from params.py, test-results.md and the CAD design notes. Torque margin is an estimate: lid about 95 g solid PLA, about 7.9 N to hold, SG90 gives about 11 N at the crank.');

await pres.writeFile({fileName: 'out/auto-dustbin-deck.pptx'});
console.log('wrote out/auto-dustbin-deck.pptx');
