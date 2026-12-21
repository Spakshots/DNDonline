// Real Request/Response handler tests against SQLite (D1-compatible SQL semantics) and an
// in-memory R2 stand-in. No secrets, network, or deployment credentials used.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {canStand,zoneInfo,interactions,TILE,COLS,ROWS,worldLocations} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {canWalkZone,clearWorldPath} from '../shared/campaign-world.js';
import {roomWalk,roomPath} from '../shared/campaign-world-session.js';
import {suggestCharacterTraining} from '../shared/rules.js';
import worker from '../dist/server/index.js';
const db=new DatabaseSync(':memory:');
db.exec(await readFile(new URL('../drizzle/0000_hosted_dnd.sql',import.meta.url),'utf8'));
db.prepare('INSERT INTO dnd_state(id,version,payload) VALUES(1,7,?)').run(JSON.stringify({legacy:'untouched'}));
db.exec(await readFile(new URL('../drizzle/0001_accounts_campaigns.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0002_dm_development_requests.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0003_dm_request_text.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0004_saved_realms.sql',import.meta.url),'utf8'));db.exec(await readFile(new URL('../drizzle/0005_multi_host_realms.sql',import.meta.url),'utf8'));
class LocalStatement {
 constructor(sql,params=[]){this.sql=sql;this.params=params}
 bind(...params){return new LocalStatement(this.sql,params)}
 async first(){return db.prepare(this.sql).get(...this.params)||null}
 async all(){return {results:db.prepare(this.sql).all(...this.params)}}
 async run(){const r=db.prepare(this.sql).run(...this.params);return {meta:{changes:Number(r.changes)}}}
}
const maps=new Map(),env={DND_INVITE_PASSWORD:'local-fixture-invite',DM_PASSWORD:'local-fixture-dm',PORTAL_ORIGINS:'https://sankrillion.com',DND_AUTH_PEPPER:'fixture-high-entropy-auth-pepper-not-production',DND_REVIEW_TOKEN:'local-fixture-review-not-production',DB:{prepare:s=>new LocalStatement(s),async batch(stmts){db.exec('BEGIN');try{const results=stmts.map(t=>{const r=db.prepare(t.sql).run(...t.params);return {meta:{changes:Number(r.changes)}}});db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}},BUCKET:{async put(k,data,options){maps.set(k,{body:data.slice(),httpMetadata:options.httpMetadata})},async get(k){return maps.get(k)||null}}};
const origin='https://realm.example',nativeNow=Date.now;let now=nativeNow();
Date.now=()=>now;
function req(path,{method='GET',cookie,origin:from=origin,body,ip='203.0.113.1'}={}){return worker.fetch(new Request(origin+path,{method,headers:{origin:from,'cf-connecting-ip':ip,...(cookie?{cookie}:{}),...(body?{'content-type':path.startsWith('/api/')?'application/json':'application/x-www-form-urlencoded'}:{})},...(body?{body}:{} )}),env)}
async function login(ip,from=origin,pass=env.DND_INVITE_PASSWORD){return req('/enter',{method:'POST',origin:from,ip,body:new URLSearchParams({password:pass}).toString()})}
async function form(path,cookie,data,ip='203.0.113.1',from=origin){return req(path,{method:'POST',cookie,ip,origin:from,body:new URLSearchParams(data).toString()})}
async function register(username,ip,gate){return ck(await form('/account/register',gate,{username,password:'Fixture-Pass-1234',remember:'1'},ip))}
let serial=0;
async function event(cookie,event,data,rid='request-'+(++serial).toString().padStart(9,'0'),since=0){
 now+=180;const r=await req('/api/event',{method:'POST',cookie,body:JSON.stringify({event,data,rid,since})});
 assert.equal(r.status,200,JSON.stringify(await r.clone().json()));const result=await r.json();assert(result.ack);return result
}
async function poll(cookie,since=0){const r=await req('/api/poll?since='+since,{cookie});assert.equal(r.status,200);return r.json()}
function ck(r){assert.equal(r.status,303);const header=r.headers.get('set-cookie');assert.match(header,/HttpOnly; Secure; SameSite=Lax/);return header.split(';')[0]}
try{
 const home=await req('/');assert.equal(home.status,303);assert.equal(home.headers.get('location'),'/account');const account=await req('/account');const loginHTML=await account.text();assert.match(loginHTML,/Welcome back/);assert(!loginHTML.includes('Realm password'));assert.match(loginHTML,/favicon.svg/);assert.equal((await req('/favicon.svg')).headers.get('content-type').split(';')[0],'image/svg+xml');
 assert.equal((await req('/src/main.js')).status,401);
 assert.equal((await req('/api/poll')).status,401);
 env.DND_CANONICAL_HOST='dnd.sankrillion.com';assert.equal((await req('/account?mode=register')).headers.get('location'),'https://dnd.sankrillion.com/account?mode=register');assert.equal((await req('/api/poll')).status,401);delete env.DND_CANONICAL_HOST;
 assert.equal((await login('203.0.113.1','https://sankrillion.com')).headers.get('location'),'/account');
 const publicCard=await req('/social-card.jpg');assert.equal(publicCard.status,200);assert.equal(publicCard.headers.get('content-type'),'image/jpeg');const bytes=new Uint8Array(await publicCard.arrayBuffer());assert.equal(bytes[0],255);assert.equal(bytes[1],216);const publicHTML=await (await req('/account')).text();assert(publicHTML.includes('property="og:image"'));assert(publicHTML.includes('https://dnd.sankrillion.com/social-card.jpg?v=1'));assert.equal((await req('/shared/rules.js')).status,401);
const gateA=null,gateB=null;
 assert.equal((await req('/api/poll',{cookie:gateA})).status,401);
 assert.equal((await form('/account/register',gateA,{username:'AsterAcct',password:'short'},'203.0.113.1')).status,400);
 assert.equal((await form('/account/register',gateA,{username:'AsterAcct',password:'Fixture-Pass-1234'},'203.0.113.1','https://evil.example')).status,403);
 const a=await register('AsterAcct','203.0.113.1',gateA),b=await register('BelaAcct','203.0.113.2',gateB);
 assert.equal((await req('/api/poll',{cookie:a})).status,403);
 assert.equal((await form('/account/register',gateB,{username:'asteracct',password:'Fixture-Pass-1234'},'203.0.113.2')).status,409);
 const hashes=db.prepare('SELECT username,password_salt,password_hash,password_rounds FROM dnd_accounts ORDER BY username').all();assert.equal(hashes.length,2);assert.notEqual(hashes[0].password_salt,hashes[1].password_salt);assert.notEqual(hashes[0].password_hash,hashes[1].password_hash);assert(hashes.every(h=>h.password_hash.length===64&&h.password_hash!=='Fixture-Pass-1234'&&h.password_rounds===100000));
 const setup=await req('/campaign/setup',{cookie:a});assert.equal(setup.status,200);assert.match(await setup.text(),/Starting level/);assert.equal((await form('/campaign/host',a,{name:'Invalid',startLevel:'9',maxLevel:'5'},'203.0.113.1')).status,400);
 const hosted=await form('/campaign/host',a,{name:'Seaside Quest'},'203.0.113.1');assert.equal(hosted.status,303);assert.equal(hosted.headers.get('location'),'/campaign');
 const hpage=await req('/campaign',{cookie:a});assert.match(hpage.headers.get('Content-Security-Policy'),/connect-src 'self'/);const hostHTML=await hpage.text();assert.match(hostHTML,/Dungeon Master/);assert.match(hostHTML,/Invite/);assert.match(hostHTML,/invite-details" hidden/);assert.equal((await req('/invite-copy.js',{cookie:a})).status,200);const cid0=db.prepare('SELECT id FROM dnd_campaigns').get().id;const code=(await (await req('/campaign/invite?realm='+cid0,{cookie:a})).json()).code;assert(!hostHTML.includes(code));assert.equal((await req('/campaign/invite?realm='+cid0,{cookie:b})).status,404);
 assert.equal((await form('/campaign/join',b,{code:'AAAAAAAA'},'203.0.113.2')).status,404);
 assert.equal((await form('/campaign/join',b,{code},'203.0.113.2')).status,303);
 const playerHTML=await (await req('/campaign',{cookie:b})).text();assert(!playerHTML.includes(code));assert(!playerHTML.includes('id="copy-join-code"'));assert.equal((await req('/invite-copy.js',{cookie:b})).status,404);assert.match(playerHTML,/adventurer/);
 assert.equal((await req('/',{cookie:a})).headers.get('location'),'/campaign');

 // DM submits a voluntary development request with private PDF; no login secret
 // or other campaign content is collected. Only host/download and reviewer access.
 assert.equal((await req('/dm-requests',{cookie:b})).status,403);
 const feedbackPage=await req('/dm-requests',{cookie:a});assert.equal(feedbackPage.status,200);assert.match(await feedbackPage.text(),/project owner and development assistant/);
 const fixturePdf='%PDF-1.4\n1 0 obj << /Length 56 >>\nstream\nBT /F1 12 Tf (Add a lighthouse to the coast.) Tj ET\nendstream\nendobj\n%%EOF\n';
 const submitFeedback=(cookie,consent='yes',file=fixturePdf,source=origin)=>{const form=new FormData();form.set('title','Fixture feature');form.set('message','Fixture feedback only');form.set('consent',consent);form.set('pdf',new Blob([file],{type:'application/pdf'}),'fixture.pdf');return worker.fetch(new Request(origin+'/dm-requests',{method:'POST',headers:{origin:source,cookie,'cf-connecting-ip':'203.0.113.6'},body:form}),env)};
 assert.equal((await submitFeedback(b)).status,403);
 assert.equal((await submitFeedback(a,'yes',fixturePdf,'https://evil.example')).status,403);
 assert.equal((await submitFeedback(a,'no')).status,400);
 assert.equal((await submitFeedback(a,'yes','not a pdf')).status,400);
 const submitted=await submitFeedback(a);assert.equal(submitted.status,303);assert.equal(submitted.headers.get('location'),'/dm-requests?sent=1');
 const requests=db.prepare('SELECT id,pdf_name,title,status FROM dnd_development_requests').all();assert.equal(requests.length,1);const requestId=requests[0].id;assert.equal(requests[0].status,'new');assert(db.prepare('SELECT text FROM dnd_development_request_text WHERE request_id=?').get(requestId).text.includes('Add a lighthouse'));assert.equal(Buffer.from(db.prepare('SELECT base64 FROM dnd_development_request_pdf_parts WHERE request_id=? ORDER BY part').all(requestId).map(r=>r.base64).join(''),'base64').toString(),fixturePdf);
 assert.equal((await req('/api/dm-requests/'+requestId+'/pdf',{cookie:b})).status,403);
 const ownPdf=await req('/api/dm-requests/'+requestId+'/pdf',{cookie:a});assert.equal(ownPdf.status,200);assert.equal(await ownPdf.text(),fixturePdf);assert.match(ownPdf.headers.get('content-disposition'),/attachment/);
 const review=(path,method='GET',token=env.DND_REVIEW_TOKEN)=>worker.fetch(new Request(origin+path,{method,headers:{Authorization:'Bearer '+token,'cf-connecting-ip':'203.0.113.9'}}),env);
 assert.equal((await review('/api/owner-requests','GET','incorrect')).status,401);
 const meta=await (await review('/api/owner-requests')).json();assert.equal(meta.requests.length,1);assert.equal(meta.requests[0].title,'Fixture feature');assert(!meta.requests[0].campaign_id);assert(!meta.requests[0].submitted_by);
 assert.equal(await (await review('/api/owner-requests/'+requestId+'/pdf')).text(),fixturePdf);
 assert((await (await review('/api/owner-requests/'+requestId+'/review','POST')).json()).ok);assert.equal(db.prepare('SELECT status FROM dnd_development_requests WHERE id=?').get(requestId).status,'reviewed');
 const asset=await req('/play',{cookie:a});assert.equal(asset.status,200);assert.match(await asset.text(),/socket.io\/socket.io.js/);assert.match(asset.headers.get('Content-Security-Policy'),/script-src 'self'/);
 const js=await req('/socket.io/socket.io.js',{cookie:a});assert.equal(js.status,200);const script=await js.text();assert.match(script,/RealmConnection/);assert(!script.includes(env.DND_INVITE_PASSWORD));assert(!script.includes(env.DM_PASSWORD));
 const A=await event(a,'join',{name:'Aster',race:6});assert((await event(b,'join',{name:'Bela',race:0,className:'Wizard',training:{background:'Sage',skills:['Arcana','Arcana'],expertise:[]}})).ack.error);
 const B=await event(b,'join',{name:'Bela',race:0,className:'Wizard',training:suggestCharacterTraining('Wizard','Sage',1)});assert(B.snapshot.profile.skillProficiencies.includes('Arcana'));assert.equal(B.snapshot.profile.skillProficiencies.length,4);assert((await event(b,'choose-training',{training:suggestCharacterTraining('Wizard','Criminal',1)})).ack.error);
 const aid=A.ack.id,bid=B.ack.id;assert.notEqual(aid,bid);
 assert.equal(B.ack.players.find(p=>p.id===aid).inventory,undefined);assert.equal(B.ack.players.find(p=>p.id===aid).visited,undefined);assert(B.snapshot.profile.visited.includes('emberhaven'));assert.equal(B.ack.players.find(p=>p.id===bid).inventory.ration,3);
 assert.equal((await poll(a)).players[0].id,bid);
 const duplicateJoin=await event(a,'join',{name:'Changed'});assert.equal(duplicateJoin.ack.players.find(p=>p.id===aid).name,'Aster');
 assert((await event(b,'board-update',{action:'active',value:true})).ack.error);
 assert.equal((await poll(a)).board.dm,true);assert.equal((await poll(a)).board.campaign.code,code);assert.equal((await poll(b)).board.dm,false);assert.equal((await poll(b)).board.campaign.code,undefined);
 assert((await event(b,'dm-auth',{password:env.DM_PASSWORD})).ack.error);
 assert.equal((await event(a,'dm-auth',{})).ack.ok,true);
 const mapImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nt0AAAAASUVORK5CYII=';
 assert((await event(a,'board-update',{action:'map',image:'data:image/png;base64,notAnImage'})).ack.error);
 const build=await event(a,'board-update',{action:'build-map',image:mapImage,buildings:[{x:.25,y:.25,x2:.35,y2:.35,label:'Market'}],blocks:[{x:.6,y:.03,x2:.7,y2:.95}],names:['Mara','Rowan'],notes:'Private plan'});
 assert.equal(build.ack.ok,true);assert.equal(build.snapshot.board.objects.length,4);assert.equal(build.snapshot.board.notes,'Private plan');assert(build.snapshot.board.objects.some(o=>o.type==='wall'&&o.auto));const url=build.snapshot.map;assert.match(url,/^\/api\/map\//);
 const closed=await poll(b);assert.equal(closed.board.objects.length,0);assert.equal(closed.board.notes,undefined);assert.equal(closed.map,null);
 assert.equal((await req(url,{cookie:b})).status,404);
 assert.equal((await req(url,{cookie:a})).headers.get('content-type'),'image/png');
 const gateC=null,c=await register('CyrusAcct','203.0.113.3',gateC);
 assert.equal((await form('/campaign/host',c,{name:'Other campaign',startLevel:'5',maxLevel:'6',subclasses:'off',multiclass:'off',hunger:'off',startingGold:'90',startingRations:'7',progression:'milestone'},'203.0.113.3')).status,303);
 assert.equal((await req('/api/dm-requests/'+requestId+'/pdf',{cookie:c})).status,404);assert(!(await (await req('/dm-requests',{cookie:c})).text()).includes('Fixture feature'));
 const C=await event(c,'join',{name:'Cyrus',race:2});assert.notEqual(C.ack.id,aid);
 const cp=C.ack.players.find(p=>p.id===C.ack.id);assert.equal(cp.level,5);assert.equal(cp.gold,90);assert.equal(cp.inventory.ration,7);assert.equal(cp.rules.hunger,false);assert.equal(cp.rules.progression,'milestone');const trainedExisting=(await event(c,'choose-training',{training:suggestCharacterTraining('Fighter','Soldier',5)})).ack.profile;assert(trainedExisting.skillProficiencies.length===4);assert.deepEqual(trainedExisting.abilities,cp.abilities);assert.equal(trainedExisting.gold,cp.gold);assert.equal(trainedExisting.xp,cp.xp);assert((await event(c,'choose-training',{training:suggestCharacterTraining('Fighter','Sage',5)})).ack.error);
 assert((await event(c,'subclass',{className:'Fighter'})).ack.error);
 assert((await event(c,'level-up',{className:'Fighter'})).ack.error);
 assert((await event(a,'dm-character',{id:C.ack.id,action:'health',delta:-5})).ack.error);
 assert((await event(b,'dm-character',{id:bid,action:'health',delta:-5})).ack.error);
 assert((await poll(a)).board.partyRoster.some(p=>p.id===bid));assert.equal((await poll(b)).board.partyRoster,undefined);
 assert((await event(c,'dm-character',{id:C.ack.id,action:'level'})).ack.message);
 assert.equal((await poll(c)).profile.level,6);
 assert((await event(c,'dm-character',{id:C.ack.id,action:'level'})).ack.error);
 assert((await event(c,'dm-character',{id:C.ack.id,action:'health',delta:-999})).ack.message);assert.equal((await poll(c)).profile.hp,0);
 assert((await event(c,'dm-character',{id:C.ack.id,action:'health',delta:999})).ack.message);assert.equal((await poll(c)).profile.hp,(await poll(c)).profile.maxHp);
 assert((await event(c,'dm-character',{id:C.ack.id,action:'health',delta:1000})).ack.error);
 
 assert.equal((await poll(c)).players.length,0);assert.equal((await poll(c)).board.objects.length,0);
 assert.equal((await req(url,{cookie:c})).status,404);
 // Identical uploaded bytes in another campaign get a different campaign-scoped map URL.
 const otherMap=await event(c,'board-update',{action:'map',image:mapImage});assert.notEqual(otherMap.snapshot.map,url);
 assert.equal((await req(otherMap.snapshot.map,{cookie:a})).status,404);
 // Multi-realm membership preserves legacy realm and isolates selected campaign state.
 const ca=db.prepare('SELECT id FROM dnd_campaigns WHERE host_account_id=?').get(aid).id,cc=db.prepare('SELECT id FROM dnd_campaigns WHERE host_account_id=?').get(C.ack.id).id;
 assert.equal((await form('/campaign/select',b,{realm:cc},'203.0.113.2')).status,404);
 assert.equal((await form('/campaign/join',c,{code},'203.0.113.3')).headers.get('location'),'/play');
 assert.match(await (await req('/campaign',{cookie:c})).text(),/Other campaign/);
 assert.equal(db.prepare('SELECT count(*) AS n FROM dnd_realm_memberships WHERE account_id=?').get(C.ack.id).n,2);
 assert.equal(db.prepare('SELECT count(*) AS n FROM dnd_memberships WHERE account_id=?').get(C.ack.id).n,1);
 assert.equal((await req('/api/poll',{cookie:c})).status,409);
 const realmReq=(path,realm,opts={})=>worker.fetch(new Request(origin+path,{...opts,headers:{cookie:c,'X-DND-Realm':realm,origin,'content-type':'application/json'}}),env);
 assert.equal((await realmReq('/api/poll',cc)).status,409);
 const second=await (await realmReq('/api/poll',ca)).json();assert.equal(second.profile,null);assert.equal(second.board.dm,false);assert.equal(second.realmId,ca);
 assert.equal((await form('/campaign/select',c,{realm:cc},'203.0.113.3')).headers.get('location'),'/play');
 assert.equal((await poll(c)).profile.level,6);assert((await poll(c)).profile.visited.includes('emberhaven'));
 assert.equal((await form('/campaign/host',c,{name:'Second hosted realm'},'203.0.113.3')).status,303);const ownRealms=db.prepare('SELECT id,join_code FROM dnd_campaigns WHERE host_account_id=?').all(C.ack.id);assert.equal(ownRealms.length,2);assert.notEqual(ownRealms[0].join_code,ownRealms[1].join_code);assert.equal((await form('/campaign/select',c,{realm:cc},'203.0.113.3')).headers.get('location'),'/play');assert.equal((await poll(c)).profile.level,6);
 const whisper=await event(a,'whisper-send',{playerId:bid,message:'Secret test note'});assert(whisper.ack.entry);
 assert((await poll(b)).events.some(e=>e.event==='whisper-message'&&e.data.message==='Secret test note'));assert(!(await poll(c)).events.some(e=>e.event==='whisper-message'));
 assert((await event(b,'whisper-history',{playerId:aid})).ack.error);assert((await event(b,'whisper-history',{})).ack.history[0].message==='Secret test note');
 assert((await event(b,'whisper-send',{message:'Private reply'})).ack.entry);assert((await event(a,'whisper-history',{playerId:bid})).ack.history[1].message==='Private reply');
 assert((await event(a,'whisper-history',{playerId:C.ack.id})).ack.error);assert(!(await poll(c)).events.some(e=>e.event==='whisper-message'));
 const privateId='private_test';
 await event(a,'board-update',{action:'upsert',object:{id:privateId,type:'text',x:.5,y:.4,label:'Secret',hidden:true,color:'gold'}});
 const concurrent=await Promise.all([
  event(a,'board-update',{action:'upsert',object:{id:'marker_a',type:'marker',x:.7,y:.4,label:'One'}}),
  event(a,'board-update',{action:'upsert',object:{id:'marker_b',type:'marker',x:.7,y:.6,label:'Two'}})
 ]);assert(concurrent.every(x=>x.ack.ok));
 await event(a,'board-update',{action:'active',value:true});
 for(const [id,hidden] of [['turn_a',false],['turn_secret',true],['turn_b',false]])assert((await event(a,'board-update',{action:'upsert',object:{id,type:'token',x:.5,y:.5,label:id,hidden}})).ack.ok);
 assert((await event(a,'board-update',{action:'turns',turns:[{id:'turn_a',initiative:20},{id:'turn_secret',initiative:15},{id:'turn_b',initiative:10},{id:'turn_b',initiative:2}]})).ack.ok);
 assert.equal((await poll(b)).board.turns.length,2);
 assert((await event(b,'board-update',{action:'turn-step',step:'next'})).ack.error);
 for(const [active,round] of [['turn_a',1],[null,1],['turn_b',1],['turn_a',2]]){assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);const board=(await poll(b)).board;assert.equal(board.activeTurn,active);assert.equal(board.round,round);assert(!JSON.stringify(board).includes('turn_secret'))}
 assert((await event(a,'board-update',{action:'turn-step',step:'previous'})).ack.ok);assert.equal((await poll(b)).board.round,1);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);assert.equal((await poll(b)).board.round,0);
 assert((await poll(a)).board.roster.some(p=>p.id===bid));assert.equal((await poll(b)).board.roster,undefined);
 assert((await event(a,'board-update',{action:'assign-token',id:'turn_a',ownerId:bid})).ack.ok);
 assert((await event(a,'board-update',{action:'assign-token',id:'turn_b',ownerId:bid})).ack.error);
 assert((await event(a,'board-update',{action:'assign-token',id:'turn_b',ownerId:C.ack.id})).ack.error);
 assert((await event(a,'board-update',{action:'token-stats',id:'turn_a',hp:8,maxHp:12,ac:15,condition:'None'})).ack.ok);
 assert((await event(b,'board-update',{action:'token-stats',id:'turn_a',hp:999,maxHp:999,ac:40,condition:'None'})).ack.error);
 assert((await event(b,'board-token-move',{id:'turn_b',x:.6,y:.6})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(a,'board-update',{action:'token-stats',id:'turn_b',hp:100,maxHp:100,ac:10,condition:'None'})).ack.ok);
 assert((await event(b,'board-attack',{attackerId:'turn_b',targetId:'turn_a'})).ack.error);
 assert((await event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_secret'})).ack.error);
 const attempts=await Promise.all([event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'}),event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'})]);assert.equal(attempts.filter(x=>x.ack.ok).length,1);
 const combat=(await poll(a)).events.filter(e=>e.event==='board-attack-result');assert.equal(combat.length,1);assert.equal((await poll(a)).board.objects.find(o=>o.id==='turn_b').hp,100-combat[0].data.damage);
 assert((await event(b,'board-token-move',{id:'turn_a',x:.625,y:.5})).ack.ok);
 assert((await event(b,'board-token-move',{id:'turn_a',x:.8,y:.5})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(b,'board-token-move',{id:'turn_a',x:.65,y:.5})).ack.error);
 const owned=(await poll(b)).board.objects.find(o=>o.id==='turn_a');assert.equal(owned.hp,8);assert.equal(owned.ownerId,bid);assert.equal(owned.x,.625);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(b,'board-action',{id:'turn_b',action:'dash'})).ack.error);
 const actions=await Promise.all([event(b,'board-action',{id:'turn_a',action:'dash'}),event(b,'board-action',{id:'turn_a',action:'dodge'})]);assert.equal(actions.filter(x=>x.ack.ok).length,1);
 const used=(await poll(b)).board.objects.find(o=>o.id==='turn_a');assert.equal(used.attackRound,1);assert(['dash','dodge'].includes(used.lastAction));
 assert((await event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);


 const opened=await poll(b);assert(opened.board.objects.some(o=>o.id==='marker_a'));assert(opened.board.objects.some(o=>o.id==='marker_b'));assert(!opened.board.objects.some(o=>o.id===privateId));assert.equal(opened.board.notes,undefined);assert.equal(opened.map,url);assert.equal((await req(url,{cookie:b})).status,200);
 const rollid='same-roll-request-0001';const roll=await event(a,'board-roll',{sides:20,count:3,modifier:1,private:true},rollid);
 const reroll=await event(a,'board-roll',{sides:20,count:3,modifier:1,private:true},rollid);assert.equal(roll.ack.ok,true);assert.equal(reroll.snapshot.events.filter(e=>e.event==='board-roll').length,1);
 assert.equal((await poll(b)).events.filter(e=>e.event==='board-roll').length,0);
 await event(a,'board-roll',{sides:20,count:1,modifier:2,private:false});assert.equal((await poll(b)).events.filter(e=>e.event==='board-roll').length,1);
 const enter=await event(b,'board-enter',{});assert.equal(enter.ack.ok,true);
 let current=enter.snapshot.explorers.find(e=>e.id===bid);const market=enter.snapshot.board.objects.find(o=>o.label==='Market');
 async function bwalk(x,y,facing){const r=await event(b,'board-walk',{x,y,facing});assert(r.ack.ok,JSON.stringify(r.ack));current=r.snapshot.explorers.find(e=>e.id===bid)}
 async function goBoard(x,y){while(Math.abs(current.x-x)>.002){let delta=Math.max(-.04,Math.min(.04,x-current.x));await bwalk(current.x+delta,current.y,delta>0?'right':'left')}while(Math.abs(current.y-y)>.002){let delta=Math.max(-.04,Math.min(.04,y-current.y));await bwalk(current.x,current.y+delta,delta>0?'down':'up')}}
 assert((await event(b,'board-door',{id:market.id})).ack.error);
 await goBoard(.3,.39);
 const inside=await event(b,'board-door',{id:market.id});assert.equal(inside.ack.ok,true);current=inside.snapshot.explorers.find(e=>e.id===bid);assert.equal(current.inside,market.id);
 await goBoard(.5,.29);
 const npc=await event(b,'board-npc',{});assert(npc.ack.options.some(o=>o.id==='buy-ration'));
 const buyid='repeat-purchase-00001';const buy=await event(b,'board-service',{id:'buy-ration'},buyid);assert.equal(buy.ack.profile.inventory.ration,4);
 const repeat=await event(b,'board-service',{id:'buy-ration'},buyid);assert.equal(repeat.ack.profile.inventory.ration,4);
 assert.equal(repeat.snapshot.profile.gold,13);
 assert((await event(b,'equip-gear',{key:'Plate Armor:mythic'})).ack.error);
 const dagger=await event(b,'board-service',{id:'gear:Dagger'});assert.equal(dagger.ack.profile.inventory.Dagger,1);
 const equipped=await event(b,'equip-gear',{key:'Dagger'});assert.equal(equipped.ack.profile.equipment.weapon,'Dagger');
 assert((await event(b,'board-service',{id:'sell:Dagger'})).ack.error);
 const other=await poll(a);assert.equal(other.players.find(p=>p.id===bid).equipment.weapon,'Dagger');assert(!other.players.find(p=>p.id===bid).inventory);
 assert((await event(b,'equip-gear',{slot:'weapon',remove:true})).ack.profile.equipment.weapon===null);
 assert((await event(b,'board-service',{id:'sell:Dagger'})).ack.profile.gold>dagger.ack.profile.gold);
 assert((await event(b,'equip-gear',{key:'Dagger'})).ack.error);
 assert((await event(b,'equip-gear',{key:'Quarterstaff'})).ack.profile.equipment.weapon==='Quarterstaff');

 await event(b,'board-leave');
 // World movement, blocked teleports, actual portal and proximity-checked item claims.
 const valid=await event(a,'move',{x:330,y:248,zone:'emberhaven',facing:'right',moving:true});assert.equal(valid.ack.ok,true);
 const bad=await event(a,'move',{x:600,y:232,zone:'emberhaven',facing:'right',moving:true});assert(bad.ack.error);assert.equal(bad.ack.correction.x,330);
 assert((await event(a,'claim-loot',{id:'unknown'})).ack.error);
 assert((await event(a,'interact',{id:'gate:north'})).ack.error);
 // Travel to north gate in valid small steps; no raw teleport.
 await event(a,'move',{x:320,y:248,zone:'emberhaven',facing:'left',moving:true});
 for(let y=228;y>=68;y-=20){const m=await event(a,'move',{x:320,y,zone:'emberhaven',facing:'up',moving:true});assert(m.ack.ok,JSON.stringify(m.ack))}
 for(const [x,y,facing] of [[304,68,'left'],[304,48,'up'],[304,28,'up'],[320,26,'right']]){const m=await event(a,'move',{x,y,zone:'emberhaven',facing,moving:true});assert(m.ack.ok,JSON.stringify(m.ack))}
 const go=await event(a,'interact',{id:'gate:north'});assert.equal(go.ack.player.zone,'trail:0');assert.equal(go.ack.player.xp,50);
 // Genuine CAS conflict: simultaneous chat by both peers keeps both events.
 const two=await Promise.all([event(a,'chat','Hello from the forest'),event(b,'chat','Hello from town')]);assert(two.every(r=>r.ack.ok));const state=await poll(a);assert(state.events.some(e=>e.event==='chat'&&e.data.id===aid));assert(state.events.some(e=>e.event==='chat'&&e.data.id===bid));assert(!(await poll(c)).events.some(e=>e.event==='chat'&&[aid,bid].includes(e.data.id)));
 // Direct cross-origin mutation blocked even with valid auth.
 const deny=await req('/api/event',{method:'POST',origin:'https://evil.example',cookie:a,body:JSON.stringify({event:'board-update',rid:'crosssite-0001',data:{action:'clear'}})});assert.equal(deny.status,403);
 // Presence and private state remain durable across stateless Worker requests.
 assert.equal((await poll(a)).profile.zone,'trail:0');
 assert.equal((await poll(b)).profile.inventory.ration,4);
 // Encounter preparation is private, queue is opt-in, begin is host-only and atomic.
 const checklist={name:'Ruined temple',difficulty:7,enemies:[{name:'Private Sentinel',preset:'guardian',hp:28,ac:14,attack:5,damage:3,die:8,range:5,speed:25}]};
 assert((await event(b,'encounter',{action:'save',data:checklist})).ack.error);
 const prepared=await event(a,'encounter',{action:'save',data:checklist});assert(prepared.ack.ok);
 assert.equal(prepared.snapshot.board.encounter.draft.enemies[0].name,'Private Sentinel');
 assert(!(await poll(b)).board.encounter.draft);assert(!JSON.stringify(await poll(b)).includes('Private Sentinel'));
 assert((await event(a,'encounter',{action:'queue',data:{draftId:'wrong'}})).ack.error);
 const queued=await event(a,'encounter',{action:'queue',data:{draftId:prepared.snapshot.board.encounter.draft.id}});assert(queued.ack.ok);
 const enc=queued.snapshot.board.encounter.id;assert.equal((await poll(b)).board.encounter.phase,'joining');assert.equal((await poll(c)).board.encounter.phase,'idle');
 assert((await event(b,'encounter',{action:'begin',data:{id:enc}})).ack.error);
 assert((await event(a,'encounter',{action:'begin',data:{id:enc}})).ack.error);
 assert((await event(a,'board-update',{action:'clear'})).ack.error);
 const joinTwo=await Promise.all([event(b,'encounter',{action:'join',data:{id:enc}}),event(b,'encounter',{action:'join',data:{id:enc}})]);assert(joinTwo.every(x=>x.ack.ok));assert.equal((await poll(a)).board.encounter.count,1);
 const begin=await event(a,'encounter',{action:'begin',data:{id:enc}});assert(begin.ack.ok,JSON.stringify(begin.ack));
 assert.equal(begin.snapshot.board.round,1);assert.equal(begin.snapshot.board.encounter.phase,'active');assert(begin.snapshot.board.objects.some(o=>o.id==='marker_a'));const enemy=begin.snapshot.board.objects.find(o=>o.label==='Private Sentinel');assert.equal(enemy.hp,28);assert.equal(enemy.attackBonus,5);
 assert((await poll(b)).board.encounter.joined);assert((await event(a,'encounter',{action:'begin',data:{id:enc}})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.error);
 assert((await event(b,'encounter',{action:'end',data:{id:enc}})).ack.error);
 assert((await event(a,'encounter',{action:'end',data:{id:enc}})).ack.ok);
 assert.equal((await poll(b)).board.encounter.phase,'idle');assert.equal((await poll(a)).board.round,0);assert((await poll(a)).board.objects.some(o=>o.id==='marker_a'));
 // Closing maps hides assets even if URL is known. Gate session expires naturally.
 await event(a,'board-update',{action:'active',value:false});assert.equal((await req(url,{cookie:b})).status,404);assert.equal((await poll(b)).board.objects.length,0);
 // Logout and relogin after 2 days (past gate TTL) keeps account character, campaign, role and inventory.
 const signout=await form('/logout',b,{},'203.0.113.2');assert.equal(signout.status,303);assert.match(signout.headers.get('set-cookie'),/Max-Age=0/);
 assert.equal((await req('/api/poll',{cookie:b})).status,401);
 now+=2*24*60*60*1000;const newGate=null;
 const wrong=await form('/account/login',newGate,{username:'belaacct',password:'wrong-password'},'203.0.113.2');assert.equal(wrong.status,401);
 const newLogin=await form('/account/login',newGate,{username:'belaacct',password:'Fixture-Pass-1234',remember:'1'},'203.0.113.2');assert.equal(newLogin.headers.get('location'),'/campaign');assert.match(newLogin.headers.get('set-cookie'),/Max-Age=2592000/);const b2=ck(newLogin);assert.equal((await form('/campaign/select',b2,{realm:ca},'203.0.113.2')).status,303);
 const rejoined=await event(b2,'join',{name:'Changed'},'persistent-rejoin-0001');assert.equal(rejoined.ack.id,bid);assert.equal(rejoined.ack.players.find(p=>p.id===bid).name,'Bela');assert.equal(rejoined.ack.players.find(p=>p.id===bid).inventory.ration,4);
 assert.equal((await poll(b2)).board.campaign.role,'player');assert.equal((await poll(a)).profile.zone,'trail:0');assert.equal((await poll(a)).board.campaign.role,'host');
 assert.equal(db.prepare('SELECT version FROM dnd_state WHERE id=1').get().version,7);assert.equal(db.prepare('SELECT payload FROM dnd_state WHERE id=1').get().payload,JSON.stringify({legacy:'untouched'}));
 // Host goes offline and returns later; the exact same invitation keeps working.
 const hostOut=await form('/logout',a,{},'203.0.113.1');assert.equal(hostOut.status,303);
 const gateD=null,d=await register('LateJoiner','203.0.113.4',gateD);
 assert.equal((await form('/campaign/join',d,{code},'203.0.113.4')).headers.get('location'),'/play');
 const status=await event(d,'ability-status',{});assert.equal(status.ack.roll,null);
 const rolledSet=await event(d,'ability-roll',{});assert.equal(rolledSet.ack.roll.groups.length,6);
 const againSet=await event(d,'ability-roll',{});assert.deepEqual(againSet.ack.roll,rolledSet.ack.roll);
 const savedSet=await event(d,'ability-status',{});assert.deepEqual(savedSet.ack.roll,rolledSet.ack.roll);
 assert(!JSON.stringify(await poll(b2)).includes('creationRolls'));
 assert((await event(d,'join',{name:'Late Scout',race:7,className:'Ranger',abilities:{STR:18,DEX:18,CON:18,INT:18,WIS:18,CHA:18}})).ack.error||rolledSet.ack.roll.scores.every(n=>n===18));
 const assigned=Object.fromEntries(['STR','DEX','CON','INT','WIS','CHA'].map((key,i)=>[key,rolledSet.ack.roll.scores[i]]));
 const late=await event(d,'join',{name:'Late Scout',race:7,className:'Ranger',abilities:assigned});
 assert.deepEqual(late.snapshot.profile.abilities,assigned);assert((await event(d,'ability-roll',{})).ack.error);
assert(late.ack.id);assert.equal(late.snapshot.board.campaign.role,'player');assert.equal(late.snapshot.board.campaign.code,undefined);
 const hostGate=null,hostAgain=ck(await form('/account/login',hostGate,{username:'asteracct',password:'Fixture-Pass-1234',remember:'1'},'203.0.113.1'));assert.equal((await form('/campaign/select',hostAgain,{realm:ca},'203.0.113.1')).status,303);

 // A same-realm bystander must see neither the whisper payload nor another player's thread.
 const privateNow=await event(hostAgain,'whisper-send',{playerId:bid,message:'Only Bela may see this.'});assert(privateNow.ack.entry);
 assert((await poll(b2)).events.some(e=>e.event==='whisper-message'&&e.data.message==='Only Bela may see this.'));
 assert(!JSON.stringify(await poll(d)).includes('Only Bela may see this.'));
 assert((await event(d,'whisper-history',{playerId:bid})).ack.error);
 assert.deepEqual((await event(d,'whisper-history',{})).ack.history,[]);
 // Character sheet access is scoped to the campaign host. Stat changes are validated,
 // persistent, and only affect the requested character.
 assert((await event(b2,'dm-character-sheet',{id:aid})).ack.error);
 assert((await event(c,'dm-character-sheet',{id:bid})).ack.error);
 const inspected=(await event(hostAgain,'dm-character-sheet',{id:late.ack.id})).ack.character;
 assert.deepEqual(inspected.abilities,assigned);assert.equal(inspected.name,'Late Scout');
 const beforeHP=inspected.maxHp,scores={...inspected.abilities,CON:20,WIS:20};
 assert((await event(d,'dm-character',{id:late.ack.id,action:'abilities',scores})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:late.ack.id,action:'abilities',scores:{...scores,CON:21}})).ack.error);
 const changed=(await event(hostAgain,'dm-character',{id:late.ack.id,action:'abilities',scores})).ack.character;
 assert.deepEqual(changed.abilities,scores);assert(changed.maxHp>=beforeHP);assert.deepEqual((await poll(d)).profile.abilities,scores);
 assert((await event(d,'roll-check',{kind:'save',ability:'DEX'})).ack.roll);
 now+=1100;const check=(await event(d,'roll-check',{kind:'skill',skill:'Perception'})).ack.roll;assert.equal(check.modifier,5);
 assert((await event(d,'dm-character',{id:late.ack.id,action:'skill-training',skill:'Perception',training:2})).ack.error);
 const trained=(await event(hostAgain,'dm-character',{id:late.ack.id,action:'skill-training',skill:'Perception',training:2})).ack.character;assert(trained.skillExpertise.includes('Perception'));assert((await event(d,'choose-training',{training:suggestCharacterTraining(trained.className)})).ack.error);now+=1100;
 const advantage=(await event(d,'roll-check',{kind:'skill',skill:'Perception',mode:'advantage'})).ack.roll;assert.equal(advantage.rolls.length,2);assert.equal(advantage.face,Math.max(...advantage.rolls));assert.equal(advantage.modifier,5+2*trained.proficiency);
 now+=1100;const disadvantage=(await event(d,'roll-check',{kind:'skill',skill:'Perception',mode:'disadvantage'})).ack.roll;assert.equal(disadvantage.face,Math.min(...disadvantage.rolls));assert.equal(disadvantage.total,disadvantage.face+disadvantage.modifier);
 
 assert((await event(d,'roll-check',{kind:'skill',skill:'fake'})).ack.error);
 const checkEvent=(await poll(hostAgain)).events.filter(e=>e.event==='check-result').at(-1);assert.equal(checkEvent.data.total,disadvantage.face+disadvantage.modifier);assert.equal(checkEvent.data.mode,"disadvantage");assert.equal(checkEvent.data.name,'Late Scout');assert(!(await poll(c)).events.some(e=>e.event==='check-result'));
 assert((await event(d,'dm-roll-check',{id:late.ack.id,ability:'CON'})).ack.error);now+=1100;const dmCheck=(await event(hostAgain,'dm-roll-check',{id:late.ack.id,ability:'CON'})).ack.roll;assert(dmCheck);assert.equal((await poll(d)).events.filter(e=>e.event==='check-result').at(-1).data.name,'DM for Late Scout');now+=1100;


 // Host-created NPCs have public appearance only; dialogue and finite stock require proximity.
 const npcDraft={name:'Mira the Trader',role:'Merchant',race:2,zone:'emberhaven',slot:0,dialogue:'Bring a ration and take a potion.',stock:[{key:'ration',price:2,count:1}],quest:{title:'Provisions for the coast',description:'Deliver one ration.',requiredItem:'ration',requiredCount:1,gold:3,xp:30,rewardItem:'potion'}};
 assert((await event(b2,'dm-npc',{action:'save',npc:npcDraft})).ack.error);
 assert((await event(hostAgain,'dm-npc',{action:'save',npc:{...npcDraft,stock:[{key:'ration',price:-1,count:1}]}})).ack.error);
 const createdNpc=(await event(hostAgain,'dm-npc',{action:'save',npc:npcDraft})).ack.npc;assert(createdNpc.id);
 const publicNpc=(await poll(d)).board.customNpcs.find(n=>n.id===createdNpc.id);assert(publicNpc);assert(!publicNpc.name&&!publicNpc.stock&&!publicNpc.dialogue);assert(!(await poll(c)).board.customNpcs.some(n=>n.id===createdNpc.id));assert(!(await poll(d)).board.npcEditor);
 assert((await event(c,'talk-npc',{id:createdNpc.id})).ack.error);assert((await event(hostAgain,'talk-npc',{id:createdNpc.id})).ack.error);
 const conversation=(await event(d,'talk-npc',{id:createdNpc.id})).ack.customNpc;assert.equal(conversation.name,'Mira the Trader');assert.equal(conversation.stock[0].count,1);
 const initialGold=(await poll(d)).profile.gold,initialRations=(await poll(d)).profile.inventory.ration;
 const bought=(await event(d,'custom-npc-action',{id:createdNpc.id,action:'buy',key:'ration'})).ack;assert.equal(bought.profile.gold,initialGold-2);assert.equal(bought.profile.inventory.ration,initialRations+1);
 assert((await event(d,'custom-npc-action',{id:createdNpc.id,action:'buy',key:'ration'})).ack.error);
 assert((await event(d,'custom-npc-action',{id:createdNpc.id,action:'complete'})).ack.error);
 assert((await event(d,'custom-npc-action',{id:createdNpc.id,action:'accept'})).ack.message);
 const journal=(await event(d,'quest-journal',{})).ack.quests.filter(q=>q.id===createdNpc.id);assert.equal(journal.length,1);assert.equal(journal[0].status,'accepted');assert.equal(journal[0].title,npcDraft.quest.title);assert.equal(journal[0].owned,1);assert(!(await event(b2,'quest-journal',{})).ack.quests.some(q=>q.id===createdNpc.id));assert((await event(b2,'dm-quest-journal',{id:late.ack.id})).ack.error);assert((await event(hostAgain,'dm-quest-journal',{id:late.ack.id})).ack.quests.some(q=>q.id===createdNpc.id));assert((await event(c,'dm-quest-journal',{id:late.ack.id})).ack.error);
 // Later NPC edits cannot swap the already-accepted objective or reward.
 assert((await event(hostAgain,'dm-npc',{action:'save',id:createdNpc.id,npc:{...npcDraft,quest:{...npcDraft.quest,requiredCount:3,gold:99}}})).ack.npc);
 
 const quest=(await event(d,'custom-npc-action',{id:createdNpc.id,action:'complete'})).ack;assert.equal(quest.profile.gold,initialGold+1);assert.equal(quest.profile.inventory.ration,initialRations);assert.equal(quest.profile.customQuests[createdNpc.id],'complete');assert.equal((await event(d,'quest-journal',{})).ack.quests.find(q=>q.id===createdNpc.id).status,'complete');assert.equal((await event(d,'quest-journal',{})).ack.quests.find(q=>q.id===createdNpc.id).gold,3);assert.equal(quest.profile.customQuestRecords,undefined);
 assert((await event(d,'custom-npc-action',{id:createdNpc.id,action:'complete'})).ack.error);
 assert((await event(hostAgain,'dm-npc',{action:'save',id:createdNpc.id,npc:{...npcDraft,dialogue:'Quest done?',stock:[]}})).ack.npc);
 assert((await event(d,'custom-npc-action',{id:createdNpc.id,action:'complete'})).ack.error);
 // Host controls an existing NPC without impersonating a player or moving DM avatar.
 assert((await event(d,'dm-npc-control',{id:createdNpc.id,action:'step',direction:'right'})).ack.error);
 assert((await event(c,'dm-npc-control',{id:createdNpc.id,action:'step',direction:'right'})).ack.error);
 const beforeControl=(await poll(hostAgain)).profile;
 const movedNpcDir=[['right',1,0],['left',-1,0],['down',0,1],['up',0,-1]].find(([_,dx,dy])=>Array.from({length:8},(_,i)=>canStand(createdNpc.x+dx*(i+1),createdNpc.y+dy*(i+1),createdNpc.zone)).every(Boolean));
 assert(movedNpcDir);const steppedNpc=(await event(hostAgain,'dm-npc-control',{id:createdNpc.id,action:'step',direction:movedNpcDir[0]})).ack.npc;assert.equal(steppedNpc.x,createdNpc.x+movedNpcDir[1]*8);assert.equal(steppedNpc.y,createdNpc.y+movedNpcDir[2]*8);
 const replicatedNpc=(await poll(d)).board.customNpcs.find(n=>n.id===createdNpc.id);assert.equal(replicatedNpc.x,steppedNpc.x);assert.equal(replicatedNpc.y,steppedNpc.y);assert.equal(replicatedNpc.name,undefined);
 const phrase='Meet me near the door.';assert((await event(hostAgain,'dm-npc-control',{id:createdNpc.id,action:'speak',message:phrase})).ack.message);
 assert((await poll(d)).events.some(e=>e.event==='npc-speech'&&e.data.message===phrase));assert(!JSON.stringify(await poll(c)).includes(phrase));assert.equal((await poll(hostAgain)).profile.x,beforeControl.x);
 assert((await event(hostAgain,'dm-npc',{action:'remove',id:createdNpc.id})).ack.message);assert(!(await poll(d)).board.customNpcs.some(n=>n.id===createdNpc.id));
 // Check-only lock does not block ordinary dice; host may roll checks on behalf.
 assert((await event(b2,'dm-character',{id:late.ack.id,action:'check-lock',enabled:true})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:late.ack.id,action:'check-lock',enabled:true})).ack.message);
 assert((await event(d,'roll-check',{ability:'DEX'})).ack.error);now+=1300;assert((await event(d,'world-dice',{sides:20})).ack.ok);
 now+=1300;assert((await event(hostAgain,'dm-roll-check',{id:late.ack.id,ability:'WIS'})).ack.roll);now+=1300;
 assert((await event(hostAgain,'dm-character',{id:late.ack.id,action:'check-lock',enabled:false})).ack.message);
 // DM-defined abilities are persisted, only their owner and host see definitions.
 const ability={name:'Thunderstep',description:'A thunderous strike',type:'attack',ability:'WIS',count:2,sides:8,flat:1,range:60,damageType:'Thunder',trained:true,addModifier:true};
 assert((await event(d,'dm-ability',{id:late.ack.id,action:'save',ability})).ack.error);
 assert((await event(c,'dm-ability',{id:late.ack.id,action:'save',ability})).ack.error);
 assert((await event(hostAgain,'dm-ability',{id:late.ack.id,action:'save',ability:{...ability,count:50}})).ack.error);
 const granted=(await event(hostAgain,'dm-ability',{id:late.ack.id,action:'save',ability})).ack.ability;assert(granted.id);
 assert((await poll(d)).profile.customAbilities.some(x=>x.id===granted.id));
 assert(!(await poll(b2)).board.characterActions[late.ack.id]);
 assert((await poll(hostAgain)).board.characterActions[late.ack.id].some(x=>x.id===granted.id));
 assert((await event(b2,'ability-dice',{abilityId:granted.id})).ack.error);
 assert((await event(d,'ability-dice',{abilityId:granted.id})).ack.ok);
 const dice=(await poll(hostAgain)).events.filter(e=>e.event==='ability-dice-result').at(-1).data;assert.equal(dice.dice.length,2);assert(dice.total>=8&&dice.total<=22);
 assert(!(await poll(c)).events.some(x=>x.event==='ability-dice-result'));
 assert((await event(b2,'dm-character',{id:late.ack.id,action:'dice-lock',enabled:true})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:late.ack.id,action:'dice-lock',enabled:true})).ack.message);
 assert((await poll(d)).profile.diceLocked);assert((await event(d,'world-dice',{sides:20})).ack.error);assert((await event(d,'ability-dice',{abilityId:granted.id})).ack.error);assert((await event(d,'roll-check',{ability:'WIS'})).ack.error);
 // Directed checks are an explicit one-use exception to free-roll locks.
 assert((await event(d,'dm-request-check',{id:late.ack.id,kind:'ability',ability:'WIS'})).ack.error);
 assert((await event(hostAgain,'dm-request-check',{id:C.ack.id,kind:'ability',ability:'WIS'})).ack.error);
 const directed=(await event(hostAgain,'dm-request-check',{id:late.ack.id,kind:'skill',skill:'Perception',mode:'advantage',dc:17,showDC:false})).ack.request;
 assert(directed.id);assert.equal(directed.dc,undefined);assert.equal((await poll(d)).pendingCheck.id,directed.id);assert.equal((await poll(c)).pendingCheck,null);assert.equal((await poll(b2)).pendingCheck,null);
 assert((await event(b2,'accept-check-request',{id:directed.id})).ack.error);now+=1100;const fulfilled=(await event(d,'accept-check-request',{id:directed.id})).ack.roll;assert.equal(fulfilled.face,Math.max(...fulfilled.rolls));assert.equal((await poll(d)).pendingCheck,null);assert((await event(d,'accept-check-request',{id:directed.id})).ack.error);
 const privateOutcome=(await poll(hostAgain)).events.filter(e=>e.event==='check-request-outcome').at(-1);assert.equal(privateOutcome.data.dc,17);assert.equal(privateOutcome.data.total,fulfilled.total);
 assert(!(await poll(d)).events.some(e=>e.event==='check-request-outcome'));const publicCheck=(await poll(d)).events.filter(e=>e.event==='check-result').at(-1);assert.equal(publicCheck.data.dc,undefined);
 const revealed=(await event(hostAgain,'dm-request-check',{id:late.ack.id,kind:'save',ability:'CON',dc:15,showDC:true})).ack.request;assert.equal((await poll(d)).pendingCheck.dc,15);assert((await event(hostAgain,'dm-cancel-check',{id:late.ack.id})).ack.message);assert.equal((await poll(d)).pendingCheck,null);assert((await event(d,'accept-check-request',{id:revealed.id})).ack.error);
 
 assert((await event(d,'dm-roll-for',{id:late.ack.id,sides:20})).ack.error);
 assert((await event(c,'dm-roll-for',{id:late.ack.id,sides:20})).ack.error);
 assert((await event(hostAgain,'dm-roll-for',{id:late.ack.id,sides:12})).ack.ok);
 const delegateRoll=(await poll(d)).events.filter(e=>e.event==='world-dice-result').at(-1).data;assert.equal(delegateRoll.name,'DM for Late Scout');assert.equal(delegateRoll.sides,12);
 now+=1100;assert((await event(hostAgain,'dm-roll-for',{id:late.ack.id,abilityId:granted.id})).ack.ok);
 assert.equal((await poll(d)).events.filter(e=>e.event==='ability-dice-result').at(-1).data.character,'DM for Late Scout');
 assert((await event(hostAgain,'dm-character',{id:late.ack.id,action:'dice-lock',enabled:false})).ack.message);assert.equal((await poll(d)).profile.diceLocked,false);
 assert((await event(hostAgain,'dm-ability',{id:late.ack.id,action:'remove',abilityId:granted.id})).ack.message);
 assert(!(await poll(d)).profile.customAbilities.some(x=>x.id===granted.id));
 assert.equal((await poll(hostAgain)).board.campaign.code,code);assert.equal((await poll(hostAgain)).profile.zone,'trail:0');assert((await poll(hostAgain)).board.objects.some(o=>o.id==='marker_a'));
 const inviteAgain=await (await req('/campaign',{cookie:hostAgain})).text();assert(!inviteAgain.includes(code));assert(inviteAgain.includes('Copy join code'));assert.equal((await (await req('/campaign/invite?realm='+ca,{cookie:hostAgain})).json()).code,code);
 // A personal sign-in on the new hostname creates a fresh cookie but retains membership.
 const brand='https://dnd.sankrillion.com';
 const brandSignIn=await worker.fetch(new Request(brand+'/account/login',{method:'POST',headers:{origin:brand,'cf-connecting-ip':'203.0.113.5','content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({username:'belaacct',password:'Fixture-Pass-1234'}).toString()}),env);
 assert.equal(brandSignIn.headers.get('location'),'/campaign');assert(!brandSignIn.headers.get('set-cookie').includes('Max-Age'));const bBrand=ck(brandSignIn);assert.equal((await worker.fetch(new Request(brand+'/campaign/select',{method:'POST',headers:{origin:brand,cookie:bBrand,'content-type':'application/x-www-form-urlencoded','cf-connecting-ip':'203.0.113.5'},body:new URLSearchParams({realm:ca})}),env)).status,303);
 const brandState=await (await worker.fetch(new Request(brand+'/api/poll',{headers:{cookie:bBrand}}),env)).json();assert.equal(brandState.profile.id,bid);assert.equal(brandState.profile.inventory.ration,4);assert.equal(brandState.board.campaign.role,'player');



 const environment={time:'night',weather:'rain',intensity:70,light:85,ambient:'rain',volume:40};
 assert((await event(b2,'dm-environment',environment)).ack.error);
 assert((await event(hostAgain,'dm-environment',{...environment,light:999})).ack.error);
 assert.deepEqual((await event(hostAgain,'dm-environment',environment)).ack.environment,environment);
 assert.deepEqual((await poll(b2)).board.environment,environment);assert.equal((await poll(c)).board.environment.time,'auto');
 // Campaign-wide suspense flag is host-only and accompanies each authoritative roll.
 assert((await event(b2,'dm-suspenseful-dice',{enabled:true})).ack.error);
 assert((await event(hostAgain,'dm-suspenseful-dice',{enabled:true})).ack.enabled);
 assert((await poll(b2)).board.suspensefulDice);assert.equal((await poll(c)).board.suspensefulDice,false);
 // Any character can roll server-authoritative public dice, campaign-scoped and rate-limited.
 const rolled=await event(b2,'world-dice',{sides:37,result:9999});assert(rolled.ack.ok);const publicRoll=(await poll(hostAgain)).events.filter(e=>e.event==='world-dice-result').at(-1);assert.equal(publicRoll.data.sides,37);assert.equal(publicRoll.data.suspenseful,true);assert(publicRoll.data.result>=1&&publicRoll.data.result<=37);assert.equal(publicRoll.data.name,'Bela');assert(!(await poll(c)).events.some(e=>e.event==='world-dice-result'));
 assert((await event(b2,'world-dice',{sides:1001})).ack.error);assert((await event(b2,'world-dice',{sides:20})).ack.error);
 assert.equal((await event(hostAgain,'dm-suspenseful-dice',{enabled:false})).ack.enabled,false);assert.equal((await poll(b2)).board.suspensefulDice,false);

 assert((await event(b2,'world-dice',{sides:20,private:true})).ack.error);
 now+=1300;assert((await event(hostAgain,'world-dice',{sides:20,private:true})).ack.ok);
 const privateDie=(await poll(hostAgain)).events.filter(x=>x.event==='world-dice-result').at(-1);assert(privateDie.data.private);assert(!(await poll(b2)).events.some(x=>x.seq===privateDie.seq));assert(!(await poll(c)).events.some(x=>x.data?.private&&x.event==='world-dice-result'));
 // Owner-only level down, including health/proficiency and minimum bounds.
 assert((await event(b2,'dm-character',{id:bid,action:'level-down'})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:bid,action:'level'})).ack.message);
 assert.equal((await poll(b2)).profile.level,2);
 assert((await event(hostAgain,'dm-character',{id:bid,action:'level-down',className:'Wizard'})).ack.message);
 assert.equal((await poll(b2)).profile.level,1);assert((await event(hostAgain,'dm-character',{id:bid,action:'level-down'})).ack.error);
 // Ghost hides the DM from world roster, public tokens and movement events.
 await event(hostAgain,'board-update',{action:'active',value:true});
 await event(hostAgain,'board-update',{action:'upsert',object:{id:'host_ghost_token',type:'token',x:.6,y:.6,label:'Host body',hidden:false}});
 assert((await event(hostAgain,'board-update',{action:'assign-token',id:'host_ghost_token',ownerId:aid})).ack.ok);
 assert((await event(b2,'dm-ghost',{enabled:true})).ack.error);
 const ghost=await event(hostAgain,'dm-ghost',{enabled:true});assert(ghost.ack.profile.ghost);
 const absent=await poll(b2);assert(!absent.players.some(p=>p.id===aid));assert(!absent.board.objects.some(o=>o.id==='host_ghost_token'));assert(!absent.events.some(e=>e.data.id===aid));
 now+=1500;assert((await event(hostAgain,'world-dice',{sides:20})).ack.ok);const visibleRoll=(await poll(b2)).events.filter(e=>e.event==='world-dice-result').at(-1);assert.equal(visibleRoll.data.name,'Dungeon Master');assert.equal(visibleRoll.data.id,null);assert((await event(hostAgain,'chat','Ghost speaks')).ack.error);
 assert((await event(hostAgain,'jump',{})).ack.ok);assert(!(await poll(b2)).events.some(e=>e.event==='jump'&&e.data.id===aid));
 assert((await event(hostAgain,'dm-ghost',{enabled:false})).ack.profile.ghost===false);assert((await poll(b2)).players.some(p=>p.id===aid));
 assert((await event(b2,'dm-location-name',{zone:'verdant',name:'Unauthorized'})).ack.error);
 assert((await event(hostAgain,'dm-location-name',{zone:'constructor',name:'Bad'})).ack.error);
 assert((await event(hostAgain,'dm-location-name',{zone:'verdant',name:'Verdant Sanctuary'})).ack.message);
 assert.equal((await poll(b2)).locations.verdant,'Verdant Sanctuary');assert.equal((await poll(c)).locations.verdant,undefined);
 assert((await event(b2,'dm-teleport',{zone:'verdant',scope:'all'})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'invalid',scope:'all'})).ack.error);
 const otherZone=(await poll(c)).profile.zone;
 const relocated=await event(hostAgain,'dm-teleport',{zone:'verdant',scope:'all'});assert(relocated.ack.message);
 for(const cookie of [hostAgain,b2,d]){const state=await poll(cookie);assert.equal(state.profile.zone,'verdant');assert(state.profile.seenLocations.includes('verdant'));assert(canStand(state.profile.x,state.profile.y,'verdant'));assert(state.events.some(e=>e.event==='world-teleport'&&e.data.zone==='verdant'));assert.equal(state.events.filter(e=>e.event==='world-teleport').length,1)}
 assert.equal((await poll(c)).profile.zone,otherZone);
 assert((await event(hostAgain,'dm-location-name',{zone:'verdant',name:''})).ack.message);assert.equal((await poll(b2)).locations.verdant,undefined);
 // Host-only spectator route returns live in-game public art/positions and never moves the host.
 assert((await event(b2,'dm-spectate',{id:late.ack.id})).ack.error);assert((await event(hostAgain,'dm-spectate',{id:C.ack.id})).ack.error);
 const oldSpectator=(await poll(hostAgain)),watch=await event(hostAgain,'dm-spectate',{id:bid});
 assert.equal(watch.ack.view.target.id,bid);assert.equal(watch.ack.view.target.zone,'verdant');assert(watch.ack.view.peers.every(p=>p.zone==='verdant'));
 for(const field of ['inventory','visited','gold','abilities','hp','chat'])assert.equal(watch.ack.view.target[field],undefined);
 assert.equal(watch.snapshot.version,oldSpectator.version);assert.equal(watch.snapshot.profile.x,oldSpectator.profile.x);assert.equal(watch.snapshot.profile.zone,oldSpectator.profile.zone);
 assert(!(await poll(b2)).events.some(e=>e.event==='dm-spectate'));
 // Host-owned event scenes; private narration and trap hits never leak across players/realms.
 const sceneCall=(cookie,action,data)=>event(cookie,'dm-trigger',{action,data});
 assert((await sceneCall(b2,'list',{})).ack.error);
 const noteScene=(await sceneCall(hostAgain,'save',{trigger:{kind:'dialogue',name:'Secret passage',message:'The blue door is unlocked.',scope:'player',once:true}})).ack.triggers.at(-1);
 assert(!JSON.stringify(await poll(b2)).includes('The blue door is unlocked.'));
 assert((await sceneCall(hostAgain,'fire',{id:noteScene.id,playerId:C.ack.id,confirm:true})).ack.error);
 assert((await sceneCall(hostAgain,'fire',{id:noteScene.id,playerId:bid,confirm:true})).ack.message);
 assert((await poll(b2)).events.some(e=>e.event==='scene-cue'&&e.data.message==='The blue door is unlocked.'));
 assert(!JSON.stringify(await poll(d)).includes('The blue door is unlocked.'));assert(!JSON.stringify(await poll(c)).includes('The blue door is unlocked.'));
 assert((await sceneCall(hostAgain,'fire',{id:noteScene.id,playerId:bid,confirm:true})).ack.error);
 const oldHp=(await poll(b2)).profile.hp,otherHp=(await poll(d)).profile.hp;
 const trapScene=(await sceneCall(hostAgain,'save',{trigger:{kind:'trap',name:'Tripwire',message:'A wire snaps.',scope:'player',damage:2,once:true}})).ack.triggers.at(-1);
 assert((await sceneCall(hostAgain,'fire',{id:trapScene.id,playerId:bid,confirm:true})).ack.message);
 assert.equal((await poll(b2)).profile.hp,Math.max(0,oldHp-2));assert.equal((await poll(d)).profile.hp,otherHp);
 assert((await poll(b2)).events.some(e=>e.event==='scene-cue'&&e.data.name==='Tripwire'&&e.data.damage===Math.min(oldHp,2)));
 const windScene=(await sceneCall(hostAgain,'save',{trigger:{kind:'weather',name:'Snowfall',message:'Snow drifts down.',weather:'snow',intensity:40}})).ack.triggers.at(-1);
 assert((await sceneCall(hostAgain,'fire',{id:windScene.id,confirm:true})).ack.message);
 assert.equal((await poll(b2)).board.environment.weather,'snow');assert.equal((await poll(b2)).board.environment.time,'night');assert.equal((await poll(c)).board.environment.weather,'clear');
 const ambush=(await sceneCall(hostAgain,'save',{trigger:{kind:'ambush',name:'Forest encounter',message:'Scouts approach.',preset:'scout',count:2,difficulty:3}})).ack.triggers.at(-1);
 const activated=await sceneCall(hostAgain,'fire',{id:ambush.id,confirm:true});assert(activated.ack.message);assert.equal((await poll(b2)).board.encounter.phase,'joining');assert.equal((await poll(c)).board.encounter.phase,'idle');
 const activeEncounter=(await poll(hostAgain)).board.encounter;assert.equal((await event(hostAgain,'encounter',{action:'end',data:{id:activeEncounter.id}})).ack.ok,true);
 // Enemy possession operates only unowned visible tokens and retains board movement rules.
 assert((await event(hostAgain,'board-update',{action:'upsert',object:{type:'token',id:'possessed_enemy_test',x:.125,y:.125,label:'Possession fixture'}})).ack.ok);
 assert((await event(b2,'dm-enemy-control',{id:'possessed_enemy_test',action:'step',direction:'right'})).ack.error);
 assert((await event(hostAgain,'dm-enemy-control',{id:'turn_a',action:'step',direction:'right'})).ack.error);
 const enemyMove=(await event(hostAgain,'dm-enemy-control',{id:'possessed_enemy_test',action:'step',direction:'right'})).ack.enemy;assert(enemyMove&&enemyMove.x>.125);
 assert.equal((await poll(b2)).board.objects.find(o=>o.id==='possessed_enemy_test').x,enemyMove.x);
 assert((await event(hostAgain,'board-update',{action:'delete',id:'possessed_enemy_test'})).ack.ok);
 // World saves are host-only. Explicit restoration creates a rollback and leaves
 // account memberships, character progression, private chat and finite economics intact.
 assert((await event(b2,'dm-snapshot',{action:'list'})).ack.error);
 const initial=(await poll(b2)).profile;
 const originalMap=(await poll(hostAgain)).board.objects.map(o=>o.id);
 const savedSession=(await event(hostAgain,'dm-snapshot',{action:'save',data:{scope:'world',name:'Fixture session'}})).ack.snapshots[0];assert(savedSession.id);
 assert(!JSON.stringify(await poll(b2)).includes('Fixture session'));assert(!(await event(c,'dm-snapshot',{action:'list'})).ack.snapshots.some(t=>t.name==='Fixture session'));
 const renameAgain=await event(hostAgain,'dm-location-name',{zone:'verdant',name:'Later name'});assert(renameAgain.ack.message);
 const envLater={time:'morning',weather:'mist',intensity:22,light:100,ambient:'forest',volume:20};
 assert((await event(hostAgain,'dm-environment',envLater)).ack.environment);
 assert((await event(hostAgain,'board-update',{action:'upsert',object:{type:'marker',id:'later_scene',x:.3,y:.8,label:'Later marker'}})).ack.ok);
 assert((await event(hostAgain,'dm-character',{id:bid,action:'health',delta:-1})).ack.message);
 const liveHp=(await poll(b2)).profile.hp;assert(liveHp<=initial.hp);
 assert((await event(hostAgain,'dm-snapshot',{action:'restore',data:{id:savedSession.id,confirm:true}})).ack.error);
 assert((await event(hostAgain,'dm-snapshot',{action:'preview',data:{id:savedSession.id}})).ack.preview);
 const restore=await event(hostAgain,'dm-snapshot',{action:'restore',data:{id:savedSession.id,confirm:'RESTORE'}});assert(restore.ack.restored.board);assert(restore.ack.snapshots.some(s=>s.rollback));
 const preserved=(await poll(b2));assert.equal(preserved.profile.hp,liveHp);assert.equal(preserved.profile.gold,initial.gold);assert.deepEqual(preserved.profile.inventory,initial.inventory);assert.equal(preserved.profile.zone,initial.zone);assert.equal(preserved.locations.verdant,undefined);assert.equal(preserved.board.environment.weather,'snow');assert(!(await poll(hostAgain)).board.objects.some(o=>o.id==='later_scene'));assert.deepEqual((await poll(hostAgain)).board.objects.map(o=>o.id).sort(),originalMap.sort());
 const backup=restore.ack.snapshots.find(s=>s.rollback);assert((await event(hostAgain,'dm-snapshot',{action:'restore',data:{id:backup.id,confirm:'RESTORE'}})).ack.restored);
 assert.equal((await poll(b2)).locations.verdant,'Later name');assert((await poll(hostAgain)).board.objects.some(o=>o.id==='later_scene'));assert.equal((await poll(b2)).profile.hp,liveHp);
 // Private import drafts must not replace the published realm or shared board.
 const pdfOutline=new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<< /Length 110 >>\nstream\nBT (World: Hollow Coast) Tj (Zone: Harbor | coast) Tj (Building: Gull Inn | inn) Tj ET\nendstream\nendobj\n%%EOF');
 const parsePdf=async cookie=>worker.fetch(new Request(origin+'/api/world-draft/pdf',{method:'POST',headers:{origin,cookie,'content-type':'application/pdf','X-DND-Realm':ca},body:pdfOutline}),env);
 assert.equal((await parsePdf(b2)).status,403);const imported=await (await parsePdf(hostAgain)).json();assert.equal(imported.outline.zones[0].buildings[0].name,'Gull Inn');
 const boardBeforeDraft=(await poll(hostAgain)).board.objects.map(o=>o.id);
 assert((await event(b2,'dm-world-draft',{action:'load'})).ack.error);
 const savedDraft=(await event(hostAgain,'dm-world-draft',{action:'save',source:imported.source+'\nZone: Pine Trail | pine\nPortal: Harbor'})).ack.draft;assert.equal(savedDraft.zones.length,2);const zoneId=savedDraft.zones[0].id;
 const mapDraft=(await event(hostAgain,'dm-world-draft-map',{zoneId,image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nt0AAAAASUVORK5CYII=',buildings:[{x:.1,y:.2,x2:.3,y2:.4,label:'Gull Inn'}],blocks:[]})).ack.draft;assert(mapDraft.zones[0].map.mapId);
 const mapURL='/api/world-draft/map/'+mapDraft.zones[0].map.mapId;
 assert.equal((await req(mapURL,{cookie:hostAgain})).status,200);assert.equal((await req(mapURL,{cookie:b2})).status,403);assert.equal((await req(mapURL,{cookie:c})).status,404);
 assert((await event(hostAgain,'dm-world-draft-geometry',{zoneId,buildings:[{x:99,y:.2,x2:.3,y2:.4,label:'bad'}],blocks:[]})).ack.error);
 assert.deepEqual((await poll(hostAgain)).board.objects.map(o=>o.id),boardBeforeDraft);assert(!JSON.stringify(await poll(b2)).includes('Hollow Coast'));
 // Publish an explicit reviewed revision. Map assets are available ONLY to members
 // of the selected campaign and only after publication.
 const publishedMap='/api/custom-world/map/'+mapDraft.zones[0].map.mapId;
 assert.equal((await req(publishedMap,{cookie:b2})).status,404);
 assert((await event(b2,'dm-world-preview',{})).ack.error);
 const preview=(await event(hostAgain,'dm-world-preview',{})).ack;assert(preview.revision&&preview.counts.zones===2);
 assert((await event(b2,'dm-world-publish',{confirm:'PUBLISH',revision:preview.revision})).ack.error);
 assert((await event(hostAgain,'dm-world-publish',{confirm:true,revision:preview.revision})).ack.error);
 assert((await event(hostAgain,'dm-world-publish',{confirm:'PUBLISH',revision:'old'})).ack.error);
 assert((await event(hostAgain,'dm-world-publish',{confirm:'PUBLISH',revision:preview.revision})).ack.ok);
 assert.equal((await req(publishedMap,{cookie:b2})).status,200);assert.equal((await req(publishedMap,{cookie:c})).status,404);assert.equal((await req(publishedMap)).status,401);
 assert.equal((await event(c,'custom-world-layout',{})).ack.world,null);
 const layout=(await event(b2,'custom-world-layout',{})).ack.world;assert.equal(layout.title,'Hollow Coast');assert.equal(layout.zones.length,2);
 assert(!JSON.stringify(await poll(b2)).includes('Private map geometry saved'));
 const beforeCustom=(await poll(b2)).profile;
 const entered=(await event(b2,'custom-world',{action:'enter'})).ack.explorer;assert(entered.active);
 const hostEntered=(await event(hostAgain,'custom-world',{action:'enter'})).ack.explorer;assert(hostEntered.active);
 assert((await poll(b2)).customWorld.peers.some(p=>p.id===hostEntered.id));assert.equal((await poll(c)).customWorld,null);
 assert((await event(b2,'building-service',{id:'buy-ration'})).ack.error.includes('original realm'));
 assert((await event(b2,'custom-world-walk',{revision:layout.revision,x:.99,y:.99,zone:entered.zone,facing:'down'})).ack.error);
 assert((await event(b2,'custom-world',{action:'service',id:'rest',revision:layout.revision})).ack.error);
 const z0=layout.zones.find(z=>z.id===entered.zone),inn=z0.buildings[0];
 let my=entered;
 async function customWalk(target,room=null){
  const z=layout.zones.find(z=>z.id===my.zone),size=65,pt=i=>({x:(i%size+.5)/size,y:(Math.floor(i/size)+.5)/size}),can=p=>room?roomWalk(room,p.x,p.y):canWalkZone(z,p.x,p.y),clear=(a,b)=>room?roomPath(room,a,b):clearWorldPath(z,a,b);
  const start=Array.from({length:size*size},(_,i)=>i).filter(i=>can(pt(i))&&clear(my,pt(i))).sort((a,b)=>Math.hypot(pt(a).x-my.x,pt(a).y-my.y)-Math.hypot(pt(b).x-my.x,pt(b).y-my.y))[0],prev=new Map([[start,null]]),queue=[start];let end;
  for(let i=0;i<queue.length;i++){const k=queue[i],a=pt(k);if(Math.hypot(a.x-target.x,a.y-target.y)<.027&&clear(a,target)){end=k;break}for(const j of [k%size?k-1:-1,k%size<size-1?k+1:-1,k-size,k+size])if(j>=0&&j<size*size&&!prev.has(j)&&can(pt(j))&&clear(a,pt(j))){prev.set(j,k);queue.push(j)}}
  assert(end!==undefined,'custom target reachable');const route=[];for(let k=end;k!==null;k=prev.get(k))route.unshift(pt(k));route.push(target);
  for(const p of route){const ack=(await event(b2,'custom-world-walk',{...p,zone:my.zone,room:my.room,facing:'down',moving:true,revision:layout.revision})).ack;assert(!ack.error,ack.error);my=ack.explorer}
 }
 await customWalk(inn.door);my=(await event(b2,'custom-world',{action:'door',id:inn.id,revision:layout.revision})).ack.explorer;assert.equal(my.room,inn.id);
 const stash=inn.interior.caches[0];assert(stash&&!stash.reward);await customWalk(stash,inn.interior);const got=(await event(b2,'custom-world',{action:'loot',id:stash.id,revision:layout.revision})).ack;assert(got.rewards.gold>0&&got.profile.claimedLoot.includes(stash.id));assert((await event(b2,'custom-world',{action:'loot',id:stash.id,revision:layout.revision})).ack.error);
 await customWalk(inn.interior.resident,inn.interior);assert((await event(b2,'custom-world',{action:'talk',revision:layout.revision})).ack.message);
 assert((await event(b2,'custom-world',{action:'service',id:'rest',revision:layout.revision,priceMultiplier:5})).ack.error.includes('Prices changed'));
 now+=8500;const indoorRecoil=await event(b2,'chat','shit');assert(!indoorRecoil.ack.error);assert(Object.keys(indoorRecoil.snapshot.customWorld.motions).some(k=>k.startsWith('resident:')));assert.equal(Object.keys((await poll(hostAgain)).customWorld.motions).length,0);
 await customWalk(inn.interior.spawn,inn.interior);my=(await event(b2,'custom-world',{action:'door',revision:layout.revision})).ack.explorer;assert.equal(my.room,null);
 await customWalk(z0.portals[0]);my=(await event(b2,'custom-world',{action:'portal',id:z0.portals[0].id,revision:layout.revision})).ack.explorer;assert.notEqual(my.zone,z0.id);
 const currentZone=layout.zones.find(z=>z.id===my.zone),witness=currentZone.npcs.find(n=>n.route.length>1);assert(witness);await customWalk({x:witness.x,y:witness.y});now+=8500;
 const recoil=await event(b2,'chat','shit');assert(!recoil.ack.error);assert(recoil.snapshot.events.some(e=>e.event==='custom-world-recoil'||e.type==='custom-world-recoil'||e.name==='custom-world-recoil'));assert(Object.keys(recoil.snapshot.customWorld.motions).length>0);assert.equal(Object.keys((await poll(hostAgain)).customWorld.motions).length,0);
 const customSaved={zone:my.zone,x:my.x,y:my.y};assert.equal((await poll(b2)).customWorld.peers.length,0);
 const nextDraft=(await event(hostAgain,'dm-world-draft',{action:'save',source:imported.source.replace('Hollow Coast','New Coast')+'\nZone: Pine Trail | pine\nPortal: Harbor'})).ack.draft;
 const nextPreview=(await event(hostAgain,'dm-world-preview',{})).ack;assert.notEqual(nextPreview.revision,layout.revision);
 assert((await event(hostAgain,'dm-world-publish',{confirm:'PUBLISH',revision:nextPreview.revision})).ack.error.includes('return'));
 assert((await event(b2,'custom-world',{action:'leave'})).ack.ok);
 const resumed=(await event(b2,'custom-world',{action:'enter'})).ack.explorer;assert.deepEqual({zone:resumed.zone,x:resumed.x,y:resumed.y},customSaved);
 assert((await event(b2,'custom-world',{action:'leave'})).ack.ok);assert((await event(hostAgain,'custom-world',{action:'leave'})).ack.ok);
 assert.deepEqual([beforeCustom.zone,beforeCustom.x,beforeCustom.y],[(await poll(b2)).profile.zone,(await poll(b2)).profile.x,(await poll(b2)).profile.y]);
 assert.deepEqual((await poll(hostAgain)).board.objects.map(o=>o.id),boardBeforeDraft);
 console.log('PASS: published campaign world uses member-bound maps, dedicated positions, peer zones, legal room/portal traversal, stale quote and live replacement rejection.');
 // Gifts transfer exact quantities atomically, including coins. Same gift ID retries
 // are idempotent even with a different transport request ID; other campaigns cannot receive.
 const giverBefore=(await poll(hostAgain)).profile,recipientBefore=(await poll(b2)).profile;
 const options=(await event(hostAgain,'gift-options',{})).ack;assert(options.recipients.some(x=>x.id===bid));assert(!options.recipients.some(x=>x.id===C.ack.id));
 const gift={giftId:'stable-gift-000001',recipientId:bid,key:'gold',quantity:1};assert((await event(hostAgain,'give-item',gift)).ack.message);
 assert((await event(hostAgain,'give-item',gift)).ack.message);assert((await event(hostAgain,'give-item',{...gift,quantity:2})).ack.error);
 assert.equal((await poll(hostAgain)).profile.gold,giverBefore.gold-1);assert.equal((await poll(b2)).profile.gold,recipientBefore.gold+1);
 assert((await poll(b2)).events.some(e=>e.event==='gift-received'));assert(!(await poll(d)).events.some(e=>e.event==='gift-received'));assert(!(await poll(c)).events.some(e=>e.event==='gift-received'));
 assert((await event(hostAgain,'give-item',{giftId:'stable-gift-000002',recipientId:C.ack.id,key:'gold',quantity:1})).ack.error);
 now+=600;const pbefore=(await poll(hostAgain)).profile,rbefore=(await poll(b2)).profile;const key='potion';assert(pbefore.inventory[key]>0);const itemGift={giftId:'stable-gift-000003',recipientId:bid,key,quantity:1};
 const gifts=await Promise.all([event(hostAgain,'give-item',itemGift),event(hostAgain,'give-item',itemGift)]);assert(gifts.every(r=>r.ack.message));assert.equal((await poll(hostAgain)).profile.inventory[key]||0,pbefore.inventory[key]-1);assert.equal((await poll(b2)).profile.inventory[key],(rbefore.inventory[key]||0)+1);
 now+=600;const multiA=(await poll(hostAgain)).profile,multiB=(await poll(b2)).profile;
 const badBatch={giftId:'stable-gift-000004',recipientId:bid,items:[{key:'gold',quantity:1},{key:'ration',quantity:999}]};assert((await event(hostAgain,'give-item',badBatch)).ack.error);assert.equal((await poll(hostAgain)).profile.gold,multiA.gold);
 const multi={giftId:'stable-gift-000005',recipientId:bid,items:[{key:'gold',quantity:1},{key:'ration',quantity:1}]};assert((await event(hostAgain,'give-item',multi)).ack.message);assert((await event(hostAgain,'give-item',multi)).ack.message);assert.equal((await poll(hostAgain)).profile.gold,multiA.gold-1);assert.equal((await poll(b2)).profile.gold,multiB.gold+1);assert.equal((await poll(b2)).profile.inventory.ration,(multiB.inventory.ration||0)+1);
 assert((await event(b2,'dm-price-multiplier',{value:2})).ack.error);
 assert((await event(hostAgain,'dm-price-multiplier',{value:100})).ack.error);
 assert.equal((await event(hostAgain,'dm-price-multiplier',{value:2.5})).ack.priceMultiplier,2.5);
 assert.equal((await poll(b2)).board.priceMultiplier,2.5);assert.equal((await poll(c)).board.priceMultiplier,1);
 assert((await event(b2,'building-service',{id:'buy-ration',priceMultiplier:1})).ack.error.includes('Prices changed'));
 assert.equal((await event(hostAgain,'dm-price-multiplier',{value:1})).ack.priceMultiplier,1);
 // Conduct reactions are campaign/local only; ordinary profanities never levy a tax.
 const emptyTrail=worldLocations().find(z=>z.kind==='Trail'&&!populationFor(z.id).npcs.length).id;
 assert((await event(hostAgain,'dm-teleport',{zone:emptyTrail,scope:'all'})).ack.message);
 now+=1000;const targetBefore=(await poll(b2)).profile;assert(!targetBefore.bigotTaxUntil);
 const unheard=await event(b2,'chat','cracker');assert(unheard.ack.ok&&!unheard.ack.taxed);assert(!(await poll(b2)).profile.bigotTaxUntil);assert((await poll(hostAgain)).events.some(e=>e.event==='chat'&&e.data.text==='cracker'));
 const listener=(await event(hostAgain,'dm-npc',{action:'save',npc:{name:'Test listener',role:'Resident',race:0,zone:emptyTrail,slot:0,dialogue:'Hello',stock:[]}})).ack.npc;assert(listener);const hearer=(await poll(b2)).profile;assert(Math.hypot(listener.x-hearer.x,listener.y-hearer.y)<=130);
 now+=1000;
 const curse=await event(b2,'chat','shit');assert(curse.ack.ok);assert(!(await poll(b2)).profile.bigotTaxUntil);
 now+=1000;const abusive='n i g g a';const blocked=await event(b2,'chat',abusive);assert(blocked.ack.taxed);const taxed=(await poll(b2)).profile;assert.equal(taxed.bigotTaxUntil,now+20*60*1000);assert.equal(taxed.gold,targetBefore.gold);
 now+=1300;assert((await event(b2,'move',{x:taxed.x,y:taxed.y,zone:taxed.zone,facing:'down',moving:false})).ack.ok);
 assert((await poll(b2)).board.npcMotions.some(m=>m.id===listener.id));assert(!(await poll(c)).board.npcMotions.some(m=>m.id===listener.id));
 assert((await poll(hostAgain)).events.some(e=>e.event==='chat'&&e.data.text===abusive));assert(!(await poll(c)).events.some(e=>e.event==='chat'&&e.data.text===abusive));assert(!(await poll(c)).events.some(e=>e.event==='conduct-notice'));assert(!(await poll(hostAgain)).events.some(e=>e.event==='conduct-notice'));assert((await poll(b2)).events.some(e=>e.event==='conduct-notice'));
 assert.equal((await poll(hostAgain)).players.find(p=>p.id===bid)?.bigotTaxUntil,undefined);now+=1000;assert((await event(b2,'chat','bullshit')).ack.ok);assert.equal((await poll(b2)).profile.bigotTaxUntil,taxed.bigotTaxUntil);
 assert((await event(b2,'building-service',{id:'buy-ration',priceMultiplier:1,taxFactor:1})).ack.error.includes('Prices changed'));
 assert((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).bigotTaxUntil>now);assert(!(await poll(d)).board.partyRoster);
 assert((await event(b2,'dm-character',{id:bid,action:'clear-conduct-tax'})).ack.error);assert((await event(c,'dm-character',{id:bid,action:'clear-conduct-tax'})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:bid,action:'clear-conduct-tax'})).ack.message.includes('removed'));assert.equal((await poll(b2)).profile.bigotTaxUntil,0);assert(!(await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).bigotTaxUntil);assert((await poll(b2)).events.some(e=>e.event==='conduct-cleared'));assert(!(await poll(d)).events.some(e=>e.event==='conduct-cleared'));assert((await event(hostAgain,'dm-character',{id:bid,action:'clear-conduct-tax'})).ack.error);
 now+=1000;assert((await event(hostAgain,'dm-npc',{action:'save',id:listener.id,npc:{name:'Test listener',role:'Resident',race:0,zone:emptyTrail,slot:0,dialogue:'Hello',stock:[]}})).ack.npc);assert((await event(b2,'chat','cracker')).ack.taxed);now+=20*60*1000+1;assert((await event(b2,'building-service',{id:'buy-ration',priceMultiplier:1,taxFactor:2})).ack.error.includes('Prices changed'));assert((await event(hostAgain,'dm-character',{id:bid,action:'clear-conduct-tax'})).ack.error);
 now+=31*24*60*60*1000;assert.equal((await req('/api/poll',{cookie:hostAgain})).status,401);

 console.log('PASS: invite → personal accounts → host/join, salted peppered password hashes, campaign roles and isolated maps/events/membership, private profiles, CAS concurrent markers/chat, board walk/interior/shop, server collision/travel, logout/relogin persistence beyond gate expiry, account session expiry, legacy database untouched');
}finally{Date.now=nativeNow;db.close()}
