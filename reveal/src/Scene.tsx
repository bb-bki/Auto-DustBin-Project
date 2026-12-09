import React, {useLayoutEffect, useMemo} from 'react';
import {staticFile, useCurrentFrame} from 'remotion';
import {useThree} from '@react-three/fiber';
import {Environment, Lightformer, useGLTF} from '@react-three/drei';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {FOV, GROUPS, S, cameraAt, ledIntensity, offsets, plinthOpacity, yawDeg, PartGroup} from './timeline';

export const GLB_URL = () => staticFile('smart-bin.glb');

const BG = '#04070b';

// Per-part look. The CAD file only carries debug colours, so the reveal restyles by mesh name.
const STYLE: Record<string, Partial<THREE.MeshPhysicalMaterialParameters>> = {
	body: {color: '#47525e', metalness: 0.55, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25},
	lid: {color: '#dfe3e8', metalness: 0.95, roughness: 0.27},
	plinth: {color: '#1a2027', metalness: 0.3, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4},
	tray: {color: '#2a323a', metalness: 0.3, roughness: 0.55},
	rod: {color: '#b3bac2', metalness: 1, roughness: 0.22},
	hinge_pin: {color: '#b3bac2', metalness: 1, roughness: 0.22},
	sensor_plate: {color: '#06080a', metalness: 0.7, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08},
	hcsr04_pcb: {color: '#0d3a8c', metalness: 0.2, roughness: 0.5},
	can: {color: '#6e757c', metalness: 1, roughness: 0.5},
	pcb: {color: '#0b5a2b', metalness: 0.15, roughness: 0.55},
	terminal: {color: '#1d4fd6', metalness: 0.1, roughness: 0.5},
	esp: {color: '#10297a', metalness: 0.2, roughness: 0.45},
	shifter: {color: '#b32621', metalness: 0.2, roughness: 0.5},
	usb: {color: '#c3c7cc', metalness: 1, roughness: 0.3},
	servo: {color: '#1b3c9a', metalness: 0.1, roughness: 0.5},
	horn: {color: '#f2f2f2', metalness: 0, roughness: 0.5},
};

const groupOf = (name: string): PartGroup =>
	(Object.keys(GROUPS) as PartGroup[]).find((g) => GROUPS[g].includes(name)) ?? 'base';

// ---------------------------------------------------------------- camera rig
const CameraRig: React.FC = () => {
	const frame = useCurrentFrame();
	const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
	useLayoutEffect(() => {
		const {position, target} = cameraAt(frame);
		camera.fov = FOV;
		camera.position.copy(position);
		camera.lookAt(target);
		camera.updateProjectionMatrix();
		camera.updateMatrixWorld(true);
	}, [camera, frame]);
	return null;
};

// ---------------------------------------------------------------- glow sprite texture
const useGlowTexture = () =>
	useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		grad.addColorStop(0, 'rgba(120,245,255,1)');
		grad.addColorStop(0.18, 'rgba(60,225,255,0.55)');
		grad.addColorStop(0.5, 'rgba(20,150,200,0.14)');
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, 128, 128);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);

// ---------------------------------------------------------------- model
const Model: React.FC<{mirror?: boolean}> = ({mirror = false}) => {
	const frame = useCurrentFrame();
	const gltf = useGLTF(GLB_URL()) as unknown as {scene: THREE.Group};
	const glow = useGlowTexture();

	// Smooth shading with hard edges kept (the CAD export has positions only, no normals).
	const parts = useMemo(() => {
		const out: {name: string; geometry: THREE.BufferGeometry}[] = [];
		gltf.scene.traverse((o) => {
			const m = o as THREE.Mesh;
			if (!m.isMesh) return;
			let geo = m.geometry.clone();
			geo.deleteAttribute('color');
			geo.deleteAttribute('normal');
			geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(38));
			out.push({name: m.name, geometry: geo});
		});
		return out;
	}, [gltf]);

	const off = offsets(frame);
	const ledI = ledIntensity(frame);
	const plinthO = plinthOpacity(frame);
	const yaw = THREE.MathUtils.degToRad(yawDeg(frame));
	const sensorOff = off.sensor;

	return (
		<group rotation={[0, yaw, 0]} scale={[1, mirror ? -1 : 1, 1]}>
			{/* CAD is Z-up in millimetres; this group converts to three's Y-up and 1 unit = 10 mm */}
			<group rotation={[-Math.PI / 2, 0, 0]} scale={S}>
				{parts.map(({name, geometry}) => {
					const g = groupOf(name);
					const style = STYLE[name] ?? STYLE.body;
					if (name === 'led') {
						return (
							<mesh key={name} geometry={geometry} position={off[g]}>
								<meshStandardMaterial
									color="#031114"
									emissive="#2be6ff"
									emissiveIntensity={ledI}
									toneMapped={false}
									roughness={0.3}
								/>
							</mesh>
						);
					}
					if (name === 'plinth') {
						return (
							<mesh key={name} geometry={geometry} position={off[g]} renderOrder={plinthO < 1 ? 5 : 0}>
								<meshPhysicalMaterial
									{...style}
									transparent={plinthO < 0.999}
									opacity={plinthO}
									depthWrite={plinthO >= 0.999}
									side={THREE.DoubleSide}
								/>
							</mesh>
						);
					}
					return (
						<mesh key={name} geometry={geometry} position={off[g]}>
							<meshPhysicalMaterial {...style} />
						</mesh>
					);
				})}

				{/* LED halo + cyan wash, parented to the sensor module so they travel with it */}
				{!mirror && (<group position={sensorOff}>
					{[-6, 6].map((x) => (
						<sprite key={x} position={[x, -69, 139.2]} scale={[46, 46, 1]} renderOrder={10}>
							<spriteMaterial
								map={glow}
								transparent
								depthWrite={false}
								blending={THREE.AdditiveBlending}
								opacity={Math.min(1, 0.12 + ledI / 5.5)}
								toneMapped={false}
							/>
						</sprite>
					))}
					<pointLight position={[0, -92, 139]} color="#38e1ff" intensity={ledI * 0.17} distance={6} decay={2} />
				</group>)}
			</group>
		</group>
	);
};

// ---------------------------------------------------------------- stage
const useFloorFade = () =>
	useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		grad.addColorStop(0, '#fff');
		grad.addColorStop(0.3, '#fff');
		grad.addColorStop(0.62, '#555');
		grad.addColorStop(1, '#000');
		g.fillStyle = grad;
		g.fillRect(0, 0, 256, 256);
		return new THREE.CanvasTexture(c);
	}, []);

const usePool = () =>
	useMemo(() => {
		const c = document.createElement('canvas');
		c.width = c.height = 256;
		const g = c.getContext('2d')!;
		const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
		grad.addColorStop(0, 'rgba(30,105,135,0.5)');
		grad.addColorStop(0.45, 'rgba(20,70,95,0.22)');
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, 256, 256);
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = THREE.SRGBColorSpace;
		return t;
	}, []);

const Stage: React.FC = () => {
	const floorFade = useFloorFade();
	const pool = usePool();
	return (
	<>
		<color attach="background" args={[BG]} />
		

		{/* Studio lighting lives in the environment: subtle key, cool rim, low fill. */}
		<Environment resolution={512} frames={1} environmentIntensity={1.25}>
			<color attach="background" args={['#0a131c']} />
			{/* subtle key: big soft box, high and slightly front-right */}
			<Lightformer form="rect" intensity={3.2} color="#fff1e2" position={[8, 16, 10]} scale={[20, 12, 1]} target={[0, 0, 0]} />
			{/* cool rim lights: tall strips behind and to each side */}
			<Lightformer form="rect" intensity={16} color="#35d6ff" position={[-14, 6, -8]} scale={[4, 24, 1]} target={[0, 4, 0]} />
			<Lightformer form="rect" intensity={11} color="#5aa8ff" position={[14, 6, -8]} scale={[4, 24, 1]} target={[0, 4, 0]} />
			{/* top-back kicker to separate the lid from the dark */}
			<Lightformer form="rect" intensity={7} color="#9fe8ff" position={[0, 15, -10]} scale={[18, 2.6, 1]} target={[0, 0, 0]} />
			{/* faint front-left fill so the front face keeps its shape */}
			<Lightformer form="rect" intensity={3.6} color="#cfe4f2" position={[-9, 6, 14]} scale={[16, 12, 1]} target={[0, 4, 0]} />
			{/* low front strip: gives the floor a long soft streak */}
			<Lightformer form="rect" intensity={1.1} color="#7fa9c4" position={[0, 1.5, 16]} scale={[26, 1.8, 1]} target={[0, 3, 0]} />
		</Environment>

		{/* mirrored copy under a translucent dark floor = soft studio reflection */}
		<Model mirror />

		{/* dark studio floor, fading to the background at the edge */}
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} renderOrder={2}>
			<circleGeometry args={[120, 96]} />
			<meshBasicMaterial color="#03060a" transparent opacity={0.82} alphaMap={floorFade} toneMapped={false} />
		</mesh>

		{/* soft light pool under the product */}
		<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={3}>
			<circleGeometry args={[15, 64]} />
			<meshBasicMaterial map={pool} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
		</mesh>

		<Model />
	</>
	);
};

export const Scene: React.FC = () => (
	<>
		<CameraRig />
		<Stage />
	</>
);
