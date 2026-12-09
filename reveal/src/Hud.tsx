import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {DURATION, FPS, HEIGHT, WIDTH} from './timeline';

const CYAN = '#3de6ff';
const HEAD = "'Chakra Petch', sans-serif";
const MONO = "'JetBrains Mono', monospace";

const PHASES: {from: number; to: number; n: string; label: string}[] = [
	{from: 0, to: 90, n: '01', label: 'APPROACH'},
	{from: 90, to: 150, n: '02', label: 'DISASSEMBLE'},
	{from: 150, to: 270, n: '03', label: 'INSPECT'},
	{from: 270, to: 322, n: '04', label: 'REASSEMBLE'},
];

const fadeWindow = (f: number, a: number, b: number, fade = 8) =>
	interpolate(f, [a, a + fade, b - fade, b], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

const Corner: React.FC<{x: number; y: number; sx: 1 | -1; sy: 1 | -1}> = ({x, y, sx, sy}) => (
	<path d={`M ${x} ${y + sy * 34} L ${x} ${y} L ${x + sx * 34} ${y}`} fill="none" stroke={CYAN} strokeOpacity={0.45} strokeWidth={1.6} />
);

export const Hud: React.FC = () => {
	const frame = useCurrentFrame();
	const seconds = frame / FPS;
	const intro = interpolate(frame, [4, 26], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
	const tag = interpolate(frame, [318, 342], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

	return (
		<AbsoluteFill>
			{/* vignette so the dark studio falls off at the edges */}
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 70% at 50% 46%, rgba(0,0,0,0) 45%, rgba(2,4,7,0.78) 100%)'}} />

			<svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0}}>
				<g opacity={intro}>
					<Corner x={56} y={56} sx={1} sy={1} />
					<Corner x={WIDTH - 56} y={56} sx={-1} sy={1} />
					<Corner x={56} y={HEIGHT - 56} sx={1} sy={-1} />
					<Corner x={WIDTH - 56} y={HEIGHT - 56} sx={-1} sy={-1} />
				</g>
			</svg>

			{/* top left wordmark */}
			<div style={{position: 'absolute', left: 90, top: 84, opacity: intro, transform: `translateY(${(1 - intro) * -10}px)`}}>
				<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 26, letterSpacing: '0.34em', color: '#eaf8ff'}}>AUTO-DUSTBIN</div>
				<div style={{fontFamily: MONO, fontSize: 14, letterSpacing: '0.22em', color: '#6fa5b8', marginTop: 8}}>SMART BIN / V2 / PRODUCT REVEAL</div>
			</div>

			{/* top right clock */}
			<div style={{position: 'absolute', right: 90, top: 86, opacity: intro, fontFamily: MONO, fontSize: 15, letterSpacing: '0.2em', color: '#6fa5b8', textAlign: 'right'}}>
				<div>T+ {seconds.toFixed(2).padStart(5, '0')} S</div>
				<div style={{marginTop: 6}}>
					F {String(Math.round(frame)).padStart(3, '0')} / {DURATION}
				</div>
			</div>

			{/* phase label */}
			{PHASES.map((p) => (
				<div
					key={p.n}
					style={{
						position: 'absolute',
						left: 90,
						bottom: 92,
						opacity: fadeWindow(frame, p.from, p.to) * intro,
						fontFamily: MONO,
						fontSize: 18,
						letterSpacing: '0.3em',
						color: '#9fd8e6',
					}}
				>
					<span style={{color: CYAN}}>{p.n}</span>
					<span style={{margin: '0 14px', color: '#2a6676'}}>/</span>
					{p.label}
				</div>
			))}

			{/* closing tagline */}
			<div style={{position: 'absolute', left: 90, bottom: 80, opacity: tag, transform: `translateY(${(1 - tag) * 14}px)`}}>
				<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 64, letterSpacing: '0.2em', color: '#f2fbff'}}>AUTO-DUSTBIN</div>
				<div style={{fontFamily: MONO, fontSize: 24, letterSpacing: '0.28em', color: CYAN, marginTop: 10}}>WAVE. IT OPENS.</div>
			</div>

			{/* fade up from black */}
			<AbsoluteFill style={{background: '#000', opacity: interpolate(frame, [0, 22], [1, 0], {extrapolateRight: 'clamp'})}} />
		</AbsoluteFill>
	);
};
