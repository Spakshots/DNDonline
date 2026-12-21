// Apply only hosted-account UI differences to the canonical Node game client.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
export async function hostedUI(root){
 async function edit(file,changes,append=''){
  const p=resolve(root,file);let s=await readFile(p,'utf8');for(const [from,to] of changes){if(!s.includes(from))throw Error('Hosted integration needs review: '+file+' missing '+from.slice(0,80));s=s.replace(from,to)}await writeFile(p,s+append);
 }
 await edit('client/index.html',[
 ['<div id="dm-dropdown" class="panel" hidden>','<div id="dm-dropdown" class="panel" hidden><div id="campaign-badge" hidden><strong id="campaign-label">Campaign</strong><small id="campaign-code"></small></div><a class="campaign-menu-link" href="/campaign">Campaign account</a>'],
 ['<button type="button" id="dm-login">Dungeon Master</button>','<button type="button" id="dm-login" hidden>Dungeon Master</button>']
 ]);
 await edit('client/style.css',[],`\n#campaign-badge{padding:5px 3px;border-bottom:1px solid #83967c44;margin-bottom:4px}#campaign-badge strong{font-size:13px;color:#f2dda4}#campaign-code{margin-top:4px;letter-spacing:.06em}.campaign-menu-link{display:grid;place-items:center;text-decoration:none;border:1px solid #748c7255;border-radius:8px;min-height:35px;background:#26443b;color:#f3e2ae;font-size:12px}.campaign-menu-link:hover{background:#345347}\n`);
 await edit('client/src/tabletop.js',[
 ['const was=state.active;state=s;',`const was=state.active;state=s;
 if(typeof s.dm==='boolean'){dm=s.dm;$('dm-login').hidden=!dm;$('dm-login').textContent='Dungeon Master tools';if(open)$('board-tools').hidden=!dm}
 if(s.campaign){$('campaign-badge').hidden=false;$('campaign-label').textContent=s.campaign.name||'Your campaign';$('campaign-code').textContent=(s.campaign.role==='host'?'DM · ':'Player · ')+(s.campaign.code?'Code '+s.campaign.code:'');}`],
 ["dm=false;hide();$('dm-login').textContent='Dungeon Master';$('board-open').hidden=true","dm=false;hide();$('dm-login').hidden=true;$('dm-login').textContent='Dungeon Master';$('board-open').hidden=true"],
 ["if(dm)show();else{$('dm-auth').hidden=false;$('dm-password').focus()}","if(dm)show();else tell('Only the campaign host can open DM tools.',true)"]
 ]);
 await edit('client/src/main.js',[
 ["socket.on('connect_error',","socket.on('realm-resume',data=>{if(!selfId&&data?.id){joining=false;enter(data)}});\nsocket.on('connect_error',"]
 ]);
}
