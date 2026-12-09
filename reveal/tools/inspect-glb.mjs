// Usage: node tools/inspect-glb.mjs public/smart-bin.glb
// Prints the node/mesh hierarchy of a GLB so animation code can target exact mesh names.
import {readFileSync} from 'node:fs';

const buf = readFileSync(process.argv[2] ?? 'public/smart-bin.glb');
if (buf.toString('ascii', 0, 4) !== 'glTF') throw new Error('not a GLB');
const jsonLen = buf.readUInt32LE(12);
const g = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen));
const r = (n) => Math.round(n * 10) / 10;

const walk = (i, depth = 0) => {
	const n = g.nodes[i];
	let info = '';
	if (n.mesh !== undefined) {
		for (const p of g.meshes[n.mesh].primitives) {
			const a = g.accessors[p.attributes.POSITION];
			info += `  tris=${g.accessors[p.indices].count / 3}  min=[${a.min.map(r)}]  max=[${a.max.map(r)}]  attrs=${Object.keys(p.attributes)}`;
		}
	}
	console.log(`${'  '.repeat(depth)}[${i}] ${n.name}${info}`);
	(n.children ?? []).forEach((c) => walk(c, depth + 1));
};
g.scenes[g.scene ?? 0].nodes.forEach((i) => walk(i));
console.log(`\n${g.nodes.length} nodes, ${g.meshes.length} meshes, ${(g.materials ?? []).length} materials`);
