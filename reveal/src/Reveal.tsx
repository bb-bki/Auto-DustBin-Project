import React from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Callouts} from './Callouts';
import {Hud} from './Hud';
import {Scene} from './Scene';
import {FOV, HEIGHT, WIDTH} from './timeline';

// Bundled fonts (no network at render time): Chakra Petch for display, JetBrains Mono for specs.
if (typeof document !== 'undefined') {
	const handle = delayRender('Loading fonts');
	const faces: [string, string, string][] = [
		['Chakra Petch', 'chakra-petch-latin-500-normal.woff2', '500'],
		['Chakra Petch', 'chakra-petch-latin-600-normal.woff2', '600'],
		['Chakra Petch', 'chakra-petch-latin-700-normal.woff2', '700'],
		['JetBrains Mono', 'jetbrains-mono-latin-400-normal.woff2', '400'],
		['JetBrains Mono', 'jetbrains-mono-latin-500-normal.woff2', '500'],
	];
	Promise.all(
		faces.map(([family, file, weight]) =>
			new FontFace(family, `url(${staticFile('fonts/' + file)})`, {weight}).load().then((f) => (document.fonts as unknown as {add(f: FontFace): void}).add(f)),
		),
	)
		.then(() => continueRender(handle))
		.catch((e) => {
			console.error(e);
			continueRender(handle);
		});
}

export const Reveal: React.FC = () => (
	<AbsoluteFill style={{background: '#04070b'}}>
		<ThreeCanvas
			width={WIDTH}
			height={HEIGHT}
			dpr={1}
			camera={{fov: FOV, near: 1, far: 400, position: [0, 1, 70]}}
			gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05}}
			style={{position: 'absolute', inset: 0}}
		>
			<Scene />
		</ThreeCanvas>
		<Callouts />
		<Hud />
	</AbsoluteFill>
);
