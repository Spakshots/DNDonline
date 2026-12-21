// Materialize the hosted bundle from the adjacent source-of-truth Node game.
import {cp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hostedUI} from './hosted-ui.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const game=process.argv[2]?resolve(process.argv[2]):resolve(root,'../pixel-hangout');
await rm(resolve(root,'client'),{recursive:true,force:true});await rm(resolve(root,'shared'),{recursive:true,force:true});
await cp(resolve(game,'client'),resolve(root,'client'),{recursive:true});
await cp(resolve(game,'shared'),resolve(root,'shared'),{recursive:true});
await mkdir(resolve(root,'client/socket.io'),{recursive:true});await mkdir(resolve(root,'client/vendor'),{recursive:true});
await cp(resolve(root,'worker/browser-transport.js'),resolve(root,'client/socket.io/socket.io.js'));
await cp(resolve(game,'node_modules/phaser/dist/phaser.esm.min.js'),resolve(root,'client/vendor/phaser.esm.js'));
const p=resolve(root,'client/src/tabletop.js'),s=await readFile(p,'utf8');
const old='t-lastSend>60){const d=.00014*Math.max(60,t-lastSend>150?60:t-lastSend)';
if(!s.includes(old))throw Error('Hosted board cadence needs review after upstream edits.');
await writeFile(p,s.replace(old,'t-lastSend>175){const d=.00014*Math.max(150,Math.min(220,t-lastSend))'));
await hostedUI(root);
console.log('Hosted client synchronized from game source.');
