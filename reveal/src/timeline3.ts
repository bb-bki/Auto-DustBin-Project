import {Easing, interpolate, spring, useCurrentFrame} from 'remotion';
import {BEATS, HITS} from './beats';
import * as THREE from 'three';

/** Single source of truth for the long reveal (58 s). 3D scene and 2D overlay both read from here. */
export const FPS = 30;
export const DURATION = 1740;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const S = 0.01;

export type Vec3 = [number, number, number];
export type Group = 'base' | 'elec' | 'drive' | 'body' | 'sensor' | 'lid';

export const GROUPS: Record<Group, string[]> = {
	base: ['plinth', 'tray'],
	elec: ['pcb', 'terminal', 'esp', 'usb', 'shifter'],
	drive: ['servo', 'horn'],
	body: ['body', 'cover', 'logo_plate', 'logo_leds'],
	sensor: ['sensor_plate', 'hcsr04_pcb', 'can', 'led'],
	lid: ['lid', 'hinge_pin'],
};

// ----------------------------------------------------------------------- shots
export const SHOT = {
	tease: [0, 300],
	pullout: [300, 540],
	mech: [540, 840],
	anatomy: [840, 1500],
	finale: [1500, 1740],
} as const;

/** Bottom-to-top tour. Each stage is 90 frames. */
export const STAGE_START = 930;
export const STAGE_LEN = 90;
export const STAGE_GROUPS: Group[][] = [['base'], ['elec'], ['body'], ['sensor'], ['drive'], ['lid']];
export const stageRange = (k: number): [number, number] => [STAGE_START + k * STAGE_LEN, STAGE_START + (k + 1) * STAGE_LEN];

// ----------------------------------------------------------------------- helpers
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoothstep = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const sp = (frame: number, start: number, dur: number, clamp = false) =>
	frame < start
		? 0
		: spring({frame: frame - start, fps: FPS, durationInFrames: dur, config: {damping: 14, stiffness: 80, mass: 1, overshootClamping: clamp}});

/** 1 inside [a,b] with soft edges of width e. */
export const window_ = (f: number, a: number, b: number, e = 12) => smoothstep(a, a + e, f) * (1 - smoothstep(b - e, b, f));


// ----------------------------------------------------------------------- music sync
/** The animation was authored on an "old" frame clock. A piecewise-linear warp maps render frames (music time)
 *  onto that clock so every cut, spring start and tour stage lands on a beat of the soundtrack. */
const nearestBeat = (m: number) => BEATS.reduce((b, v, i) => (Math.abs(v - m) < Math.abs(BEATS[b] - m) ? i : b), 0);
export const IC = nearestBeat(9.59 * 30); // beat of the cut to the pull-out
const M0 = IC + 19; // beat of the cut to the mechanism
export const IA = M0 + 27; // beat of the cut to the anatomy shot
const ANCH: [number, number][] = [
	[0, 0], [300, BEATS[IC]], [400, BEATS[IC + 8]], [540, BEATS[M0]],
	[585, BEATS[M0 + 4]], [630, BEATS[M0 + 8]], [660, BEATS[M0 + 11]], [735, BEATS[M0 + 18]], [840, BEATS[IA]],
	[930, BEATS[IA + 6]], [1020, BEATS[IA + 13]], [1110, BEATS[IA + 20]], [1200, BEATS[IA + 27]],
	[1290, BEATS[IA + 34]], [1380, BEATS[IA + 41]], [1470, BEATS[IA + 48]], [1500, BEATS[IA + 51]], [1740, 1740],
];
const lerpA = (x: number, from: 0 | 1) => {
	const to = 1 - from;
	if (x <= ANCH[0][from]) return ANCH[0][to];
	for (let i = 0; i < ANCH.length - 1; i++) {
		const a = ANCH[i];
		const b = ANCH[i + 1];
		if (x <= b[from]) return a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
	}
	return ANCH[ANCH.length - 1][to];
};
/** render frame (music time) -> animation frame */
export const warp = (m: number) => lerpA(m, 1);
/** animation frame -> render frame */
export const unwarp = (f: number) => lerpA(f, 0);
/** animation frame at which beat i of the track lands */
/** The track has 123 detected beats; the finale text needs a few more, so continue the grid at the average spacing. */
const beatAt = (i: number) => (i < BEATS.length ? BEATS[i] : BEATS[BEATS.length - 1] + (i - (BEATS.length - 1)) * 12.3);
export const ob = (i: number) => warp(beatAt(i));
export const useAnimFrame = () => warp(useCurrentFrame());

/** 0..1 flash that decays after each strong onset of the track (works on the animation clock). */
export const pulse = (f: number) => {
	if (f >= 1700) return 0;
	const m = unwarp(f);
	let v = 0;
	for (const [h, s] of HITS) {
		if (h > m) break;
		if (m - h > 24 || s < 0.28) continue;
		v = Math.max(v, Math.min(1, s * 1.2) * Math.exp(-(m - h) / 6));
	}
	return v;
};

// ----------------------------------------------------------------------- lid mechanism
export const LID_MAX = 88; // degrees, the working limit of the v3 direct drive
export const HINGE: Vec3 = [0, 55.1, 140];

/** Lid opening in degrees. Starts closed at both the pull-out cut and the mechanism cut. The servo horn turns with the lid. */
export const lidAngle = (f: number) => {
	if (f >= 400 && f < 540) return LID_MAX * sp(f, 400, 50, true);
	if (f >= 540 && f < 840) return LID_MAX * sp(f, 630, 70, true);
	return 0;
};

/** LED state: 0 = closed (red), 1 = open (green). Follows the lid, with a short demo in the sensor stage. */
export const ledOpen = (f: number) => {
	let o = lidAngle(f) / LID_MAX;
	if (f >= 1290 && f <= 1400) o = Math.max(o, smoothstep(ob(IA + 36), ob(IA + 36) + 8, f) * (1 - smoothstep(ob(IA + 40), ob(IA + 40) + 8, f)));
	return o;
};
export const ledLevels = (f: number) => {
	const o = ledOpen(f);
	const fade = smoothstep(0, 20, f);
	const red = (1 - smoothstep(0, 0.2, o)) * (2.0 + 0.35 * Math.sin((2 * Math.PI * f) / 45));
	const green = smoothstep(0.12, 0.5, o) * 2.6;
	const pu = 1 + 0.5 * pulse(f);
	return {red: red * fade * pu, green: green * fade * pu};
};

// ----------------------------------------------------------------------- explode
const OUT: Record<string, [number, number]> = {lid: [ob(IA), 70], sensor: [ob(IA + 1), 70], body: [ob(IA + 2), 70], drive: [ob(IA + 3), 70], elec: [ob(IA + 4), 70]};
const BACK: Record<string, [number, number]> = {elec: [ob(IA + 51), 56], drive: [ob(IA + 52), 56], body: [ob(IA + 53), 56], sensor: [ob(IA + 54), 56], lid: [ob(IA + 55), 56]};
const LIFT: Record<string, number> = {elec: 50, drive: 300, body: 250, lid: 350};
const SENSOR_EXTRA = 52;
const SENSOR_PULL = 45;
const prog = (f: number, k: string) => sp(f, OUT[k][0], OUT[k][1]) * (1 - sp(f, BACK[k][0], BACK[k][1], true));

export const offsets = (f: number): Record<Group, Vec3> => {
	const pb = prog(f, 'body');
	const ps = prog(f, 'sensor');
	const yf = smoothstep(0, 0.3, ps);
	const zf = smoothstep(0.25, 1, ps);
	return {
		base: [0, 0, 0],
		elec: [0, 0, LIFT.elec * prog(f, 'elec')],
		drive: [0, 0, LIFT.drive * prog(f, 'drive')],
		body: [0, 0, LIFT.body * pb],
		sensor: [0, -SENSOR_PULL * yf, LIFT.body * pb + SENSOR_EXTRA * zf],
		lid: [0, 0, LIFT.lid * prog(f, 'lid')],
	};
};

// ----------------------------------------------------------------------- opacity / focus
export const ghostMech = (f: number) => window_(f, SHOT.mech[0], SHOT.mech[1], 14);
export const tourWeight = (f: number) => smoothstep(930, 952, f) * (1 - smoothstep(1468, 1492, f));
export const focusOf = (f: number, g: Group) => {
	let h = 0;
	STAGE_GROUPS.forEach((gs, k) => {
		if (gs.includes(g)) {
			const [a, b] = stageRange(k);
			h = Math.max(h, window_(f, a, b, 22));
		}
	});
	return h;
};
export const groupOpacity = (f: number, g: Group) => {
	let o = 1 - 0.86 * tourWeight(f) * (1 - focusOf(f, g));
	const gm = ghostMech(f);
	if (g === 'body') o = Math.min(o, 1 - 0.9 * gm);
	if (g === 'base') o = Math.min(o, 1 - 0.9 * gm);
	// plinth hides the electronics while exploded
	if (g === 'base') o = Math.min(o, 1 - 0.7 * smoothstep(840, 900, f) * (1 - smoothstep(1480, 1530, f)) * (1 - focusOf(f, 'base')));
	return o;
};

// ----------------------------------------------------------------------- camera
type Pose = {d: number; az: number; h: number; th: number; tx: number; fov: number; roll: number; ox: number; oy: number};
const P = (d: number, az: number, h: number, th: number, tx = 0, fov = 30, roll = 0, ox = 0, oy = 0): Pose => ({d, az, h, th, tx, fov, roll, ox, oy});
const CH: (keyof Pose)[] = ['d', 'az', 'h', 'th', 'tx', 'fov', 'roll', 'ox', 'oy'];

const KEYS: Record<keyof typeof SHOT, [number, Pose][]> = {
	tease: [
		[0, P(262, -80, 122, 151, 0, 25, -2.2)],
		[300, P(232, 62, 205, 150, 0, 23.5, 0.6)],
	],
	pullout: [
		[300, P(215, -8, 122, 138, 0, 30)],
		[540, P(840, 16, 235, 96, 0, 30)],
	],
	mech: [
		[540, P(680, 78, 150, 158, 0, 30)],
		[840, P(620, 102, 165, 162, 0, 30)],
	],
	anatomy: [
		[840, P(1150, 18, 320, 235)],
		[926, P(1100, 26, 330, 245)],
		[966, P(430, 28, 140, 30)],
		[1014, P(440, 37, 152, 34)],
		[1056, P(380, -22, 200, 85)],
		[1104, P(392, -30, 208, 88)],
		[1146, P(600, -25, 390, 350)],
		[1194, P(612, -32, 397, 352)],
		[1236, P(330, 10, 450, 430)],
		[1284, P(342, 17, 456, 430)],
		[1326, P(330, 125, 500, 440, 0, 30, 0, 25, 50)],
		[1374, P(342, 138, 506, 440, 0, 30, 0, 25, 50)],
		[1416, P(520, -30, 580, 510)],
		[1470, P(532, -37, 586, 512)],
	],
	finale: [
		[1500, P(540, -36, 590, 515)],
		[1590, P(1100, 5, 380, 230, -60)],
		[1700, P(620, 30, 160, 95, -114)],
		[1740, P(620, 30, 160, 95, -114)],
	],
};
// the tour and the finale are one continuous camera move
const ALL_ANAT = [...KEYS.anatomy, ...KEYS.finale];

/** Monotone cubic (Fritsch-Carlson) per channel: velocity is continuous through the keys, so holds become
 *  slow drifts that carry momentum instead of hard stops, and there is no overshoot past any key. */
const monotone = (keys: [number, Pose][], f: number): Pose => {
	const n = keys.length;
	const ft = Math.min(Math.max(f, keys[0][0]), keys[n - 1][0]);
	let i = 0;
	while (i < n - 2 && ft >= keys[i + 1][0]) i++;
	const out = {} as Pose;
	for (const c of CH) {
		const x = keys.map((k) => k[0]);
		const y = keys.map((k) => k[1][c]);
		const slope = (k: number) => (y[k + 1] - y[k]) / (x[k + 1] - x[k]);
		const tan = (k: number) => {
			if (k === 0 || k === n - 1) return 0; // start and end at rest
			const s0 = slope(k - 1);
			const s1 = slope(k);
			if (s0 * s1 <= 0) return 0;
			const w0 = 2 * (x[k + 1] - x[k]) + (x[k] - x[k - 1]);
			const w1 = (x[k + 1] - x[k]) + 2 * (x[k] - x[k - 1]);
			return (w0 + w1) / (w0 / s0 + w1 / s1);
		};
		const h = x[i + 1] - x[i];
		const t = (ft - x[i]) / h;
		const t2 = t * t;
		const t3 = t2 * t;
		out[c] = (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * tan(i) + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * tan(i + 1);
	}
	return out;
};

const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
	const o = {} as Pose;
	for (const c of CH) o[c] = a[c] + (b[c] - a[c]) * t;
	return o;
};
// tease: eases in from black and is still gliding at the cut; pull-out leaves with a little momentum
// and lands softly; mechanism orbit is an almost constant slow move
const EASE = {
	tease: Easing.bezier(0.42, 0, 0.62, 0.86),
	pullout: Easing.bezier(0.3, 0.12, 0.16, 1),
	mech: Easing.bezier(0.22, 0.12, 0.3, 0.94),
};

/** Very low amplitude "breathing" so long tour shots never sit perfectly still. Off at the cuts and in the end hold. */
const breathe = (f: number): Partial<Pose> => {
	const w = window_(f, 548, 836, 40) + window_(f, 846, 1680, 60);
	const tt = (2 * Math.PI * f) / FPS;
	return {az: w * 0.7 * Math.sin(tt / 7.3), h: w * 3 * Math.sin(tt / 5.1 + 1.3), roll: w * 0.25 * Math.sin(tt / 6.2 + 0.4)};
};

export const cameraPose = (f: number): Pose => {
	let p: Pose;
	if (f < SHOT.mech[1]) {
		const shot: keyof typeof EASE = f < SHOT.tease[1] ? 'tease' : f < SHOT.pullout[1] ? 'pullout' : 'mech';
		const [[fa, a], [fb, b]] = KEYS[shot];
		p = lerpPose(a, b, EASE[shot](clamp01((f - fa) / (fb - fa))));
	} else {
		p = monotone(ALL_ANAT, f);
	}
	const br = breathe(f);
	return {...p, az: p.az + (br.az ?? 0), h: p.h + (br.h ?? 0), roll: p.roll + (br.roll ?? 0)};
};

export const cameraAt = (f: number) => {
	const p = cameraPose(f);
	const az = THREE.MathUtils.degToRad(p.az);
	const right = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az)).multiplyScalar(p.tx * S);
	const at = new THREE.Vector3(p.ox * S, 0, -p.oy * S);
	const position = new THREE.Vector3(Math.sin(az) * p.d * S, p.h * S, Math.cos(az) * p.d * S).add(right).add(at);
	const target = new THREE.Vector3(0, p.th * S, 0).add(right).add(at);
	
	return {position, target, fov: p.fov, roll: THREE.MathUtils.degToRad(p.roll)};
};

export const projectToScreen = (pMm: Vec3, f: number) => {
	const {position, target, fov, roll} = cameraAt(f);
	const cam = new THREE.PerspectiveCamera(fov, WIDTH / HEIGHT, 1, 600);
	cam.position.copy(position);
	cam.lookAt(target);
	cam.rotateZ(roll);
	cam.updateMatrixWorld(true);
	cam.updateProjectionMatrix();
	const v = new THREE.Vector3(pMm[0], pMm[2], -pMm[1]).multiplyScalar(S);
	v.project(cam);
	return {x: (v.x * 0.5 + 0.5) * WIDTH, y: (1 - (v.y * 0.5 + 0.5)) * HEIGHT};
};

/** Rotate a CAD point on the lid about the hinge axis by the current lid angle. */
export const lidPoint = (p: Vec3, f: number): Vec3 => {
	const a = -THREE.MathUtils.degToRad(lidAngle(f));
	const dy = p[1] - HINGE[1];
	const dz = p[2] - HINGE[2];
	return [p[0], HINGE[1] + dy * Math.cos(a) - dz * Math.sin(a), HINGE[2] + dy * Math.sin(a) + dz * Math.cos(a)];
};
