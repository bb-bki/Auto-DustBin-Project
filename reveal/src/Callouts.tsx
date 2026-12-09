import React from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';
import {F, HEIGHT, PartGroup, Vec3, WIDTH, offsets, projectToScreen} from './timeline';

const CYAN = '#3de6ff';
const TEXT = '#eaf8ff';
const DIM = '#8fb9c8';
const HEAD = "'Chakra Petch', sans-serif";
const MONO = "'JetBrains Mono', monospace";

type Callout = {
	n: string;
	title: string;
	lines: string[];
	part: PartGroup;
	/** CAD millimetres, in the part's own rest position */
	anchor: Vec3;
	/** label box top-left in px */
	label: {x: number; y: number};
	side: 'left' | 'right';
	start: number;
};

const BOX_W = 470;

export const CALLOUTS: Callout[] = [
	{
		n: '01',
		title: 'SENSOR MODULE',
		lines: ['HC-SR04 ultrasonic', 'Opens at 20 cm or closer', 'Ø16.4 mm ports, 26 mm pitch'],
		part: 'sensor',
		anchor: [0, -66, 128.5],
		label: {x: 110, y: 250},
		side: 'left',
		start: 150,
	},
	{
		n: '02',
		title: 'LID SEAL',
		lines: ['2 mm locating lip', '0.3 mm seat gap', 'Hard stop at 88°'],
		part: 'lid',
		anchor: [36, -46, 153.8],
		label: {x: 1340, y: 120},
		side: 'right',
		start: 176,
	},
	{
		n: '03',
		title: 'BIN BODY',
		lines: ['Cavity 72 x 92 x 116 mm', 'Electronics fully outside', 'Flush 86 x 126.8 mm shell'],
		part: 'body',
		anchor: [43, 8, 96],
		label: {x: 1340, y: 640},
		side: 'right',
		start: 202,
	},
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = Easing.out(Easing.cubic);

const CalloutView: React.FC<{c: Callout; frame: number}> = ({c, frame}) => {
	const t = frame - c.start;
	if (t < 0) return null;

	const exit = 1 - clamp01((frame - (F.calloutEnd - 14)) / 12);
	if (exit <= 0) return null;

	const o = offsets(frame)[c.part];
	const a = projectToScreen([c.anchor[0] + o[0], c.anchor[1] + o[1], c.anchor[2] + o[2]], frame);

	const draw = easeOut(clamp01(t / 24));
	const reveal = easeOut(clamp01((t - 12) / 18));
	const markerIn = easeOut(clamp01(t / 10));

	const attach = {
		x: c.side === 'left' ? c.label.x + BOX_W : c.label.x,
		y: c.label.y + 66,
	};
	const elbow = {x: attach.x + (c.side === 'left' ? 64 : -64), y: attach.y};
	const path = `M ${a.x} ${a.y} L ${elbow.x} ${elbow.y} L ${attach.x} ${attach.y}`;
	const pulseR = 15 + 5 * Math.sin((frame / 30) * Math.PI * 2);
	const slide = (1 - reveal) * (c.side === 'left' ? -18 : 18);

	return (
		<g opacity={exit}>
			{/* leader */}
			<path d={path} fill="none" stroke={CYAN} strokeOpacity={0.28} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
			<path d={path} fill="none" stroke={CYAN} strokeWidth={1.8} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} strokeLinecap="round" strokeLinejoin="round" />

			{/* anchor marker */}
			<g opacity={markerIn}>
				<circle cx={a.x} cy={a.y} r={pulseR} fill="none" stroke={CYAN} strokeOpacity={0.55} strokeWidth={1.5} />
				<circle cx={a.x} cy={a.y} r={6 * markerIn} fill={CYAN} />
				<circle cx={a.x} cy={a.y} r={2.4} fill="#04202a" />
				{[0, 90, 180, 270].map((deg) => (
					<line
						key={deg}
						x1={a.x + Math.cos((deg * Math.PI) / 180) * 20}
						y1={a.y + Math.sin((deg * Math.PI) / 180) * 20}
						x2={a.x + Math.cos((deg * Math.PI) / 180) * 27}
						y2={a.y + Math.sin((deg * Math.PI) / 180) * 27}
						stroke={CYAN}
						strokeWidth={1.6}
					/>
				))}
			</g>

			{/* label */}
			<g transform={`translate(${c.label.x + slide} ${c.label.y})`} opacity={reveal}>
				<text x={0} y={14} fill={CYAN} fontFamily={MONO} fontSize={17} letterSpacing={3}>
					{c.n} / {c.part === 'sensor' ? 'SENSE' : c.part === 'lid' ? 'SEAL' : 'HOUSING'}
				</text>
				<text x={0} y={52} fill={TEXT} fontFamily={HEAD} fontWeight={600} fontSize={34} letterSpacing={5}>
					{c.title}
				</text>
				<line x1={0} y1={66} x2={BOX_W * reveal} y2={66} stroke={CYAN} strokeWidth={1.6} />
				{c.lines.map((l, i) => {
					const li = easeOut(clamp01((t - 20 - i * 5) / 14));
					return (
						<text key={l} x={0} y={102 + i * 30} fill={DIM} fontFamily={MONO} fontWeight={400} fontSize={20} opacity={li}>
							{l}
						</text>
					);
				})}
			</g>
		</g>
	);
};

export const Callouts: React.FC = () => {
	const frame = useCurrentFrame();
	if (frame < F.calloutStart || frame > F.calloutEnd) return null;
	return (
		<svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{position: 'absolute', inset: 0}}>
			{CALLOUTS.map((c) => (
				<CalloutView key={c.n} c={c} frame={frame} />
			))}
		</svg>
	);
};

// keep interpolate imported for tree-shaking friendliness in studio
void interpolate;
