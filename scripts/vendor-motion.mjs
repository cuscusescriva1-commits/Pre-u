import { build } from 'esbuild';
import { readFile,writeFile,mkdir } from 'node:fs/promises';
const root = new URL('../',import.meta.url);
const dir = new URL('assets/vendor/',root);
await mkdir(dir,{recursive:true});
const libs = ['motion','framer-motion','motion-dom','motion-utils'];
const licenses = await Promise.all(libs.map(async p => p+'\n'+await readFile(new URL('node_modules/'+p+'/LICENSE.md',root),'utf8')));
await writeFile(new URL('MOTION-LICENSES.txt',dir),licenses.join('\n\n'));
await build({
  absWorkingDir: new URL('.',root).pathname,
  stdin:{contents:'export { animate } from "motion/mini";',resolveDir:new URL('.',root).pathname,sourcefile:'motion-mini-entry.js'},
  bundle:true, minify:true, format:'iife',globalName:'PresuMotion',target:'safari15.4',
  outfile:new URL('motion-mini.js',dir).pathname,
  banner:{js:'/*! Motion mini · Motion 15.0.3 · MIT · see MOTION-LICENSES.txt */'},
  legalComments:'inline'
});
