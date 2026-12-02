import React from 'react';
import {AbsoluteFill} from 'remotion';
import {LogoLockup, LogoMark} from './Logo';
import {loadFonts} from './fonts';

loadFonts();

export const LogoMarkStill: React.FC = () => (
	<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
		<LogoMark size={1024} />
	</AbsoluteFill>
);
export const LogoLockupStill: React.FC = () => (
	<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
		<LogoLockup width={1600} />
	</AbsoluteFill>
);
