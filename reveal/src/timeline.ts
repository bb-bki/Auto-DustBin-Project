import {Easing, interpolate, spring} from 'remotion';
import * as THREE from 'three';

/**
 * Single source of truth for the whole reveal.
 * The 3D scene, the SVG callouts and the HUD all read from here, so the 2D overlay
 * can project the exact same 3D points the renderer draws (no drift between them).
 */
export const FPS = 30;
export const DURATION = 360;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const FOV = 30;
/** CAD is in millimetres. 1 scene unit = 10 mm. */
export const S = 0.01;

export type PartGroup = 'base' | 'rod' | 'body' | 'sensor' | 'lid';
export type Vec3 = [number, number, number];

/** GLB mesh names (from `node tools/inspect-glb.mjs public/smart-bin.glb`) -> animation group. */
export const GROUPS: Record<PartGroup, string[]> = {
	lid: ['lid', 'hinge_pin'],
	body: ['body'],
	sensor: ['sensor_plate', 'hcsr04_pcb', 'can', 'led'],
	rod: ['rod'],
	base: ['plinth', 'tray', 'pcb', 'terminal', 'esp', 'usb', 'shifter', 'servo', 'horn'],
};

// ---------------------------------------------------------------- phase frames
export const F = {
	dollyEnd: 90,
	explodeStart: 90,
	explodeEnd: 210,
	calloutStart: 150,
	calloutEnd: 270,
	reassembleStart: 270,
	end: 360,
};

// ---------------------------------------------------------------- helpers
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smoothstep = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};

/** Spring that settles exactly `dur` frames after `start` (0 before start). */
const sp = (frame: number, start: number, dur: number, clamp = false) => {
	if (frame < start) return 0;
	return spring({
		frame: frame - start,
		fps: FPS,
		durationInFrames: dur,
		config: {damping: 14, stiffness: 80, mass: 1, overshootClamping: clamp},
	});
};

// ---------------------------------------------------------------- explode / reassemble
// Stagger: lid leaves first, then the sensor module, then the body. Reassembly runs in
// reverse: body drops, sensor module slots in, lid closes last. Everything is a spring.
const OUT = {lid: [90, 90], sensor: [102, 90], body: [114, 90]} as const;
const BACK = {body: [268, 52], sensor: [274, 52], lid: [286, 52]} as const;

export const LID_LIFT = 130; // mm above rest
export const BODY_LIFT = 50; // mm above rest
export const SENSOR_EXTRA_LIFT = 52; // mm above the body's own lift
export const SENSOR_PULL = 45; // mm forward (-Y in CAD) so the module clears the pod wall

const prog = (f: number, k: 'lid' | 'sensor' | 'body') => {
	const out = sp(f, OUT[k][0], OUT[k][1]);
	const back = sp(f, BACK[k][0], BACK[k][1], true);
	return out * (1 - back);
};

/** Offsets in CAD millimetres (x right, y back, z up). */
export const offsets = (f: number): Record<PartGroup, Vec3> => {
	const pl = prog(f, 'lid');
	const pb = prog(f, 'body');
	const ps = prog(f, 'sensor');
	// Sensor leaves the pod forward first, then climbs. On the way back it descends first, then slides in.
	const yf = smoothstep(0, 0.3, ps);
	const zf = smoothstep(0.25, 1, ps);
	return {
		base: [0, 0, 0],
		rod: [0, 0, 0],
		lid: [0, 0, LID_LIFT * pl],
		body: [0, 0, BODY_LIFT * pb],
		sensor: [0, -SENSOR_PULL * yf, BODY_LIFT * pb + SENSOR_EXTRA_LIFT * zf],
	};
};

/** Plinth fades to a ghost while exploded so the electronics inside read. */
export const plinthOpacity = (f: number) =>
	interpolate(f, [110, 160, 255, 300], [1, 0.26, 0.26, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.inOut(Easing.cubic),
	});

// ---------------------------------------------------------------- bin yaw + camera
const K = [0, 90, 135, 210, 270, 360];
const camEase = Easing.bezier(0.4, 0, 0.25, 1);
const iv = (f: number, out: number[]) =>
	interpolate(f, K, out, {easing: camEase, extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

/** Degrees. Frames 0-90 turn the bin exactly 35 degrees (-38 -> -3). */
export const yawDeg = (f: number) => {
	if (f <= 90) {
		return interpolate(f, [0, 90], [-38, -3], {easing: Easing.bezier(0.3, 0.1, 0.25, 1)});
	}
	return interpolate(f, [90, 210, 270, 360], [-3, 6, 8, 14], {
		easing: camEase,
		extrapolateRight: 'clamp',
	});
};

export const cameraAt = (f: number) => {
	const dist = iv(f, [720, 430, 720, 800, 760, 690]) * S;
	const az = THREE.MathUtils.degToRad(iv(f, [-12, 2, 6, 10, 12, 30]));
	const h = iv(f, [14, 26, 130, 225, 230, 170]) * S;
	const th = iv(f, [74, 86, 134, 146, 148, 80]) * S;
	return {
		position: new THREE.Vector3(Math.sin(az) * dist, h, Math.cos(az) * dist),
		target: new THREE.Vector3(0, th, 0),
	};
};

// ---------------------------------------------------------------- LED
/** Emissive intensity of the two front LEDs. Cyan pulse on frames 0-90, steady glow after, flare at the end. */
export const ledIntensity = (f: number) => {
	const fadeIn = smoothstep(0, 14, f);
	const pulse = 0.5 - 0.5 * Math.cos((2 * Math.PI * f) / 30);
	const pulsing = 0.35 + 4.4 * Math.pow(pulse, 1.4);
	const steady = 1.7 + 0.5 * Math.sin((2 * Math.PI * f) / 60);
	const mix = smoothstep(88, 112, f);
	let v = (pulsing * (1 - mix) + steady * mix) * fadeIn;
	v += 3.2 * Math.exp(-Math.pow((f - 338) / 7, 2)); // arrival flare when the bin closes
	return v;
};

// ---------------------------------------------------------------- projection for the overlay
const Y_AXIS = new THREE.Vector3(0, 1, 0);

/** Model-space point (CAD mm, offsets already added) -> pixel position on the 1920x1080 frame. */
export const projectToScreen = (pMm: Vec3, f: number) => {
	const {position, target} = cameraAt(f);
	const cam = new THREE.PerspectiveCamera(FOV, WIDTH / HEIGHT, 1, 400);
	cam.position.copy(position);
	cam.lookAt(target);
	cam.updateMatrixWorld(true);
	cam.updateProjectionMatrix();
	// CAD (x, y, z-up) -> three (x, z, -y), then scale and yaw about the vertical axis
	const v = new THREE.Vector3(pMm[0], pMm[2], -pMm[1])
		.multiplyScalar(S)
		.applyAxisAngle(Y_AXIS, THREE.MathUtils.degToRad(yawDeg(f)));
	v.project(cam);
	return {x: (v.x * 0.5 + 0.5) * WIDTH, y: (1 - (v.y * 0.5 + 0.5)) * HEIGHT};
};
