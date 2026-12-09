import {Config} from '@remotion/cli/config';

Config.setOverwriteOutput(true);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(94);
// WebGL via ANGLE. On a headless box without a GPU pass `--gl=swangle` on the CLI.
Config.setChromiumOpenGlRenderer('angle');
Config.setPublicDir('public');
