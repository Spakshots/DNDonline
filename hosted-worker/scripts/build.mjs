// Deterministic dependency-free one-file Worker ESM bundle compatible with Sites Worker starter.
// Browser assets are embedded and served by the authenticated Worker; no standalone asset files.
import {readFile,readdir,mkdir,writeFile,rm,cp} from 'node:fs/promises';
import {resolve,dirname,extname,relative} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const modules=['shared/interior-preserved.js','shared/map.js','shared/environment.js','shared/races.js','shared/equipment.js','shared/ability-rolls.js','shared/rules.js','shared/check-requests.js','shared/item-transfer.js','shared/custom-abilities.js','shared/encounter.js','shared/event-triggers.js','shared/population.js','shared/custom-npcs.js','shared/board-npc.js','shared/initiative.js','shared/tabletop-tokens.js','shared/possession.js','shared/session-snapshots.js','shared/world-draft.js','shared/campaign-world.js','shared/campaign-world-session.js','worker/chat-moderation.js','worker/realm.js','worker/pdf-text.js'];
const alias=path=>path.split('/').at(-1).replace(/\.js$/,'');
function transform(source,filename){return source.replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm,(_,names,path)=>'const {'+names.replace(/\s+as\s+/g,':')+'}=__modules['+JSON.stringify(alias(path))+'];').replace(/^export\s+(?=(const|let|var|function|async function|class)\s)/gm,'')}
let out='// Generated. Edit worker/ or client/, then run npm run build.\nconst __modules=Object.create(null);\n';
for(const file of modules){const path=resolve(root,file),code=await readFile(path,'utf8'),names=Object.keys(await import(pathToFileURL(path).href));
 out+='__modules['+JSON.stringify(alias(file))+']=(()=>{\n'+transform(code,file)+'\nreturn {'+names.join(',')+'};\n})();\n'
}
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.txt':'text/plain; charset=utf-8','.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const assets={};
async function collect(dir,prefix){for(const ent of await readdir(dir,{withFileTypes:true})){if(ent.name.startsWith('.'))continue;const path=resolve(dir,ent.name);if(ent.isDirectory())await collect(path,prefix+ent.name+'/');else if(ent.isFile()){const bytes=await readFile(path),type=mime[extname(ent.name)]||'application/octet-stream';assets[prefix+ent.name]={type,...(type.startsWith('text/')||type.startsWith('application/javascript')?{text:bytes.toString('utf8')}:{base64:bytes.toString('base64')})}}}}
await collect(resolve(root,'client'),'/');await collect(resolve(root,'shared'),'/shared/');
out+='__modules.assets={ASSETS:'+JSON.stringify(assets)+'};\n';
out+=transform(await readFile(resolve(root,'worker/index.js'),'utf8'),'worker/index.js');
const dist=resolve(root,'dist');
await rm(dist,{recursive:true,force:true});await mkdir(resolve(dist,'server'),{recursive:true});await mkdir(resolve(dist,'.openai'),{recursive:true});
await writeFile(resolve(dist,'server/index.js'),out);await cp(resolve(root,'.openai/hosting.json'),resolve(dist,'.openai/hosting.json'));await cp(resolve(root,'drizzle'),resolve(dist,'drizzle'),{recursive:true});
const w=await import(pathToFileURL(resolve(dist,'server/index.js')).href+'?built='+Date.now());if(typeof w.default?.fetch!=='function')throw Error('Worker entry point missing');
console.log('Built valid ESM:',Math.round(out.length/1024)+' KiB source,',Object.keys(assets).length,'gated assets with D1 migrations');
