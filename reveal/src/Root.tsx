import React from 'react';
import {Composition} from 'remotion';
import {Reveal} from './Reveal';
import {Reveal2} from './Reveal2';
import {Reveal3} from './Reveal3';
import {A_LEN, B_LEN, Compare, DriveV3} from './Extra';
import {DURATION as D2} from './timeline2';
import {LogoLockupStill, LogoMarkStill} from './LogoStills';
import {DURATION, FPS, HEIGHT, WIDTH} from './timeline';

export const Root: React.FC = () => (
	<>
		<Composition id="Reveal" component={Reveal} durationInFrames={DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
		<Composition id="Reveal2" component={Reveal2} durationInFrames={D2} fps={FPS} width={WIDTH} height={HEIGHT} />
		<Composition id="Reveal3" component={Reveal3} durationInFrames={D2} fps={FPS} width={WIDTH} height={HEIGHT} />
		<Composition id="DriveV3" component={DriveV3} durationInFrames={A_LEN} fps={FPS} width={WIDTH} height={HEIGHT} />
		<Composition id="Compare" component={Compare} durationInFrames={B_LEN} fps={FPS} width={WIDTH} height={HEIGHT} />
		<Composition id="LogoMark" component={LogoMarkStill} durationInFrames={1} fps={30} width={1024} height={1024} />
		<Composition id="LogoLockup" component={LogoLockupStill} durationInFrames={1} fps={30} width={1700} height={560} />
	</>
);
