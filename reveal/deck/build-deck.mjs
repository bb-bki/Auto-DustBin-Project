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
s.addNotes('Four features. The firmware opens the lid at 20 cm or closer; the 88 degree stop sits just beyond the 86 degrees the rod reaches at servo 90.');

// 3 Specs
s = pres.addSlide(); bg(s);
brand(s); title(s, '02 / TECHNICAL SPECS', 'What is inside the numbers');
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
footer(s, '03');
s.addNotes('Numbers come from params.py, test-results.md and the CAD design notes. Torque margin is an estimate: lid about 95 g solid PLA, about 7.9 N to hold, SG90 gives about 11 N at the crank.');

// 4 How it works
s = pres.addSlide(); bg(s);
brand(s); title(s, '03 / HOW IT WORKS', 'From hand to open lid in four steps');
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
footer(s, '04');
s.addNotes('Crank and slider. At servo 90 degrees the rod reaches about 86 degrees of lid angle, just under the 88 degree stop.');

// 5 How we made it
s = pres.addSlide(); bg(s);
brand(s); title(s, '04 / HOW WE MADE IT', 'One parameter file, from CAD to film');
s.addImage({path: 'out/stills/anatomy.jpg', x: 7.3, y: 1.95, w: 5.33, h: 3.0, altText: 'Exploded sensor module from the reveal film'});
const flow = [
	['Research', 'Lab notes on the sensor, servo and hysteresis'],
	['Parametric CAD', 'build123d, every dimension in params.py'],
	['Automated checks', 'check_assembly.py: clearances, hinge, stop all pass'],
	['3D print and GLB', 'STL parts for printing, coloured GLB for viewing'],
	['Reveal film', 'Remotion + Three.js, 58 s at 30 fps, KangaLife branded'],
];
flow.forEach(([h, b], i) => {
	const y = 1.95 + i * 0.88;
	s.addText(String(i + 1), {x: 0.7, y, w: 0.5, h: 0.5, fontFace: MONO, fontSize: 18, bold: true, color: CYAN, margin: 0, isTextBox: true});
	s.addText(h, {x: 1.3, y, w: 5.6, h: 0.35, fontFace: HEAD, fontSize: 18, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText(b, {x: 1.3, y: y + 0.36, w: 5.6, h: 0.4, fontFace: HEAD, fontSize: 14, color: DIM, margin: 0, isTextBox: true});
});
s.addText('The reveal: studio light from drei Lightformers, spring-driven explode, a servo, rod and lid mechanism driven by real hinge maths, and SVG callouts projected from the same camera maths as the 3D scene.', {x: 7.3, y: 5.2, w: 5.33, h: 1.3, fontFace: HEAD, fontSize: 14, color: DIM, margin: 0, valign: 'top', isTextBox: true});
footer(s, '05');
s.addNotes('Because the callouts use the same camera function as the renderer, they stay locked to the sensor, lid lip and bin body through the explode.');

// 6 Open items
s = pres.addSlide(); bg(s);
brand(s); title(s, '05 / NEXT', 'Open items before the build is final');
const items = [
	['Firmware servo angle', 'main.cpp writes 104 degrees. With this crank that jams the slot. Use 90 or less.'],
	['Hysteresis', 'Research plans a 20 to 30 cm band. Final firmware opens at 20 cm and closes above it.'],
	['Test fit', 'Estimated values (servo tabs, USB-C height, lead reach) need a printed check.'],
	['Paperwork', 'Terminal mapping and the lab test results table are still blank.'],
];
items.forEach(([h, b], i) => {
	const y = 2.0 + i * 1.2;
	s.addShape(pres.ShapeType.ellipse, {x: 0.7, y: y + 0.1, w: 0.22, h: 0.22, fill: {color: CYAN}, line: {color: CYAN, width: 0}, objectName: `Dot ${i + 1}`});
	s.addText(h, {x: 1.2, y, w: 4.2, h: 0.5, fontFace: HEAD, fontSize: 20, bold: true, color: TEXT, margin: 0, isTextBox: true});
	s.addText(b, {x: 5.5, y, w: 7.1, h: 0.9, fontFace: HEAD, fontSize: 15, color: DIM, margin: 0, valign: 'top', isTextBox: true});
});
footer(s, '06');
s.addNotes('Items come from docs/cad/DESIGN.md and the firmware. None block the reveal; all block calling the build final.');

await pres.writeFile({fileName: 'out/auto-dustbin-deck.pptx'});
console.log('wrote out/auto-dustbin-deck.pptx');
