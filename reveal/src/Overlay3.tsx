import React from 'react';
import {Easing, interpolate, useCurrentFrame, staticFile, Img} from 'remotion';
import {LogoLockup} from './Logo';
import {
	HEIGHT, HINGE, IA, IC, ob, pulse, warp, WIDTH, STAGE_LEN, STAGE_START, Vec3, clamp01, ledOpen, lidAngle, lidPoint, offsets, projectToScreen, stageRange, SHOT,
} from './timeline3';

const CYAN = '#3de6ff';
const TEXT = '#eaf8ff';
const DIM = '#8fb9c8';
const HEAD = "'Chakra Petch', sans-serif";
const MONO = "'JetBrains Mono', monospace";
const easeOut = Easing.out(Easing.cubic);
const fadeIO = (f: number, a: number, b: number, e = 10) => clamp01((f - a) / e) * clamp01((b - f) / e);

type Card = {n: string; title: string; lines: string[]; side: 'left' | 'right'; y: number; a: number; b: number; anchor: (f: number) => Vec3};
const CARD_W = 470;

const CardView: React.FC<{c: Card; f: number}> = ({c, f}) => {
	const o = fadeIO(f, c.a, c.b);
	if (o <= 0.001) return null;
	const t = easeOut(clamp01((f - c.a) / 22));
	const x = c.side === 'left' ? 110 : WIDTH - 110 - CARD_W;
	const slide = (c.side === 'left' ? -1 : 1) * 24 * (1 - t);
	const edgeX = c.side === 'left' ? x + CARD_W : x;
	const lineY = c.y + 36;
	const p = projectToScreen(c.anchor(f), f);
	// elbow leader: a short horizontal stub out of the card, then a straight run to the anchor, drawn on with t
	const dir = c.side === 'left' ? 1 : -1;
	const kx = edgeX + dir * 34;
	const l1 = Math.abs(kx - edgeX);
	const l2 = Math.hypot(p.x - kx, p.y - lineY);
	const total = l1 + l2;
	const drawn = total * t;
	const path = `M ${edgeX} ${lineY} L ${kx} ${lineY} L ${p.x} ${p.y}`;
	return (
		<>
			<svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', inset: 0, opacity: o}}>
				<path d={path} fill="none" stroke={CYAN} strokeOpacity={0.25} strokeWidth={5} strokeLinejoin="round" strokeDasharray={`${drawn} ${total + 10}`} />
				<path d={path} fill="none" stroke={CYAN} strokeWidth={1.5} strokeLinejoin="round" strokeDasharray={`${drawn} ${total + 10}`} />
				<circle cx={edgeX} cy={lineY} r={2.4} fill={CYAN} />
				<circle cx={p.x} cy={p.y} r={11} fill={CYAN} opacity={0.12 * t} />
				<circle cx={p.x} cy={p.y} r={5.5} fill="none" stroke={CYAN} strokeWidth={1.8} opacity={t} />
				<circle cx={p.x} cy={p.y} r={1.9} fill={CYAN} opacity={t} />
			</svg>
			<div style={{position: 'absolute', left: x + slide, top: c.y, width: CARD_W, opacity: o, borderLeft: `3px solid ${CYAN}`, padding: '4px 0 6px 20px', background: 'linear-gradient(90deg, rgba(5,10,16,0.72), rgba(5,10,16,0))'}}>
				<div style={{fontFamily: MONO, fontSize: 18, color: CYAN, letterSpacing: 4}}>{c.n}</div>
				<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 40, color: TEXT, letterSpacing: 2.5, marginTop: 2, lineHeight: 1.1}}>{c.title}</div>
				{c.lines.map((l) => (
					<div key={l} style={{fontFamily: MONO, fontSize: 21, color: DIM, marginTop: 9, letterSpacing: 0.5}}>{l}</div>
				))}
			</div>
		</>
	);
};

// ------------------------------------------------------------------ mechanism cards (shot 3)
const MECH: Card[] = [
	{n: '01 / 03', title: 'SERVO ON THE HINGE', lines: ['Shaft sits on the hinge axis', 'Horn bolts straight to the lid arm'], side: 'right', y: 690, a: 585, b: 840, anchor: () => [30, 55.1, 134]},
	{n: '02 / 03', title: 'NO ROD, NO CRANK', lines: ['One joint between servo and lid', 'Fewer tight parts to jam'], side: 'right', y: 470, a: 660, b: 840, anchor: (f) => lidPoint([12, 55.1, 148], f)},
	{n: '03 / 03', title: 'ARMS IN SLOTS', lines: ['Lid arms swing inside the rear column', 'Opens to 88 deg, slot wall is the stop'], side: 'right', y: 250, a: 735, b: 840, anchor: (f) => lidPoint([-30, 55.1, 150], f)},
];

// ------------------------------------------------------------------ tour cards (shot 4)
const TOUR = [
	{title: 'BASE PLINTH', lines: ['Houses every electronic part', 'Tray carries the board stack'], anchor: [0, -65.6, 18] as Vec3, g: 'base' as const},
	{title: 'CONTROL BOARD', lines: ['ESP32-C3 microcontroller', 'Level shifter, terminals, USB'], anchor: [-3, -47, 19.7] as Vec3, g: 'elec' as const},
	{title: 'BIN BODY', lines: ['Holds the waste', 'Rear column holds the servo and arm slots'], anchor: [43, 0, 98] as Vec3, g: 'body' as const},
	{title: 'SENSOR MODULE', lines: ['HC-SR04 ultrasonic, opens at 20 cm', 'Red LED closed, green LED open'], anchor: [0, -65.6, 128] as Vec3, g: 'sensor' as const},
	{title: 'LID DRIVE', lines: ['Servo shaft is the hinge', 'No rod, no crank'], anchor: [30, 55.1, 134] as Vec3, g: 'drive' as const},
	{title: 'LID', lines: ['Two arms swing in the rear slots', 'Seats flush when closed'], anchor: [30, -65, 158] as Vec3, g: 'lid' as const},
];
const TOUR_CARDS: Card[] = TOUR.map((t, k) => {
	const [a, b] = stageRange(k);
	return {
		n: `${String(k + 1).padStart(2, '0')} / 06`,
		title: t.title,
		lines: t.lines,
		side: k % 2 === 0 ? 'right' : 'left',
		y: 400,
		a: ob(IA + 7 + 7 * k),
		b: b + 4,
		anchor: (f: number) => {
			const o = offsets(f)[t.g];
			return [t.anchor[0] + o[0], t.anchor[1] + o[1], t.anchor[2] + o[2]];
		},
	};
});

// ------------------------------------------------------------------ chips and bits
const Chip: React.FC<{f: number}> = ({f}) => {
	const open = ledOpen(f);
	const detected = f >= ob(IC + 7) && f < 540 ? true : f >= ob(IC + 19 + 7) && f < 840;
	const o = fadeIO(f, 312, 536, 14) + fadeIO(f, 548, 836, 14);
	if (o <= 0) return null;
	const row = (k: string, v: string, col: string) => (
		<div style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 8}}>
			<div style={{width: 11, height: 11, borderRadius: 6, background: col, boxShadow: `0 0 12px ${col}`}} />
			<div style={{fontFamily: MONO, fontSize: 19, color: DIM, letterSpacing: 2, width: 100}}>{k}</div>
			<div style={{fontFamily: MONO, fontSize: 19, color: TEXT, letterSpacing: 2}}>{v}</div>
		</div>
	);
	return (
		<div style={{position: 'absolute', right: 90, top: 70, opacity: Math.min(1, o), padding: '16px 24px', background: 'rgba(5,10,16,0.55)', border: '1px solid rgba(61,230,255,0.3)'}}>
			{row('SENSOR', detected ? 'HAND < 20 CM' : 'IDLE', detected ? '#2dff7a' : '#6b7c86')}
			{row('LID', open > 0.5 ? 'OPEN' : 'CLOSED', open > 0.5 ? '#2dff7a' : '#ff3a2a')}
		</div>
	);
};

const Flash: React.FC<{f: number}> = ({f}) => {
	const cuts = [SHOT.pullout[0], SHOT.mech[0], SHOT.anatomy[0]];
	const o = Math.max(0, ...cuts.map((c) => (f >= c && f < c + 6 ? 0.28 * (1 - (f - c) / 6) : 0)));
	return o > 0 ? <div style={{position: 'absolute', inset: 0, background: CYAN, opacity: o, mixBlendMode: 'screen'}} /> : null;
};

export const Overlay3: React.FC = () => {
	const f = warp(useCurrentFrame());

	// brand sting at the end of the tease
	const stingO = fadeIO(f, 222, 297, 24);
	const cornerO = f >= 304 && f < 1596 ? clamp01((f - 304) / 16) * (1 - clamp01((f - 1580) / 16)) : 0;

	// finale
	const FB = [0, 1, 2, 3];
	const fin = (d: number) => easeOut(clamp01((f - ob(IA + 59 + FB[d === 0 ? 0 : d === 10 ? 1 : d === 20 ? 2 : 3])) / 40));
	const finO = (d: number) => fin(d);

	return (
		<>
			{TOUR_CARDS.map((c) => <CardView key={c.n} c={c} f={f} />)}
			{MECH.map((c) => <CardView key={c.n} c={c} f={f} />)}

			{f >= SHOT.mech[0] && f < SHOT.mech[1] && (
				<div style={{position: 'absolute', left: 110, top: 160, opacity: fadeIO(f, 556, 836, 14)}}>
					<div style={{fontFamily: MONO, fontSize: 18, color: CYAN, letterSpacing: 5}}>MECHANISM / V3 DIRECT DRIVE</div>
					<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 62, color: TEXT, letterSpacing: 3, lineHeight: 1.05, marginTop: 6}}>ONE SERVO.<br />ONE HINGE.<br />ZERO TOUCH.</div>
				</div>
			)}

			{f >= SHOT.anatomy[0] && f < 930 && (
				<div style={{position: 'absolute', left: 110, top: 150, opacity: fadeIO(f, 860, 928, 14)}}>
					<div style={{fontFamily: MONO, fontSize: 18, color: CYAN, letterSpacing: 5}}>ANATOMY / V3</div>
					<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 56, color: TEXT, letterSpacing: 3, marginTop: 6}}>BOTTOM TO TOP</div>
				</div>
			)}

			<Chip f={f} />

			{stingO > 0 && (
				<div style={{position: 'absolute', left: 110, top: 800, opacity: stingO, transform: `translateY(${(1 - stingO) * 14}px)`}}>
					<LogoLockup width={620} />
				</div>
			)}
			{cornerO > 0 && (
				<div style={{position: 'absolute', left: 70, top: 56, opacity: cornerO * 0.9}}>
					<Img src={staticFile('logo-mark.png')} style={{width: 58, height: 58}} />
				</div>
			)}
			{cornerO > 0 && (
				<div style={{position: 'absolute', left: 150, top: 62, opacity: cornerO, display: 'flex', alignItems: 'center', gap: 14, padding: '9px 18px', border: `1.5px solid ${CYAN}`, background: 'rgba(5,10,16,0.6)'}}>
					<div style={{width: 10, height: 10, borderRadius: 5, background: CYAN, boxShadow: `0 0 12px ${CYAN}`}} />
					<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 24, color: TEXT, letterSpacing: 4}}>V3</div>
					<div style={{fontFamily: MONO, fontSize: 18, color: CYAN, letterSpacing: 4}}>FINAL DESIGN</div>
				</div>
			)}

			{/* finale: the last 45 frames are static and are the source of deck slide 1 */}
			{f >= 1596 && (
				<>
					<div style={{position: 'absolute', left: 110, top: 150, opacity: finO(0), transform: `translateY(${(1 - fin(0)) * 18}px)`}}>
						<LogoLockup width={640} />
					</div>
					<div style={{position: 'absolute', left: 110, top: 470, opacity: finO(10), transform: `translateY(${(1 - fin(10)) * 22}px)`}}>
						<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 138, color: TEXT, letterSpacing: 4, lineHeight: 1}}>AUTO-</div>
						<div style={{fontFamily: HEAD, fontWeight: 700, fontSize: 138, color: CYAN, letterSpacing: 4, lineHeight: 1}}>DUSTBIN</div>
					</div>
					<div style={{position: 'absolute', left: 114, top: 790, width: 120, height: 3, background: CYAN, opacity: finO(20)}} />
					<div style={{position: 'absolute', left: 110, top: 815, opacity: finO(24), transform: `translateY(${(1 - fin(24)) * 16}px)`}}>
						<div style={{fontFamily: HEAD, fontWeight: 500, fontSize: 44, color: TEXT, letterSpacing: 1.5}}>The bin that opens before you touch it.</div>
						<div style={{fontFamily: MONO, fontSize: 21, color: DIM, letterSpacing: 4, marginTop: 18}}>ESP32-C3  /  HC-SR04  /  DIRECT DRIVE SERVO</div>
					</div>
				</>
			)}

			<Flash f={f} />
			{f < 14 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: 1 - f / 14}} />}
		</>
	);
};
