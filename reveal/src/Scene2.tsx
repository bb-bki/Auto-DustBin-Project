import React, {useLayoutEffect, useMemo} from 'react';
import {staticFile} from 'remotion';
import {useThree} from '@react-three/fiber';
import {Environment, Lightformer, useGLTF, useTexture} from '@react-three/drei';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {
	GROUPS, HINGE, pulse, useAnimFrame, SHAFT, S, Group, cameraAt, ghostMech, groupOpacity, hornAngle, ledLevels, lidAngle, offsets, smoothstep,
} from './timeline2';

const BG = '#04070b';

const STYLE: Record<string, Partial<THREE.MeshPhysicalMaterialParameters>> = {
	// powder-coated graphite shell: mostly dielectric so the rim strips read as clean fresnel edges, not a blue wash
	body: {color: '#525d69', metalness: 0.42, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1},
	// bead-blasted aluminium lid: rougher and a touch darker so the overhead strip does not clip
	lid: {color: '#aeb5bd', metalness: 1, roughness: 0.3, envMapIntensity: 0.4},
	plinth: {color: '#14181d', metalness: 0.06, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35},
	tray: {color: '#252c33', metalness: 0.1, roughness: 0.6},
	rod: {color: '#c2c8cf', metalness: 1, roughness: 0.24, envMapIntensity: 0.9},
	hinge_pin: {color: '#c2c8cf', metalness: 1, roughness: 0.26, envMapIntensity: 0.9},
	sensor_plate: {color: '#040506', metalness: 0, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.06},
	hcsr04_pcb: {color: '#0d3480', metalness: 0.1, roughness: 0.5},
	can: {color: '#8a9199', metalness: 1, roughness: 0.46, envMapIntensity: 0.7},
	pcb: {color: '#0c5530', metalness: 0.1, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3},
	terminal: {color: '#2152c4', metalness: 0.05, roughness: 0.48},
	esp: {color: '#13286e', metalness: 0.15, roughness: 0.42},
	shifter: {color: '#a8261f', metalness: 0.1, roughness: 0.5},
	usb: {color: '#c3c7cc', metalness: 1, roughness: 0.32, envMapIntensity: 0.8},
	servo: {color: '#1c3d93', metalness: 0.05, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4},
	horn: {color: '#ecedee', metalness: 0, roughness: 0.45},
};

/** Parts that get an x-ray edge outline when ghosted. */
const EDGED = ['body', 'plinth', 'tray', 'lid', 'sensor_plate', 'servo', 'pcb'];
const GHOST_TINT = new THREE.Color('#0d4a5e');

/** Mirror pass: darken the reflected model with depth below the floor so the reflection falls off like a real glossy floor. */
const mirrorFade = (shader: THREE.WebGLProgramParametersWithUniforms) => {
	shader.vertexShader = shader.vertexShader
		.replace('#include <common>', '#include <common>\nvarying float vMirY;')
		.replace('#include <project_vertex>', '#include <project_vertex>\nvMirY = (modelMatrix * vec4(transformed, 1.0)).y;');
	shader.fragmentShader = shader.fragmentShader
		.replace('#include <common>', '#include <common>\nvarying float vMirY;')
		.replace('#include <dithering_fragment>', 'float mf = smoothstep(-1.2, 0.0, vMirY);\ngl_FragColor.rgb *= mf * mf;\n#include <dithering_fragment>');
};

const groupOf = (name: string): Group => (Object.keys(GROUPS) as Group[]).find((g) => GROUPS[g].includes(name)) ?? 'base';

const CameraRig: React.FC = () => {
	const frame = useAnimFrame();
	const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
	useLayoutEffect(() => {
		const {position, target, fov, roll} = cameraAt(frame);
		camera.fov = fov;
		camera.position.copy(position);
		camera.lookAt(target);
		camera.rotateZ(roll);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld(true);
	}, [camera, frame]);
	return null;
};

const useGlow = () =>
	useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		// approx. gaussian falloff, no visible ring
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

type PartGeo = {name: string; geometry: THREE.BufferGeometry; edges?: THREE.BufferGeometry};

/** Split the LED mesh into its left (CAD x<0) and right halves so each can have its own colour. */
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

const Model: React.FC<{mirror?: boolean}> = ({mirror = false}) => {
	const frame = useAnimFrame();
	const gltf = useGLTF(staticFile('smart-bin.glb')) as unknown as {scene: THREE.Group};
	const glow = useGlow();
	const logo = useTexture(staticFile('logo-mark.png'));
	logo.colorSpace = THREE.SRGBColorSpace;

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

	const off = offsets(frame);
	const led = ledLevels(frame);
	const lid = THREE.MathUtils.degToRad(lidAngle(frame));
	const horn = hornAngle(frame);
	const gm = ghostMech(frame);
	const sensorOff = off.sensor;

	const mat = (name: string, o: number) => {
		const style = STYLE[name] ?? STYLE.body;
		const transp = o < 0.999;
		const hot = (name === 'rod' || name === 'horn') && gm > 0.01;
		const ghost = 1 - o;
		const envI = (style.envMapIntensity ?? 1) * (1 - 0.55 * ghost);
		return (
			<meshPhysicalMaterial
				{...style}
				envMapIntensity={envI}
				transparent={transp}
				opacity={o}
				depthWrite={!transp}
				dithering
				side={name === 'plinth' || name === 'body' ? THREE.DoubleSide : THREE.FrontSide}
				emissive={hot ? '#ff8a2a' : GHOST_TINT}
				emissiveIntensity={hot ? 0.6 * gm : 0.35 * ghost * ghost}
				onBeforeCompile={mirror ? mirrorFade : undefined}
				customProgramCacheKey={mirror ? () => 'mirror' : undefined}
			/>
		);
	};

	return (
		<group scale={[1, mirror ? -1 : 1, 1]}>
			<group rotation={[-Math.PI / 2, 0, 0]} scale={S}>
				{parts.map(({name, geometry, edges}) => {
					const g = groupOf(name);
					const o = groupOpacity(frame, g);
					const p = off[g];
					const ghost = 1 - o;
					// big shells get a crisp outline; small parts a fainter one so the x-ray stays readable
					const big = name === 'body' || name === 'plinth' || name === 'lid';
					const lineO = (big ? 0.5 : 0.32) * smoothstep(0.04, 0.6, ghost) * (mirror ? 0.25 : 1);
					const lines = edges && lineO > 0.005 && (
						<lineSegments geometry={edges} position={name === 'rod' ? off.rod : p} renderOrder={6}>
							<lineBasicMaterial color="#5fe9ff" transparent opacity={Math.min(1, lineO * (1 + 0.7 * pulse(frame)))} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
						</lineSegments>
					);
					if (name === 'lid' || name === 'hinge_pin') {
						return (
							<group key={name} position={[HINGE[0] + p[0], HINGE[1] + p[1], HINGE[2] + p[2]]} rotation={[-lid, 0, 0]}>
								<mesh geometry={geometry} position={[-HINGE[0], -HINGE[1], -HINGE[2]]} renderOrder={o < 0.999 ? 5 : 0}>
									{mat(name, o)}
								</mesh>
								{lines && <group position={[-HINGE[0] - p[0], -HINGE[1] - p[1], -HINGE[2] - p[2]]}>{lines}</group>}
							</group>
						);
					}
					if (name === 'horn') {
						return (
							<group key={name} position={[SHAFT[0] + p[0], p[1], SHAFT[2] + p[2]]} rotation={[0, -horn, 0]}>
								<mesh geometry={geometry} position={[-SHAFT[0], 0, -SHAFT[2]]}>
									{mat(name, o)}
								</mesh>
							</group>
						);
					}
					const rod = name === 'rod' ? off.rod : p;
					return (
						<React.Fragment key={name}>
							<mesh geometry={geometry} position={rod} renderOrder={o < 0.999 ? 5 : 0}>
								{mat(name, o)}
							</mesh>
							{lines}
						</React.Fragment>
					);
				})}

				{/* KangaLife mark on the bin front, rides with the body */}
				{!mirror && (
					<mesh position={[off.body[0], -65.9 + off.body[1], 62 + off.body[2]]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
						<planeGeometry args={[38, 38]} />
						<meshBasicMaterial map={logo} transparent opacity={0.92 * groupOpacity(frame, 'body')} depthWrite={false} toneMapped={false} />
					</mesh>
				)}

				{/* status LEDs: left red, right green (front of the bin faces CAD -Y) */}
				{[
					{geo: ledL, color: '#ff2a1f', glowC: '#ff3c28', i: led.red, x: -6},
					{geo: ledR, color: '#2dff7a', glowC: '#38ff86', i: led.green, x: 6},
				].map((l) => (
					<React.Fragment key={l.x}>
						<mesh geometry={l.geo} position={sensorOff}>
							<meshPhysicalMaterial color="#050a0c" emissive={l.color} emissiveIntensity={l.i * 0.8} toneMapped={false} roughness={0.2} clearcoat={1} clearcoatRoughness={0.05} onBeforeCompile={mirror ? mirrorFade : undefined} customProgramCacheKey={mirror ? () => 'mirror-led' : undefined} />
						</mesh>
						{!mirror && (
							<>
								{/* tight core + wide soft halo reads as bloom without a post pass */}
								<sprite position={[l.x + sensorOff[0], -66.4 + sensorOff[1], 139.2 + sensorOff[2]]} scale={[13, 13, 1]} renderOrder={10}>
									<spriteMaterial map={glow} color={l.glowC} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={Math.min(0.9, l.i / 2.6) * groupOpacity(frame, 'sensor')} toneMapped={false} />
								</sprite>
								<sprite position={[l.x + sensorOff[0], -67 + sensorOff[1], 139.2 + sensorOff[2]]} scale={[52, 52, 1]} renderOrder={10}>
									<spriteMaterial map={glow} color={l.glowC} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={Math.min(0.32, l.i / 9) * groupOpacity(frame, 'sensor')} toneMapped={false} />
								</sprite>
							</>
						)}
					</React.Fragment>
				))}
			</group>
		</group>
	);
};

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

const Stage: React.FC = () => {
	const fade = useRadial([[0, '#fff'], [0.26, '#fff'], [0.6, '#5a5a5a'], [1, '#000']], false);
	// soft cool pool under the bin, with a slightly warmer, tighter core so the base sits on light
	const pool = useRadial([[0, 'rgba(36,112,140,0.42)'], [0.18, 'rgba(30,96,124,0.3)'], [0.5, 'rgba(18,60,82,0.12)'], [0.8, 'rgba(8,26,38,0.03)'], [1, 'rgba(0,0,0,0)']], true);
	const core = useRadial([[0, 'rgba(150,190,210,0.16)'], [0.4, 'rgba(90,130,150,0.06)'], [1, 'rgba(0,0,0,0)']], true);
	return (
		<>
			<color attach="background" args={[BG]} />
			<Environment resolution={512} frames={1} environmentIntensity={1.1}>
				<color attach="background" args={['#070d14']} />
				{/* key: neutral softbox above and in front */}
				<Lightformer form="rect" intensity={2.4} color="#fff3e6" position={[8, 16, 10]} scale={[14, 9, 1]} target={[0, 0, 0]} />
				{/* rims: cyan left, cool white right, kept narrow for crisp edge separation */}
				<Lightformer form="rect" intensity={6.5} color="#3fd8ff" position={[-14, -2, -8]} scale={[2.6, 11, 1]} target={[0, 1, 0]} />
				<Lightformer form="rect" intensity={8} color="#9cc6f2" position={[14, -2, -8]} scale={[2.6, 11, 1]} target={[0, 1, 0]} />
				{/* top back strip: dimmer, it is what the lid reflects from high angles */}
				<Lightformer form="rect" intensity={2.6} color="#bfe6ff" position={[0, 15, -10]} scale={[16, 2, 1]} target={[0, 0, 0]} />
				<Lightformer form="rect" intensity={3.4} color="#d3e0ea" position={[-9, 6, 14]} scale={[14, 10, 1]} target={[0, 4, 0]} />
				{/* soft cool side fill so the shadow side of the body keeps some shape */}
				<Lightformer form="rect" intensity={1.3} color="#6f9fd0" position={[16, 3, 4]} scale={[6, 10, 1]} target={[0, 2, 0]} />
				<Lightformer form="rect" intensity={0.9} color="#7fa9c4" position={[0, 1.5, 16]} scale={[26, 1.6, 1]} target={[0, 3, 0]} />
			</Environment>
			<Model mirror />
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} renderOrder={2}>
				<circleGeometry args={[160, 128]} />
				<meshBasicMaterial color="#03060a" transparent opacity={0.74} alphaMap={fade} toneMapped={false} dithering />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={3}>
				<circleGeometry args={[15, 96]} />
				<meshBasicMaterial map={pool} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} dithering />
			</mesh>
			<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} renderOrder={3}>
				<circleGeometry args={[2.6, 64]} />
				<meshBasicMaterial map={core} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} dithering />
			</mesh>
			<Model />
		</>
	);
};

export const Scene2: React.FC = () => (
	<>
		<CameraRig />
		<Stage />
	</>
);
