// Apply only hosted-account UI differences to the canonical Node game client.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
export async function hostedUI(root){
 async function edit(file,changes,append=''){
  const p=resolve(root,file);let s=await readFile(p,'utf8');for(const [from,to] of changes){if(!s.includes(from))throw Error('Hosted integration needs review: '+file+' missing '+from.slice(0,80));s=s.replace(from,to)}await writeFile(p,s+append);
 }
 await edit('client/index.html',[
 ['<div id="dm-dropdown" class="panel" hidden>','<div id="dm-dropdown" class="panel" hidden><div id="campaign-badge" hidden><strong id="campaign-label">Campaign</strong><button type="button" id="campaign-invite" hidden aria-expanded="false">Invite</button><small id="campaign-code" hidden></small><button type="button" id="campaign-copy" hidden>Copy join code</button></div><a class="campaign-menu-link" href="/campaign">Saved realms</a>'],
 ['<button type="button" id="board-explore">Explore map</button>','<button type="button" id="board-copy-code" hidden>Copy join code</button><button type="button" id="board-explore">Explore map</button>'],
 ['<h3>Environment controller</h3>','<a class="campaign-menu-link" href="/dm-requests" target="_blank" rel="noopener">Development requests / PDF inbox</a><h3>Environment controller</h3>'],
 ['<button type="button" id="dm-login">Dungeon Master</button>','<button type="button" id="dm-login" hidden>Dungeon Master</button>']
 ]);
 await edit('client/style.css',[],`\n#campaign-badge{padding:5px 3px;border-bottom:1px solid #83967c44;margin-bottom:4px}#campaign-badge strong{font-size:13px;color:#f2dda4}#campaign-code{display:block;margin-top:4px;letter-spacing:.06em;font-size:13px}#campaign-copy,#campaign-invite{width:100%;margin-top:6px}#campaign-copy[hidden],#campaign-code[hidden],#campaign-invite[hidden],#board-copy-code[hidden]{display:none}.campaign-menu-link{display:grid;place-items:center;text-decoration:none;border:1px solid #748c7255;border-radius:8px;min-height:35px;background:#26443b;color:#f3e2ae;font-size:12px}.campaign-menu-link:hover{background:#345347}\n`);
 await edit('client/src/tabletop.js',[
 ["$('dm-menu').onclick=dropdown;",`function hideCampaignInvite(){ $('campaign-code').hidden=true;$('campaign-copy').hidden=true;$('campaign-invite').setAttribute('aria-expanded','false') }
 $('dm-menu').onclick=()=>{dropdown();hideCampaignInvite()};
 $('campaign-invite').onclick=()=>{const open=$('campaign-code').hidden;if(!state.campaign?.code||!dm)return;$('campaign-code').hidden=$('campaign-copy').hidden=!open;$('campaign-invite').setAttribute('aria-expanded',String(open))};
 async function copyCampaignCode(button){const value=state.campaign?.code;if(!dm||state.campaign?.role!=='host'||!value)return;try{await navigator.clipboard.writeText(value);button.textContent='Copied!';sound('join');setTimeout(()=>{button.textContent='Copy join code'},1500)}catch{const box=$('campaign-code');if(button.id==='board-copy-code'){tell('Join code: '+value+' (Menu → Campaign account to select it)');return}const selection=getSelection(),range=document.createRange();range.selectNodeContents(box);selection.removeAllRanges();selection.addRange(range);button.textContent='Select & copy';setTimeout(()=>{button.textContent='Copy join code'},2000)}}
 for(const id of ['campaign-copy','board-copy-code'])$(id).onclick=()=>copyCampaignCode($(id));`],
 ['const was=state.active;state=s;',`const was=state.active;state=s;
 if(typeof s.dm==='boolean'){dm=s.dm;$('dm-login').hidden=!dm;$('dm-login').textContent='Dungeon Master tools';if(open)$('board-tools').hidden=!dm}
 if(s.campaign){$('campaign-badge').hidden=false;$('campaign-label').textContent=s.campaign.name||'Your campaign';const host=s.dm&&s.campaign.role==='host'&&/^[A-Z2-9]{8}$/.test(s.campaign.code||'');const text=host?'Join code: '+s.campaign.code:'';if($('campaign-code').textContent!==text||!host)hideCampaignInvite();$('campaign-code').textContent=text;$('campaign-invite').hidden=$('board-copy-code').hidden=!host;}`],
 ["dm=false;hide();$('dm-login').textContent='Dungeon Master';$('board-open').hidden=true","dm=false;hide();$('dm-login').hidden=true;hideCampaignInvite();$('campaign-invite').hidden=$('board-copy-code').hidden=true;$('campaign-code').textContent='';$('campaign-badge').hidden=true;$('dm-login').textContent='Dungeon Master';$('board-open').hidden=true"],
 ["if(dm)show();else{$('dm-auth').hidden=false;$('dm-password').focus()}","if(dm)show();else tell('Only the campaign host can open DM tools.',true)"]
 ]);
 await edit('client/src/main.js',[
 ["socket.on('connect_error',","socket.on('realm-resume',data=>{if(!selfId&&data?.id){joining=false;enter(data)}});\nsocket.on('connect_error',"]
 ]);
}
