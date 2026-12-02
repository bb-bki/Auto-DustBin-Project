import React from 'react';

/** KangaLife mark: a K whose lower leg is a hind leg with a foot, and a leap dot where the arm ends. */
export const LogoMark: React.FC<{size?: number}> = ({size = 120}) => (
	<svg width={size} height={size} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
		<path
			d="M14 6 H84 L114 36 V106 a8 8 0 0 1 -8 8 H14 a8 8 0 0 1 -8 -8 V14 a8 8 0 0 1 8 -8 Z"
			stroke="#3DE6FF"
			strokeWidth="4"
			strokeLinejoin="round"
		/>
		<rect x="31" y="27" width="12" height="66" rx="3" fill="#EAF8FF" />
		<path d="M43 63 L80 33" stroke="#EAF8FF" strokeWidth="12" strokeLinecap="round" />
		<path d="M45 62 L70 80 L70 94 L91 94" stroke="#EAF8FF" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
		<circle cx="90" cy="27" r="7.5" fill="#FF8A3D" />
	</svg>
);

/** Mark + wordmark. Aspect 3.2 : 1 so it can be placed at a known width. */
export const LogoLockup: React.FC<{width?: number}> = ({width = 480}) => {
	const h = width / 3.2;
	return (
		<div style={{display: 'flex', alignItems: 'center', width, height: h, gap: h * 0.2}}>
			<LogoMark size={h} />
			<div style={{display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
				<div style={{fontFamily: "'Chakra Petch', sans-serif", fontWeight: 700, fontSize: h * 0.4, letterSpacing: h * 0.045, color: '#EAF8FF', lineHeight: 1}}>
					KANGA<span style={{color: '#3DE6FF'}}>LIFE</span>
				</div>
				<div style={{fontFamily: "'JetBrains Mono', monospace", fontSize: h * 0.092, letterSpacing: h * 0.035, color: '#8FB9C8', marginTop: h * 0.1, whiteSpace: 'nowrap'}}>
					SMART LIVING / ZERO TOUCH
				</div>
			</div>
		</div>
	);
};
