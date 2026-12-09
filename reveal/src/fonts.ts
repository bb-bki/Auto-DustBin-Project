import {continueRender, delayRender, staticFile} from 'remotion';

let started = false;
/** Bundled fonts so rendering needs no network. */
export const loadFonts = () => {
	if (started || typeof document === 'undefined') return;
	started = true;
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
};
