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
footer(s, '11');
s.addNotes('Crank and slider. At servo 90 degrees the rod reaches about 86 degrees of lid angle, just under the 88 degree stop.');

// 3 Specs
s = pres.addSlide(); bg(s);
brand(s); title(s, '11 / TECHNICAL SPECS', 'The numbers behind the print');
const rows = [
	['Controller', 'ESP32-C3, external 5 V supply, common ground'],
	['Sensor', 'HC-SR04 (TRIG GPIO 3, ECHO via level shifter to GPIO 1)'],
	['Actuator', 'SG90 servo on GPIO 5, 0 to 90 degrees, 16 mm crank'],
	['Status LEDs', 'Red GPIO 6 (closed), green GPIO 8 (open)'],
	['Open threshold', '20 cm (firmware)'],
	['Bin cavity', '72 x 92 x 116 mm'],
	['Overall', '86 x 126.8 mm footprint, 155 mm to rim, 161 mm with lid'],
	['Lid', '6 mm plate, 2 mm locating lip, 0.3 mm gap, 88 degree stop'],
	['Torque margin', 'About 1.4x solid, over 3x at 15 to 20% infill (estimate)'],
];
const tbl = rows.map(([a, b]) => [
	{text: a, options: {fontFace: MONO, fontSize: 13, color: CYAN, bold: true}},
	{text: b, options: {fontFace: HEAD, fontSize: 14, color: TEXT}},
]);
s.addTable(tbl, {x: 0.7, y: 1.95, w: 11.9, colW: [2.6, 9.3], rowH: 0.52, fill: {color: PANEL}, border: {type: 'solid', pt: 0.75, color: '1B2A35'}, valign: 'middle', margin: [0, 0.2, 0, 0.2]});
footer(s, '12');
s.addNotes('Numbers come from params.py, test-results.md and the CAD design notes. Torque margin is an estimate: lid about 95 g solid PLA, about 7.9 N to hold, SG90 gives about 11 N at the crank.');

await pres.writeFile({fileName: 'out/auto-dustbin-deck.pptx'});
console.log('wrote out/auto-dustbin-deck.pptx');
