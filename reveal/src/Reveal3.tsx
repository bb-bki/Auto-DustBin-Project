import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Overlay3} from './Overlay3';
import {Scene3} from './Scene3';
import {HEIGHT, WIDTH} from './timeline3';
import {loadFonts} from './fonts';

loadFonts();

/** Lens finish over the 3D only (text stays clean): soft vignette plus a fine, zero-centred animated grain
 *  that also dithers the 8-bit banding in the dark floor gradient. */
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

export const Reveal3: React.FC = () => (
	<AbsoluteFill style={{background: '#04070b'}}>
		<ThreeCanvas
			width={WIDTH}
			height={HEIGHT}
			dpr={1}
			camera={{fov: 30, near: 1, far: 600, position: [0, 1, 70]}}
			gl={{antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.12}}
			style={{position: 'absolute', inset: 0}}
		>
			<Scene3 />
		</ThreeCanvas>
		<Finish />
		<Overlay3 />
	</AbsoluteFill>
);
