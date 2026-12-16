import React, {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Easing, Img, spring, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useLoader, useThree} from '@react-three/fiber';
import {Environment, Lightformer, useGLTF, useTexture} from '@react-three/drei';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {BEATS} from './beats';
import {loadFonts} from './fonts';

loadFonts();

// ------------------------------------------------------------------ timing (music clock of the inserted block)
/** The block repeats beats 61..117 of the soundtrack (56 beats, 7 x 8) and is cut in before the finale. */
export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const S = 0.01;
export const B0 = BEATS[77];
export const bf = (j: number) => BEATS[77 + j] - B0; // frame (from block start) of beat j
export const TOTAL = Math.round(BEATS[117] - BEATS[77]);
export const A_LEN = Math.round(bf(12));
export const B_LEN = TOTAL - A_LEN;
/** Frame (from the start of segment B) of beat j of segment B. */
export const bg = (j: number) => BEATS[89 + j] - BEATS[89];

type Vec3 = [number, number, number];
const CYAN = '#3de6ff';
const TEXT = '#eaf8ff';
const DIM = '#8fb9c8';
const AMBER = '#ffb23d';
const HEAD = "'Chakra Petch', sans-serif";
const MONO = "'JetBrains Mono', monospace";
const BGC = '#04070b';
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smoothstep = (a: number, b: number, x: number) => {
	const t = clamp01((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
const easeOut = Easing.out(Easing.cubic);
const fadeIO = (f: number, a: number, b: number, e = 10) => clamp01((f - a) / e) * clamp01((b - f) / e);
const sp = (f: number, start: number, dur: number) =>
	f < start ? 0 : spring({frame: f - start, fps: FPS, durationInFrames: dur, config: {damping: 14, stiffness: 80, mass: 1, overshootClamping: true}});

// ------------------------------------------------------------------ camera
export type Pose = {d: number; az: number; h: number; th: number; tx: number; fov: number; roll: number};
export const P = (d: number, az: number, h: number, th: number, tx = 0, fov = 30, roll = 0): Pose => ({d, az, h, th, tx, fov, roll});
const CH: (keyof Pose)[] = ['d', 'az', 'h', 'th', 'tx', 'fov', 'roll'];

/** Monotone cubic (Fritsch-Carlson) per channel: no overshoot between keys, zero velocity at both ends. */
export const spline = (keys: [number, Pose][], f: number): Pose => {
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
			if (k === 0 || k === n - 1) return 0;
			const s0 = slope(k - 1);
			const s1 = slope(k);
			if (s0 * s1 <= 0) return 0;
			const w0 = 2 * (x[k + 1] - x[k]) + (x[k] - x[k - 1]);
			const w1 = x[k + 1] - x[k] + 2 * (x[k] - x[k - 1]);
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

const camOf = (p: Pose) => {
	const az = THREE.MathUtils.degToRad(p.az);
	const target = new THREE.Vector3(p.tx * S, p.th * S, 0);
	const position = new THREE.Vector3(p.tx * S + Math.sin(az) * p.d * S, p.h * S, Math.cos(az) * p.d * S);
	return {position, target, fov: p.fov, roll: THREE.MathUtils.degToRad(p.roll)};
};

/** CAD point (x, y, z up) on a model standing at world x offset `ox` (mm) to screen pixels. */
const project = (pose: Pose, p: Vec3, ox = 0) => {
	const {position, target, fov, roll} = camOf(pose);
	const cam = new THREE.PerspectiveCamera(fov, WIDTH / HEIGHT, 1, 600);
	cam.position.copy(position);
	cam.lookAt(target);
	cam.rotateZ(roll);
	cam.updateMatrixWorld(true);
	cam.updateProjectionMatrix();
	const v = new THREE.Vector3((p[0] + ox) * S, p[2] * S, -p[1] * S);
	v.project(cam);
	return {x: (v.x * 0.5 + 0.5) * WIDTH, y: (1 - (v.y * 0.5 + 0.5)) * HEIGHT};
};

const CameraRig: React.FC<{pose: Pose}> = ({pose}) => {
	const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
	useLayoutEffect(() => {
		const {position, target, fov, roll} = camOf(pose);
		camera.fov = fov;
		camera.position.copy(position);
		camera.lookAt(target);
		camera.rotateZ(roll);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld(true);
	});
	return null;
};

// ------------------------------------------------------------------ materials
const STYLE: Record<string, Partial<THREE.MeshPhysicalMaterialParameters>> = {
	body: {color: '#525d69', metalness: 0.42, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1},
	lid: {color: '#aeb5bd', metalness: 1, roughness: 0.3, envMapIntensity: 0.4},
	plinth: {color: '#14181d', metalness: 0.06, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35},
	tray: {color: '#252c33', metalness: 0.1, roughness: 0.6},
	cover: {color: '#252c33', metalness: 0.1, roughness: 0.6},
	rod: {color: '#c2c8cf', metalness: 1, roughness: 0.24, envMapIntensity: 0.9},
	hinge_pin: {color: '#c2c8cf', metalness: 1, roughness: 0.26, envMapIntensity: 0.9},
	sensor_plate: {color: '#040506', metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06},
	logo_plate: {color: '#040506', metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06},
	hcsr04_pcb: {color: '#0d3480', metalness: 0.1, roughness: 0.5},
	can: {color: '#8a9199', metalness: 1, roughness: 0.46, envMapIntensity: 0.7},
	pcb: {color: '#0c5530', metalness: 0.1, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3},
	terminal: {color: '#2152c4', metalness: 0.05, roughness: 0.48},
	esp: {color: '#13286e', metalness: 0.15, roughness: 0.42},
	shifter: {color: '#a8261f', metalness: 0.1, roughness: 0.5},
	usb: {color: '#c3c7cc', metalness: 1, roughness: 0.32, envMapIntensity: 0.8},
	servo: {color: '#1c3d93', metalness: 0.05, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4},
	horn: {color: '#ecedee', metalness: 0, roughness: 0.45},
	logo_leds: {color: '#0a1418', metalness: 0, roughness: 0.4},
	mesh_v1: {color: '#7b848e', metalness: 0.1, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.5},
	mesh_plate: {color: '#cfd4d9', metalness: 0, roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.5},
};
const SHELL = ['body', 'plinth', 'tray', 'sensor_plate', 'logo_plate', 'lid', 'cover'];
const EDGED = ['body', 'plinth', 'tray', 'lid', 'sensor_plate', 'servo', 'pcb', 'cover'];
const GHOST_TINT = new THREE.Color('#0d4a5e');

const mirrorFade = (shader: THREE.WebGLProgramParametersWithUniforms) => {
	shader.vertexShader = shader.vertexShader
		.replace('#include <common>', '#include <common>\nvarying float vMirY;')
		.replace('#include <project_vertex>', '#include <project_vertex>\nvMirY = (modelMatrix * vec4(transformed, 1.0)).y;');
	shader.fragmentShader = shader.fragmentShader
		.replace('#include <common>', '#include <common>\nvarying float vMirY;')
		.replace('#include <dithering_fragment>', 'float mf = smoothstep(-1.2, 0.0, vMirY);\ngl_FragColor.rgb *= mf * mf;\n#include <dithering_fragment>');
};

const Mat: React.FC<{name: string; o: number; hot?: number; mirror?: boolean; double?: boolean}> = ({name, o, hot = 0, mirror, double}) => {
	const style = STYLE[name] ?? STYLE.body;
	const ghost = 1 - o;
	const transp = o < 0.999;
	return (
		<meshPhysicalMaterial
			{...style}
			envMapIntensity={(style.envMapIntensity ?? 1) * (1 - 0.55 * ghost)}
			transparent={transp}
			opacity={o}
			depthWrite={!transp}
			dithering
			side={double ? THREE.DoubleSide : THREE.FrontSide}
			emissive={hot > 0.01 ? '#ff8a2a' : GHOST_TINT}
			emissiveIntensity={hot > 0.01 ? 0.65 * hot : 0.35 * ghost * ghost}
			onBeforeCompile={mirror ? mirrorFade : undefined}
			customProgramCacheKey={mirror ? () => 'mirror' : undefined}
		/>
	);
};

// ------------------------------------------------------------------ geometry loading
type PartGeo = {name: string; geometry: THREE.BufferGeometry; edges?: THREE.BufferGeometry};

const splitLed = (geo: THREE.BufferGeometry) => {
	const g = geo.index ? geo.toNonIndexed() : geo.clone();
	const pos = g.getAttribute('position');
	const L: number[] = [];
	const R: number[] = [];
	for (let i = 0; i < pos.count; i += 3) {
		const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
		const dst = cx < 0 ? L : R;
		for (let k = 0; k < 3; k++) dst.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
	}
	const mk = (a: number[]) => {
		const b = new THREE.BufferGeometry();
		b.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
		return toCreasedNormals(b, THREE.MathUtils.degToRad(38));
	};
	return {left: mk(L), right: mk(R)};
};

const useGlow = () =>
	useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		for (let k = 0; k <= 16; k++) {
			const r = k / 16;
			grad.addColorStop(r, `rgba(255,255,255,${(Math.exp(-r * r * 7) * (1 - r)).toFixed(4)})`);
		}
		g.fillStyle = grad;
		g.fillRect(0, 0, 128, 128);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);

const useRadial = (stops: [number, string][], srgb: boolean) =>
	useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		stops.forEach(([o, col]) => grad.addColorStop(o, col));
		g.fillStyle = grad;
		g.fillRect(0, 0, 256, 256);
		const t = new THREE.CanvasTexture(c);
		if (srgb) t.colorSpace = THREE.SRGBColorSpace;
		return t;
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

// ------------------------------------------------------------------ a GLB bin (v2 or v3.1)
type BinProps = {
	src: string;
	x: number;
	mirror?: boolean;
	ghost?: number;
	dim?: number;
	lid?: number; // radians
	hinge: Vec3;
	hornWithLid?: boolean;
	hot?: number;
	led?: {red: number; green: number};
	logo?: {pos: Vec3; size: number};
	rod?: {rise: number; horn: number}; // v2 push rod animation (CAD units, radians)
};
const V2_SHAFT: Vec3 = [-8, 51, 10.1];

const Bin: React.FC<BinProps> = ({src, x, mirror = false, ghost = 0, dim = 1, lid = 0, hinge, hornWithLid = false, hot = 0, led = {red: 2.2, green: 0}, logo, rod}) => {
	const gltf = useGLTF(staticFile(src)) as unknown as {scene: THREE.Group};
	const glow = useGlow();
	const logoTex = useTexture(staticFile('logo-mark.png'));
	logoTex.colorSpace = THREE.SRGBColorSpace;

	const {parts, ledL, ledR} = useMemo(() => {
		const out: PartGeo[] = [];
		let l: THREE.BufferGeometry | null = null;
		let r: THREE.BufferGeometry | null = null;
		gltf.scene.traverse((o) => {
			const m = o as THREE.Mesh;
			if (!m.isMesh) return;
			let geo = m.geometry.clone();
			geo.deleteAttribute('color');
			geo.deleteAttribute('normal');
			if (m.name === 'led') {
				const s = splitLed(geo);
				l = s.left;
				r = s.right;
				return;
			}
			const edges = EDGED.includes(m.name) ? new THREE.EdgesGeometry(geo, 28) : undefined;
			geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(38));
			out.push({name: m.name, geometry: geo, edges});
		});
		return {parts: out, ledL: l as unknown as THREE.BufferGeometry, ledR: r as unknown as THREE.BufferGeometry};
	}, [gltf]);

	const opOf = (name: string) => (SHELL.includes(name) ? 1 - 0.88 * ghost : 1) * dim;
	return (
		<group position={[x * S, 0, 0]} scale={[1, mirror ? -1 : 1, 1]}>
			<group rotation={[-Math.PI / 2, 0, 0]} scale={S}>
				{parts.map(({name, geometry, edges}) => {
					const o = opOf(name);
					const isHot = name === 'servo' || name === 'horn' || name === 'rod' ? hot : 0;
					const big = name === 'body' || name === 'plinth' || name === 'lid';
					const lineO = (big ? 0.5 : 0.32) * smoothstep(0.04, 0.6, 1 - o / dim) * (mirror ? 0.25 : 1);
					const lines = (edges && lineO > 0.005) ? (
						<lineSegments geometry={edges} renderOrder={6}>
							<lineBasicMaterial color="#5fe9ff" transparent opacity={Math.min(1, lineO)} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
						</lineSegments>
					) : null;
					const moves = name === 'lid' || (hornWithLid && name === 'horn');
					if (moves) {
						return (
							<group key={name} position={[hinge[0], hinge[1], hinge[2]]} rotation={[-lid, 0, 0]}>
								<group position={[-hinge[0], -hinge[1], -hinge[2]]}>
									<mesh geometry={geometry} renderOrder={o < 0.999 ? 5 : 0}>
										<Mat name={name} o={o} hot={isHot} mirror={mirror} double={name === 'lid'} />
									</mesh>
									{lines}
								</group>
							</group>
						);
					}
					const inner = (
						<>
							<mesh geometry={geometry} renderOrder={o < 0.999 ? 5 : 0}>
								<Mat name={name} o={o} hot={isHot} mirror={mirror} double={name === 'body' || name === 'plinth'} />
							</mesh>
							{lines}
						</>
					);
					if (rod && name === 'rod') return <group key={name} position={[0, 0, rod.rise]}>{inner}</group>;
					if (rod && name === 'horn') {
						return (
							<group key={name} position={V2_SHAFT} rotation={[0, -rod.horn, 0]}>
								<group position={[-V2_SHAFT[0], -V2_SHAFT[1], -V2_SHAFT[2]]}>{inner}</group>
							</group>
						);
					}
					return <React.Fragment key={name}>{inner}</React.Fragment>;
				})}

				{!mirror && logo && (
					<mesh position={logo.pos} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
						<planeGeometry args={[logo.size, logo.size]} />
						<meshBasicMaterial map={logoTex} transparent opacity={0.92 * opOf('body')} depthWrite={false} toneMapped={false} />
					</mesh>
				)}

				{[
					{geo: ledL, color: '#ff2a1f', glowC: '#ff3c28', i: led.red, lx: -6},
					{geo: ledR, color: '#2dff7a', glowC: '#38ff86', i: led.green, lx: 6},
				].map((l) => (
					<React.Fragment key={l.lx}>
						<mesh geometry={l.geo}>
							<meshPhysicalMaterial color="#050a0c" emissive={l.color} emissiveIntensity={l.i * 0.8} toneMapped={false} roughness={0.2} clearcoat={1} clearcoatRoughness={0.05} transparent={dim < 0.999} opacity={dim} onBeforeCompile={mirror ? mirrorFade : undefined} customProgramCacheKey={mirror ? () => 'mirror-led' : undefined} />
						</mesh>
						{!mirror && (
							<>
								<sprite position={[l.lx, -66.4, 139.2]} scale={[13, 13, 1]} renderOrder={10}>
									<spriteMaterial map={glow} color={l.glowC} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={Math.min(0.9, l.i / 2.6) * dim} toneMapped={false} />
								</sprite>
								<sprite position={[l.lx, -67, 139.2]} scale={[52, 52, 1]} renderOrder={10}>
									<spriteMaterial map={glow} color={l.glowC} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={Math.min(0.32, l.i / 9) * dim} toneMapped={false} />
								</sprite>
							</>
						)}
					</React.Fragment>
				))}
			</group>
		</group>
	);
};

// ------------------------------------------------------------------ STL models (v1 and the classmate's design)
const useStl = (file: string) => {
	const g = useLoader(STLLoader, staticFile(file)) as THREE.BufferGeometry;
	return useMemo(() => {
		const c = g.clone();
		c.deleteAttribute('normal');
		return toCreasedNormals(c, THREE.MathUtils.degToRad(32));
	}, [g]);
};

const Stl: React.FC<{file: string; style: string; offset: Vec3; x: number; mirror?: boolean; dim?: number; lift?: number}> = ({file, style, offset, x, mirror = false, dim = 1, lift = 0}) => {
	const geo = useStl(file);
	return (
		<group position={[x * S, 0, 0]} scale={[1, mirror ? -1 : 1, 1]}>
			<group rotation={[-Math.PI / 2, 0, 0]} scale={S}>
				<mesh geometry={geo} position={[offset[0], offset[1], offset[2] + lift]}>
					<Mat name={style} o={dim} mirror={mirror} double />
				</mesh>
			</group>
		</group>
	);
};

// ------------------------------------------------------------------ stage
const Stage: React.FC<{pools: number[]; floorR?: number; poolR?: number}> = ({pools, floorR = 160, poolR = 15}) => {
	const fade = useRadial([[0, '#fff'], [0.26, '#fff'], [0.6, '#5a5a5a'], [1, '#000']], false);
	const pool = useRadial([[0, 'rgba(36,112,140,0.42)'], [0.18, 'rgba(30,96,124,0.3)'], [0.5, 'rgba(18,60,82,0.12)'], [0.8, 'rgba(8,26,38,0.03)'], [1, 'rgba(0,0,0,0)']], true);
	const core = useRadial([[0, 'rgba(150,190,210,0.16)'], [0.4, 'rgba(90,130,150,0.06)'], [1, 'rgba(0,0,0,0)']], true);
	return (
		<>
			<color attach="background" args={[BGC]} />
			<Environment resolution={512} frames={1} environmentIntensity={1.1}>
				<color attach="background" args={['#070d14']} />
				<Lightformer form="rect" intensity={2.4} color="#fff3e6" position={[8, 16, 10]} scale={[14, 9, 1]} target={[0, 0, 0]} />
				<Lightformer form="rect" intensity={6.5} color="#3fd8ff" position={[-14, -2, -8]} scale={[2.6, 11, 1]} target={[0, 1, 0]} />
				<Lightformer form="rect" intensity={8} color="#9cc6f2" position={[14, -2, -8]} scale={[2.6, 11, 1]} target={[0, 1, 0]} />
				<Lightformer form="rect" intensity={2.6} color="#bfe6ff" position={[0, 15, -10]} scale={[16, 2, 1]} target={[0, 0, 0]} />
				<Lightformer form="rect" intensity={3.4} color="#d3e0ea" position={[-9, 6, 14]} scale={[14, 10, 1]} target={[0, 4, 0]} />
				<Lightformer form="rect" intensity={1.3} color="#6f9fd0" position={[16, 3, 4]} scale={[6, 10, 1]} target={[0, 2, 0]} />
				<Lightformer form="rect" intensity={0.9} color="#7fa9c4" position={[0, 1.5, 16]} scale={[26, 1.6, 1]} target={[0, 3, 0]} />
			</Environment>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} renderOrder={2}>
				<circleGeometry args={[floorR, 128]} />
				<meshBasicMaterial color="#03060a" transparent opacity={0.74} alphaMap={fade} toneMapped={false} dithering />
			</mesh>
			{pools.map((px) => (
				<React.Fragment key={px}>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[px * S, 0.02, 0]} renderOrder={3}>
						<circleGeometry args={[poolR, 96]} />
						<meshBasicMaterial map={pool} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} dithering />
					</mesh>
					<mesh rotation={[-Math.PI / 2, 0, 0]} position={[px * S, 0.025, 0]} renderOrder={3}>
						<circleGeometry args={[2.6, 64]} />
						<meshBasicMaterial map={core} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} dithering />
					</mesh>
				</React.Fragment>
			))}
		</>
	);
};

// ------------------------------------------------------------------ overlay pieces
const Finish: React.FC = () => {
	const f = useCurrentFrame();
	const k = 0.11;
	return (
		<>
			<div style={{position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 75% 72% at 58% 50%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.34) 100%)'}} />
			<svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
				<filter id="grainW" x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 251} stitchTiles="stitch" />
					<feColorMatrix type="matrix" values={`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${k} 0 0 0 ${-0.5 * k}`} />
				</filter>
				<filter id="grainB" x="0" y="0" width="100%" height="100%">
					<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 251} stitchTiles="stitch" />
					<feColorMatrix type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-k} 0 0 0 ${0.5 * k}`} />
				</filter>
				<rect width={WIDTH} height={HEIGHT} filter="url(#grainW)" />
				<rect width={WIDTH} height={HEIGHT} filter="url(#grainB)" />
			</svg>
		</>
	);
};

export const Flash: React.FC<{f: number; at?: number}> = ({f, at = 0}) => {
	const o = f >= at && f < at + 6 ? 0.28 * (1 - (f - at) / 6) : 0;
	return o > 0 ? <div style={{position: 'absolute', inset: 0, background: CYAN, opacity: o, mixBlendMode: 'screen'}} /> : null;
};

type Card = {n: string; title: string; lines: string[]; status?: [string, string]; side: 'left' | 'right'; y: number; a: number; b: number; anchor: Vec3 | null; pose: Pose; ox?: number; w?: number};

const CardView: React.FC<{c: Card; f: number}> = ({c, f}) => {
	const o = fadeIO(f, c.a, c.b);
	if (o <= 0.001) return null;
	const W = c.w ?? 520;
	const t = easeOut(clamp01((f - c.a) / 22));
	const x = c.side === 'left' ? 110 : WIDTH - 110 - W;
	const slide = (c.side === 'left' ? -1 : 1) * 24 * (1 - t);
	const edgeX = c.side === 'left' ? x + W : x;
	const lineY = c.y + 36;
	let leader: React.ReactNode = null;
	if (c.anchor) {
		const p = project(c.pose, c.anchor, c.ox ?? 0);
		const dir = c.side === 'left' ? 1 : -1;
		const kx = edgeX + dir * 34;
		const total = Math.abs(kx - edgeX) + Math.hypot(p.x - kx, p.y - lineY);
		const drawn = total * t;
		const path = `M ${edgeX} ${lineY} L ${kx} ${lineY} L ${p.x} ${p.y}`;
		leader = (
			<svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, opacity: o}}>
				<path d={path} fill="none" stroke={CYAN} strokeOpacity={0.25} strokeWidth={5} strokeLinejoin="round" strokeDasharray={`${drawn} ${total + 10}`} />
				<path d={path} fill="none" stroke={CYAN} strokeWidth={1.5} strokeLinejoin="round" strokeDasharray={`${drawn} ${total + 10}`} />
				<circle cx={edgeX} cy={lineY} r={2.4} fill={CYAN} />
				<circle cx={p.x} cy={p.y} r={11} fill={CYAN} opacity={0.12 * t} />
				<circle cx={p.x} cy={p.y} r={5.5} fill="none" stroke={CYAN} strokeWidth={1.8} opacity={t} />
				<circle cx={p.x} cy={p.y} r={1.9} fill={CYAN} opacity={t} />
			</svg>
		);
	}
	return (
		<>
			{leader}
			<div style={{position: 'absolute', left: x + slide, top: c.y, width: W, opacity: o, borderLeft: `3px solid ${CYAN}`, padding: '4px 0 6px 20px', background: 'linear-gradient(90deg, rgba(5,10,16,0.72), rgba(5,10,16,0))'}}>
				<div style={{fontFamily: MONO, fontSize: 18, color: CYAN, letterSpacing: 4}}>{c.n}</div>
				<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 40, color: TEXT, letterSpacing: 2.5, marginTop: 2, lineHeight: 1.1}}>{c.title}</div>
				{c.lines.map((l) => (
					<div key={l} style={{fontFamily: MONO, fontSize: 21, color: DIM, marginTop: 9, letterSpacing: 0.5}}>{l}</div>
				))}
				{c.status && (
					<div style={{display: 'flex', alignItems: 'center', gap: 12, marginTop: 14}}>
						<div style={{width: 10, height: 10, borderRadius: 5, background: AMBER, boxShadow: `0 0 12px ${AMBER}`}} />
						<div style={{fontFamily: MONO, fontSize: 18, color: AMBER, letterSpacing: 2}}>{c.status[0]}</div>
						<div style={{fontFamily: MONO, fontSize: 18, color: TEXT, letterSpacing: 2}}>{c.status[1]}</div>
					</div>
				)}
			</div>
		</>
	);
};

const Kicker: React.FC<{kicker: string; title: string[]; o: number; left?: number; top?: number; size?: number}> = ({kicker, title, o, left = 110, top = 150, size = 62}) => (
	<div style={{position: 'absolute', left, top, opacity: o, transform: `translateY(${(1 - o) * 14}px)`}}>
		<div style={{fontFamily: MONO, fontSize: 18, color: CYAN, letterSpacing: 5}}>{kicker}</div>
		<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: size, color: TEXT, letterSpacing: 3, lineHeight: 1.05, marginTop: 6}}>
			{title.map((t) => (
				<div key={t}>{t}</div>
			))}
		</div>
	</div>
);

const Corner: React.FC<{o: number}> = ({o}) => (
	<div style={{position: 'absolute', left: 70, top: 56, opacity: o * 0.9}}>
		<Img src={staticFile('logo-mark.png')} style={{width: 58, height: 58}} />
	</div>
);

// ------------------------------------------------------------------ SEGMENT A: v2 push rod versus v3 direct drive, side by side
const V3_HINGE: Vec3 = [0, 55.1, 140];
const V2_HINGE: Vec3 = [0, 58.2, 158.3];
const LID_OPEN = 88;
const V2_MAX = 80;
const XA = {v2: -190, v3: 190};

const A_KEYS: [number, Pose][] = [
	[0, P(1160, 12, 320, 92)],
	[bf(4), P(1120, -18, 340, 96)],
	[bf(8), P(1120, -34, 345, 96)],
	[A_LEN, P(1160, -22, 340, 96)],
];
const aState = (f: number) => {
	const ghost = smoothstep(2, bf(2), f);
	const open = sp(f, bf(3), 40) - sp(f, bf(9), 36);
	const lid3 = LID_OPEN * open;
	const lid2 = V2_MAX * open;
	const rise = 7.2 * Math.sin(THREE.MathUtils.degToRad(lid2));
	const horn = Math.asin(Math.min(0.99, rise / 16));
	const hot = fadeIO(f, bf(1), A_LEN + 4, 12);
	const red = (1 - smoothstep(0, 0.2, open)) * 2.2;
	const green = smoothstep(0.12, 0.5, open) * 2.6;
	return {ghost, lid3, lid2, rise, horn, hot, led: {red, green}};
};

const SceneA: React.FC<{f: number}> = ({f}) => {
	const pose = spline(A_KEYS, f);
	const s = aState(f);
	const draw = (mirror: boolean) => (
		<>
			<Bin src="smart-bin.glb" x={XA.v2} hinge={V2_HINGE} mirror={mirror} ghost={s.ghost} lid={THREE.MathUtils.degToRad(s.lid2)} hot={s.hot} led={s.led} logo={{pos: [0, -65.9, 62], size: 38}} rod={{rise: s.rise, horn: s.horn}} />
			<Bin src="ex/v3.glb" x={XA.v3} hinge={V3_HINGE} hornWithLid mirror={mirror} ghost={s.ghost} lid={THREE.MathUtils.degToRad(s.lid3)} hot={s.hot} led={s.led} logo={{pos: [0, -65.7, 73], size: 22}} />
		</>
	);
	return (
		<>
			<CameraRig pose={pose} />
			<Stage pools={[XA.v2, XA.v3]} poolR={9} floorR={260} />
			{draw(true)}
			{draw(false)}
		</>
	);
};

const OverlayA: React.FC<{f: number}> = ({f}) => {
	const pose = spline(A_KEYS, f);
	const s = aState(f);
	const tag = (x: number, big: string, small: string, col: string, final: boolean, lines: string[], lo: number) => {
		const p = project(pose, [0, -62, 0], x);
		const o = smoothstep(lo, lo + 14, f);
		return (
			<div style={{position: 'absolute', left: p.x - 230, top: p.y + 30, width: 460, textAlign: 'center', opacity: o}}>
				<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 46, color: TEXT, letterSpacing: 3}}>{big}</div>
				<div style={{fontFamily: MONO, fontSize: 20, color: col, letterSpacing: 4, marginTop: 4}}>{small}</div>
				<div style={{marginTop: 12, fontFamily: MONO, fontSize: 20, color: TEXT, letterSpacing: 2, lineHeight: 1.5}}>{lines.map((l) => <div key={l}>{l}</div>)}</div>
				{final && <div style={{display: 'inline-block', marginTop: 10, padding: '6px 16px', border: `1.5px solid ${CYAN}`, fontFamily: MONO, fontSize: 19, color: CYAN, letterSpacing: 5}}>FINAL DESIGN</div>}
			</div>
		);
	};
	return (
		<>
			<Kicker kicker="WHAT CHANGED" title={['THE ROD IS GONE.', 'THE SERVO IS THE HINGE.']} o={fadeIO(f, 2, A_LEN - 4, 10)} />
			<Corner o={1} />
			{tag(XA.v2, 'V2', 'PUSH ROD', AMBER, false, ['Servo crank and a 3 mm rod', 'Lifts the lid from below'], 6)}
			{tag(XA.v3, 'V3', 'DIRECT DRIVE', CYAN, true, ['Servo shaft is the hinge', 'No rod, nothing to jam'], 16)}
			<Flash f={f} />
		</>
	);
};

export const DriveV3: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: BGC}}>
			<ThreeCanvas width={WIDTH} height={HEIGHT} dpr={1} camera={{fov: 30, near: 1, far: 800, position: [0, 1, 70]}} gl={{antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.12}} style={{position: 'absolute', inset: 0}}>
				<SceneA f={f} />
			</ThreeCanvas>
			<Finish />
			<OverlayA f={f} />
		</AbsoluteFill>
	);
};

// ------------------------------------------------------------------ SEGMENT B: comparison
const XS = {v1: -330, v2: -120, v3: 100, cm: 330};
const NAMES: {id: keyof typeof XS; short: string; sub: string}[] = [
	{id: 'v1', short: 'V1', sub: 'MESH ONLY'},
	{id: 'v2', short: 'V2', sub: 'PUSH ROD'},
	{id: 'v3', short: 'V3', sub: 'FINAL DESIGN'},
	{id: 'cm', short: 'SHUAIB', sub: 'TINKERCAD'},
];
const viewW = (d: number, fov = 30) => 2 * d * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (16 / 9);
const take = (id: keyof typeof XS, d: number, az: number, h: number, th: number, shift = 0.15): Pose => P(d, az, h, th, XS[id] - shift * viewW(d));
const WIDE = P(1230, 6, 300, 25, 35);
const T = [3, 7, 11, 16, 21]; // take boundaries in beats
const B_KEYS: [number, Pose][] = [
	[0, P(1560, 14, 340, 25, 35)],
	[bg(T[0] - 1), WIDE],
	[bg(T[0] + 1), take('v1', 520, 22, 190, 62)],
	[bg(T[1] - 1), take('v1', 500, -4, 180, 62)],
	[bg(T[1] + 1), take('v2', 600, 8, 210, 82)],
	[bg(T[2] - 1), take('v2', 580, -16, 200, 82)],
	[bg(T[2] + 1), take('v3', 760, 14, 300, 110)],
	[bg(T[3] - 1), take('v3', 740, -14, 290, 110)],
	[bg(T[3] + 1), take('cm', 860, 6, 470, 20, 0.12)],
	[bg(T[4] - 1), take('cm', 830, -10, 450, 20, 0.12)],
	[bg(T[4] + 1), WIDE],
	[B_LEN, P(1180, -3, 290, 25, 35)],
];
const focusOf = (f: number, k: number) => {
	// takes k = 0..3 between T[k] and T[k+1], wide otherwise
	const a = bg(T[k]);
	const b = bg(T[k + 1]);
	const e = 14;
	const w = smoothstep(a - e, a + e, f) * (1 - smoothstep(b - e, b + e, f));
	return w;
};
const dimOf = (f: number, k: number) => {
	const anyTake = Math.max(0, ...[0, 1, 2, 3].map((j) => focusOf(f, j)));
	return 1 - 0.82 * anyTake * (1 - focusOf(f, k));
};
const bState = (f: number) => {
	const lidDeg = LID_OPEN * (sp(f, bg(12), 40) - sp(f, bg(15), 36));
	const open = lidDeg / LID_OPEN;
	return {lidDeg, led: {red: (1 - smoothstep(0, 0.2, open)) * 2.2, green: smoothstep(0.12, 0.5, open) * 2.6}};
};
const V1_BIN_OFFSET: Vec3 = [0.2, -10.8, 0];
const V1_LID_OFFSET: Vec3 = [-258.8, -26.7, 120.2];
const CM_OFFSET: Vec3 = [-44, 26, 0];

const SceneB: React.FC<{f: number}> = ({f}) => {
	const pose = spline(B_KEYS, f);
	const st = bState(f);
	const lid = THREE.MathUtils.degToRad(st.lidDeg);
	const draw = (mirror: boolean) => (
		<>
			<Stl file="ex/v1_container.stl" style="mesh_v1" offset={V1_BIN_OFFSET} x={XS.v1} mirror={mirror} dim={dimOf(f, 0)} />
			<Stl file="ex/v1_lid.stl" style="mesh_v1" offset={V1_LID_OFFSET} x={XS.v1} mirror={mirror} dim={dimOf(f, 0)} />
			<Bin src="smart-bin.glb" x={XS.v2} hinge={[0, 58.2, 158.3]} mirror={mirror} dim={dimOf(f, 1)} logo={{pos: [0, -65.9, 62], size: 38}} />
			<Bin src="ex/v3.glb" x={XS.v3} hinge={V3_HINGE} hornWithLid lid={lid} led={st.led} mirror={mirror} dim={dimOf(f, 2)} logo={{pos: [0, -65.7, 73], size: 22}} />
			<Stl file="ex/classmate.stl" style="mesh_plate" offset={CM_OFFSET} x={XS.cm} mirror={mirror} dim={dimOf(f, 3)} />
		</>
	);
	return (
		<>
			<CameraRig pose={pose} />
			<Stage pools={[XS.v1, XS.v2, XS.v3, XS.cm]} poolR={9} floorR={260} />
			{draw(true)}
			{draw(false)}
		</>
	);
};

const TAKE_CARDS: {k: number; title: string; lines: string[]; status?: [string, string]; anchor: Vec3; ox: number}[] = [
	{k: 0, title: 'V1  /  MESH ONLY', lines: ['STL meshes, not editable', 'Flat lid slab, no lid drive', 'Electronics in a box beside the bin'], anchor: [36.8, 0, 126], ox: XS.v1},
	{k: 1, title: 'V2  /  PUSH ROD', lines: ['Built from code, every value editable', 'Servo crank and a 3 mm push rod', 'Electronics hidden in the plinth'], status: ['STATUS', 'PUSH ROD JAMMED IN TEST'], anchor: [0, 0, 150], ox: XS.v2},
	{k: 2, title: 'V3  /  FINAL DESIGN', lines: ['Direct drive, servo shaft is the hinge', 'No rod, no crank, no slot', 'Same 86 mm wide outline as v2'], status: ['STATUS', 'FINAL, IN CAD, NOT YET TESTED'], anchor: [0, -20, 158], ox: XS.v3},
	{k: 3, title: 'SHUAIB  /  TINKERCAD', lines: ['Designed by Shuaib in Tinkercad', 'Almost fully assembled', 'Shown as the print plate supplied'], anchor: [0, -30, 40], ox: XS.cm},
];

const OverlayB: React.FC<{f: number}> = ({f}) => {
	const pose = spline(B_KEYS, f);
	const cards: Card[] = TAKE_CARDS.map((t) => ({
		n: `0${t.k + 1} / 04`,
		title: t.title,
		lines: t.lines,
		status: t.status,
		side: 'left',
		y: 360,
		a: bg(T[t.k]) + 6,
		b: bg(T[t.k + 1]) + 2,
		anchor: t.anchor,
		ox: t.ox,
		pose,
		w: 640,
	}));
	const wideO = smoothstep(bg(T[4] + 1), bg(T[4] + 5), f);
	const navO = Math.max(0, ...[0, 1, 2, 3].map((k) => focusOf(f, k)));
	return (
		<>
			{cards.map((c) => <CardView key={c.n} c={c} f={f} />)}
			<Kicker kicker="COMPARISON" title={['FOUR DESIGNS.', 'ONE IDEA.']} o={fadeIO(f, 6, bg(T[0] + 1), 14)} />
			<Corner o={1} />
			{/* take navigator */}
			<div style={{position: 'absolute', left: 110, bottom: 70, display: 'flex', gap: 34, opacity: navO}}>
				{NAMES.map((n, k) => (
					<div key={n.id} style={{fontFamily: MONO, fontSize: 19, letterSpacing: 3, color: focusOf(f, k) > 0.5 ? CYAN : '#4b6572', borderBottom: `2px solid ${focusOf(f, k) > 0.5 ? CYAN : 'transparent'}`, paddingBottom: 6}}>{n.short}</div>
				))}
			</div>
			{/* name tags in the closing wide shot */}
			{wideO > 0 && NAMES.map((n, k) => {
				const p = project(pose, [0, k === 3 ? -140 : -62, 0], XS[n.id]);
				const o = clamp01((wideO - k * 0.12) / 0.7);
				return (
					<div key={n.id} style={{position: 'absolute', left: p.x - 200, top: p.y + 26, width: 400, textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 12}px)`}}>
						<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: n.short.length > 5 ? 38 : 46, color: TEXT, letterSpacing: 3}}>{n.short}</div>
						<div style={{fontFamily: MONO, fontSize: 19, color: k === 2 ? CYAN : DIM, letterSpacing: 4, marginTop: 4}}>{n.sub}</div>
					</div>
				);
			})}
			<Flash f={f} />
		</>
	);
};

export const Compare: React.FC = () => {
	const f = useCurrentFrame();
	return (
		<AbsoluteFill style={{background: BGC}}>
			<ThreeCanvas width={WIDTH} height={HEIGHT} dpr={1} camera={{fov: 30, near: 1, far: 800, position: [0, 1, 70]}} gl={{antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.12}} style={{position: 'absolute', inset: 0}}>
				<SceneB f={f} />
			</ThreeCanvas>
			<Finish />
			<OverlayB f={f} />
		</AbsoluteFill>
	);
};
