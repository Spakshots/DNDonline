import {SKY_LENS_ZONE,SKY_LENS_MARK,SKY_LENS_REWARD,SKY_LENS_XP,skyLensTarget,skyLensStart} from '../shared/sky-lens.js';
import {SPRING_ZONE,SPRING_SEATS} from '../shared/thermal-springs.js';
import {BELL_MARK,BELL_REWARD,BELL_XP,BELL_GOLD} from '../shared/tavern-bells.js';
import {WISP_MARK,WISP_ANCHORS,WISP_ZONE,WISP_REWARD,WISP_XP} from '../shared/lantern-wisp.js';
import {reinforcementPreview} from '../shared/encounter.js';
import {stableAnimals} from '../shared/companions.js';
import {previewBattleHazard} from '../shared/battle-hazards.js';
// Real Request/Response handler tests against SQLite (D1-compatible SQL semantics) and an
// in-memory R2 stand-in. No secrets, network, or deployment credentials used.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {canStand,zoneInfo,interactions,worldInteractions,interiorServicePoint,TILE,COLS,ROWS,worldLocations,teleportSpots} from '../shared/map.js';
import {populationFor} from '../shared/population.js';
import {localNpcGreeting} from '../shared/local-dialogue.js';
import {canWalkZone,clearWorldPath} from '../shared/campaign-world.js';
import {roomWalk,roomPath} from '../shared/campaign-world-session.js';
import {proposeAtlasMarkers} from '../shared/world-atlas.js';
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
 env.DND_CANONICAL_HOST='dnd.sankrillion.com';
 assert.equal((await req('/account?mode=register')).headers.get('location'),'https://dnd.sankrillion.com/account?mode=register');
 assert.equal((await req('/play',{method:'HEAD'})).headers.get('location'),'https://dnd.sankrillion.com/play');
 for(const path of ['/api/poll','/api/owner-requests','/favicon.svg','/src/main.js','/social-card.jpg'])assert.equal((await req(path)).status,421);
 const wrongOriginPost=await req('/account/login',{method:'POST',body:'username=Fixture&password=FixturePass123'});assert.equal(wrongOriginPost.status,421);assert.equal(wrongOriginPost.headers.get('location'),null);assert.equal(wrongOriginPost.headers.get('set-cookie'),null);
 const canonicalLogin=await worker.fetch(new Request('https://dnd.sankrillion.com/account'),env);assert.equal(canonicalLogin.status,200);assert.match(await canonicalLogin.text(),/Welcome back/);
 assert.equal((await worker.fetch(new Request('https://dnd.sankrillion.com/api/poll'),env)).status,401);
 delete env.DND_CANONICAL_HOST;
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
 const setup=await req('/campaign/setup',{cookie:a});assert.equal(setup.status,200);const setupText=await setup.text();assert.match(setupText,/Starting level/);assert.match(setupText,/campaign-world-plan/);assert.equal((await req('/src/world-plan-ui.js',{cookie:a})).status,200);assert.equal((await req('/src/world-plan-ui.js')).status,401);assert.equal((await form('/campaign/host',a,{name:'Invalid',startLevel:'9',maxLevel:'5'},'203.0.113.1')).status,400);
 const hosted=await form('/campaign/host',a,{name:'Seaside Quest','plan-boss-name':'Hidden Tide Lord','plan-boss-location':'Seaside','plan-boss-notes':'private tides'},'203.0.113.1');assert.equal(hosted.status,303);assert.equal(hosted.headers.get('location'),'/campaign');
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
 const plan=(await event(a,'dm-world-draft',{action:'load'})).ack.draft.plan;assert.equal(plan.boss.entries[0].name,'Hidden Tide Lord');assert.equal(plan.boss.notes,'private tides');assert((await event(b,'dm-world-draft',{action:'load'})).ack.error);assert(!JSON.stringify(await poll(b)).includes('private tides'));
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
 assert.equal((await poll(a)).board.partyRoster.find(p=>p.id===bid).location,'Emberhaven');assert.equal((await poll(a)).board.partyRoster.find(p=>p.id===bid).locationId,'emberhaven');assert.equal((await poll(b)).board.partyRoster,undefined);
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
 assert((await event(b,'board-update',{action:'roll-initiative'})).ack.error);
 const autoInitiative=await event(a,'board-update',{action:'roll-initiative'});assert.equal(autoInitiative.ack.count,3);
 assert.equal((await poll(a)).board.turns.length,3);assert.equal((await poll(b)).board.turns.length,2);
 assert((await event(a,'board-update',{action:'roll-initiative'})).ack.error);
 assert((await event(a,'board-update',{action:'turns',turns:[{id:'turn_a',initiative:15},{id:'turn_secret',initiative:15},{id:'turn_b',initiative:15}]})).ack.ok);
 const tieOrder=(await poll(a)).board.turns.map(t=>t.id);
 assert.deepEqual(tieOrder,['turn_a','turn_b','turn_secret']);
 const tie={action:'initiative-tie',id:'turn_b',neighborId:'turn_a',direction:'earlier'};
 assert((await event(b,'board-update',tie)).ack.error);
 const pair=await Promise.all([event(a,'board-update',tie),event(a,'board-update',tie)]);
 assert.equal(pair.filter(x=>x.ack.message).length,1);
 const tiedView=(await poll(b)).board.turns;
 assert.deepEqual(tiedView.map(t=>t.id),['turn_b','turn_a']);assert(tiedView.every(t=>t.initiative===15&&!('tieRank' in t)));
 assert((await event(a,'board-update',{action:'turns',turns:[{id:'turn_a',initiative:15},{id:'turn_b',initiative:15},{id:'turn_secret',initiative:15}]})).ack.ok);
 assert.deepEqual((await poll(a)).board.turns.map(t=>t.id),['turn_b','turn_a','turn_secret']);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(a,'board-update',{action:'initiative-tie',id:'turn_a',neighborId:'turn_b',direction:'earlier'})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);
 console.log('PASS: host-only exact adjacent tie reorder, no changed totals, hidden rank privacy, concurrent stale/replay rejection, no active reorder.');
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
 assert((await event(a,'board-update',{action:'roll-initiative'})).ack.error);
 const coverSequence=(await poll(a)).board.turnSequence;
 const coverReq={targetId:'turn_b',sequence:coverSequence,degree:'total'};
 assert((await event(b,'board-cover',coverReq)).ack.error);
 assert((await event(a,'board-cover',{...coverReq,sequence:coverSequence-1})).ack.error);
 assert((await event(a,'board-cover',coverReq)).ack.ok);
 assert.deepEqual((await poll(b)).board.attackCover,[{id:'turn_b',degree:'total'}]);
 assert(!(await poll(c)).board.attackCover.length);
 assert.match((await event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'})).ack.error,/Total cover/);
 assert((await event(a,'board-cover',{...coverReq,degree:'none'})).ack.ok);
 assert(!(await poll(b)).board.attackCover.length);
 const modeReq={targetId:'turn_b',sequence:coverSequence,mode:'advantage'};
 assert((await event(b,'board-attack-mode',modeReq)).ack.error);
 assert((await event(a,'board-attack-mode',{...modeReq,sequence:coverSequence-1})).ack.error);
 assert((await event(a,'board-attack-mode',{...modeReq,mode:'forced-hit'})).ack.error);
 assert((await event(a,'board-attack-mode',modeReq)).ack.ok);
 assert.deepEqual((await poll(b)).board.attackModes,[{id:'turn_b',mode:'advantage'}]);
 assert(!(await poll(c)).board.attackModes.length);
 const attempts=await Promise.all([event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'}),event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'})]);assert.equal(attempts.filter(x=>x.ack.ok).length,1);
 const combat=(await poll(a)).events.filter(e=>e.event==='board-attack-result');assert.equal(combat.length,1);assert.equal(combat[0].data.mode,'advantage');assert.equal(combat[0].data.rolls.length,2);assert.equal((await poll(a)).board.objects.find(o=>o.id==='turn_b').hp,100-combat[0].data.damage);
 const actingBoard=(await poll(b)).board;
 assert.equal(actingBoard.activeWeapon.tokenId,'turn_a');assert.equal(actingBoard.activeWeapon.range,5);
 assert.equal((await poll(a)).board.activeWeapon.name,actingBoard.activeWeapon.name);
 const stepSequence=actingBoard.turnSequence;
 const northStep={id:'turn_a',x:.5,y:11/24,fromX:12,fromY:12,step:'ArrowUp',sequence:stepSequence};
 assert((await event(b,'board-token-move',{...northStep,sequence:stepSequence-1})).ack.error);
 assert((await event(a,'board-token-move',northStep)).ack.error);
 assert((await event(b,'board-token-move',{...northStep,y:.4})).ack.error);
 // Explicit wall rectangles block both cardinal steps and long drags, not just destinations.
 assert((await event(a,'board-update',{action:'upsert',object:{id:'tactical_wall',type:'wall',x:.47,y:.47,x2:.53,y2:.48,hidden:false,color:'gold'}})).ack.ok);
 assert.match((await event(b,'board-token-move',northStep)).ack.error,/wall blocks/);
 assert.match((await event(b,'board-token-move',{id:'turn_a',x:.5,y:10/24})).ack.error,/wall blocks/);
 assert.equal((await poll(b)).board.objects.find(o=>o.id==='turn_a').moveSpent||0,0);
 assert((await event(a,'board-update',{action:'delete',id:'tactical_wall'})).ack.ok);
 const stepping=await Promise.all([event(b,'board-token-move',northStep),event(b,'board-token-move',northStep)]);
 assert.equal(stepping.filter(r=>r.ack.ok).length,1);
 assert.equal((await poll(b)).board.objects.find(o=>o.id==='turn_a').moveSpent,1);
 assert.match((await event(b,'board-token-move',{id:'turn_a',x:.625,y:.5})).ack.error,/wall blocks/);
 assert((await event(b,'board-token-move',{id:'turn_a',x:14/24,y:.5})).ack.ok);
 assert.match((await event(b,'board-token-move',{id:'turn_a',x:.1,y:.5})).ack.error,/Movement budget/);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(b,'board-token-move',{id:'turn_a',x:.65,y:.5})).ack.error);
 assert.equal((await poll(b)).board.activeWeapon,null);
 const owned=(await poll(b)).board.objects.find(o=>o.id==='turn_a');assert.equal(owned.hp,8);assert.equal(owned.ownerId,bid);assert.equal(owned.x,14/24);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(b,'board-action',{id:'turn_b',action:'dash'})).ack.error);
 const actions=await Promise.all([event(b,'board-action',{id:'turn_a',action:'dash'}),event(b,'board-action',{id:'turn_a',action:'dodge'})]);assert.equal(actions.filter(x=>x.ack.ok).length,1);
 const used=(await poll(b)).board.objects.find(o=>o.id==='turn_a');assert.equal(used.attackRound,1);assert(['dash','dodge'].includes(used.lastAction));
 assert((await event(b,'board-attack',{attackerId:'turn_a',targetId:'turn_b'})).ack.error);
 const playerTurn=(await poll(b)).board;
 assert((await event(a,'board-end-turn',{id:'turn_a',sequence:playerTurn.turnSequence})).ack.error);
 assert((await event(b,'board-end-turn',{id:'turn_a',sequence:playerTurn.turnSequence-1})).ack.error);
 const endings=await Promise.all([event(b,'board-end-turn',{id:'turn_a',sequence:playerTurn.turnSequence}),event(b,'board-end-turn',{id:'turn_a',sequence:playerTurn.turnSequence})]);
 assert.equal(endings.filter(x=>x.ack.ok).length,1);
 const hiddenTurn=(await poll(b)).board;
 assert.equal(hiddenTurn.activeTurn,null);assert.equal(hiddenTurn.turnSequence,undefined);assert(!JSON.stringify(hiddenTurn).includes('turn_secret'));
 assert.equal((await poll(a)).board.activeTurn,'turn_secret');
 // A hidden DM attack can use the same top-screen result only for the DM.
 const hiddenAttack=await event(a,'board-attack',{attackerId:'turn_secret',targetId:'turn_b'});
 assert(hiddenAttack.ack.ok);
 const privateAttack=hiddenAttack.snapshot.events.find(e=>e.event==='board-attack-result'&&e.data.attackerId==='turn_secret');
 assert(privateAttack?.data.private===true);assert.equal(privateAttack.data.total,privateAttack.data.natural+privateAttack.data.bonus);
 assert(!(await poll(b)).events.some(e=>e.event==='board-attack-result'&&e.data.attackerId==='turn_secret'));
 assert((await event(a,'board-update',{action:'turn-step',step:'next',sequence:playerTurn.turnSequence})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'previous'})).ack.ok);
 assert.equal((await poll(b)).board.activeTurn,'turn_a');
 assert((await event(b,'board-end-turn',{id:'turn_a',sequence:playerTurn.turnSequence})).ack.error);
 console.log('PASS: player-owned turn handoff, competing clicks advance once, stale same-round revisit denied, hidden turn remains private.');
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);


 // Help: adjacent enemy, visible allied attack, no extra action or hidden-target leak.
 assert((await event(a,'board-update',{action:'upsert',object:{id:'turn_ally',type:'token',x:.5,y:.5,label:'Ally',hidden:false}})).ack.ok);
 assert((await event(a,'board-update',{action:'assign-token',id:'turn_ally',ownerId:aid})).ack.ok);
 assert((await event(a,'board-update',{action:'upsert',object:{id:'turn_a',type:'token',x:.5,y:.5,label:'Bela',hidden:false}})).ack.ok);
 assert((await event(a,'board-update',{action:'turns',turns:[{id:'turn_a',initiative:20},{id:'turn_ally',initiative:15},{id:'turn_b',initiative:10}]})).ack.ok);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert((await event(b,'board-action',{id:'turn_a',action:'help',targetId:'turn_secret'})).ack.error);
 assert((await event(b,'board-action',{id:'turn_a',action:'help',targetId:'turn_ally'})).ack.error);
 assert((await event(b,'board-action',{id:'turn_ally',action:'help',targetId:'turn_b'})).ack.error);
 const help=await Promise.all([event(b,'board-action',{id:'turn_a',action:'help',targetId:'turn_b'}),event(b,'board-action',{id:'turn_a',action:'help',targetId:'turn_b'})]);
 assert.equal(help.filter(x=>x.ack.ok).length,1);
 assert.equal((await poll(a)).board.objects.find(o=>o.id==='turn_a').helpTargetId,'turn_b');
 assert((await event(b,'board-action',{id:'turn_a',action:'dash'})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 const assisted=await event(a,'board-attack',{attackerId:'turn_ally',targetId:'turn_b'});
 assert(assisted.ack.ok);assert.equal(assisted.snapshot.events.filter(e=>e.event==='board-attack-result').at(-1).data.mode,'advantage');
 assert.equal((await poll(b)).board.objects.find(o=>o.id==='turn_a').helpTargetId,undefined);
 assert(!(await poll(c)).board.objects.some(o=>o.id==='turn_ally'));
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.ok);
 assert((await event(a,'board-update',{action:'delete',id:'turn_ally'})).ack.ok);
 assert((await event(a,'board-update',{action:'turns',turns:[{id:'turn_a',initiative:20},{id:'turn_secret',initiative:15},{id:'turn_b',initiative:10}]})).ack.ok);
 console.log('PASS: Help validates ownership and opponent, spends action atomically, benefits allied attack once, isolates campaigns.');


 const opened=await poll(b);assert(opened.board.objects.some(o=>o.id==='marker_a'));assert(opened.board.objects.some(o=>o.id==='marker_b'));assert(!opened.board.objects.some(o=>o.id===privateId));assert.equal(opened.board.notes,undefined);assert.equal(opened.map,url);assert.equal((await req(url,{cookie:b})).status,200);
 const rollid='same-roll-request-0001';const roll=await event(a,'board-roll',{sides:20,count:3,modifier:1,private:true},rollid);
 const reroll=await event(a,'board-roll',{sides:20,count:3,modifier:1,private:true},rollid);assert.equal(roll.ack.ok,true);assert.equal(reroll.snapshot.events.filter(e=>e.event==='board-roll').length,1);
 assert.equal((await poll(b)).events.filter(e=>e.event==='board-roll').length,0);
 await event(a,'board-roll',{sides:20,count:1,modifier:2,private:false});assert.equal((await poll(b)).events.filter(e=>e.event==='board-roll').length,1);
 assert((await event(a,'board-roll',{sides:20,count:2,mode:'advantage',modifier:0})).ack.error);
 assert((await event(a,'board-roll',{sides:8,count:1,mode:'disadvantage',modifier:2})).ack.ok);const pairBoard=(await poll(b)).events.filter(e=>e.event==='board-roll').at(-1).data;assert.equal(pairBoard.dice[0],Math.min(...pairBoard.rolls));assert.equal(pairBoard.total,pairBoard.dice[0]+2);
 const enter=await event(b,'board-enter',{});assert.equal(enter.ack.ok,true);
 let current=enter.snapshot.explorers.find(e=>e.id===bid);const market=enter.snapshot.board.objects.find(o=>o.label==='Market');
 async function bwalk(x,y,facing){const r=await event(b,'board-walk',{x,y,facing});assert(r.ack.ok,JSON.stringify(r.ack));current=r.snapshot.explorers.find(e=>e.id===bid)}
 async function goBoard(x,y){while(Math.abs(current.x-x)>.002){let delta=Math.max(-.04,Math.min(.04,x-current.x));await bwalk(current.x+delta,current.y,delta>0?'right':'left')}while(Math.abs(current.y-y)>.002){let delta=Math.max(-.04,Math.min(.04,y-current.y));await bwalk(current.x,current.y+delta,delta>0?'down':'up')}}
 assert((await event(b,'board-door',{id:market.id})).ack.error);
 await goBoard(.3,.39);
 const inside=await event(b,'board-door',{id:market.id});assert.equal(inside.ack.ok,true);current=inside.snapshot.explorers.find(e=>e.id===bid);assert.equal(current.inside,market.id);
 await goBoard(.5,.29);
 const npc=await event(b,'board-npc',{});assert(npc.ack.options.some(o=>o.id==='buy-ration'));
 assert((await event(b,'board-service',{id:'buy-ration',expectedSite:'old-building'})).ack.error.includes('left this merchant'));assert((await event(b,'board-service',{id:'buy-ration',quotedUnitPrice:999})).ack.error.includes('Prices changed'));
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
 // Private preparation. Set an isolated fixture position for both avatars; physical travel is tested below.
 const checklist={name:'Ruined temple',terrain:'map',difficulty:7,enemies:[{name:'Private Sentinel',preset:'guardian',hp:28,ac:14,attack:5,damage:3,die:8,range:5,speed:25}]};
 assert((await event(b,'encounter',{action:'save',data:checklist})).ack.error);
 const prepared=await event(a,'encounter',{action:'save',data:checklist});assert(prepared.ack.ok);
 assert.equal(prepared.snapshot.board.encounter.draft.enemies[0].name,'Private Sentinel');
 assert(!(await poll(b)).board.encounter.draft);assert(!JSON.stringify(await poll(b)).includes('Private Sentinel'));
 assert((await event(a,'encounter',{action:'queue',data:{draftId:'wrong'}})).ack.error);
 const sandboxPosition=(pid,props)=>{
  const row=db.prepare('SELECT payload FROM dnd_campaign_state WHERE campaign_id=?').get(ca),data=JSON.parse(row.payload);
  const target=data.players[pid],previous={x:target.x,y:target.y,zone:target.zone};
  Object.assign(target,props);db.prepare('UPDATE dnd_campaign_state SET payload=?,version=version+1 WHERE campaign_id=?').run(JSON.stringify(data),ca);
  return previous
 };
 const bLocation=(await poll(b)).profile,oldALocation=sandboxPosition(aid,{x:bLocation.x,y:bLocation.y,zone:bLocation.zone});
 const shelf={...checklist,name:'Library-only encounter',notes:'Library secret',rewards:{xp:120,gold:7,loot:false}};
 assert((await event(b,'encounter',{action:'library-add',data:shelf})).ack.error);
 const savedShelf=await event(a,'encounter',{action:'library-add',data:shelf});assert(savedShelf.ack.ok);const shelfId=savedShelf.snapshot.board.encounter.library[0].id;
 assert(!JSON.stringify(await poll(b)).includes('Library-only encounter'));assert.equal((await poll(c)).board.encounter.library.length,0);
 assert((await event(b,'encounter',{action:'library-read',data:{id:shelfId}})).ack.error);
 assert.deepEqual((await event(a,'encounter',{action:'library-read',data:{id:shelfId}})).ack.libraryDraft.rewards,shelf.rewards);
 assert.equal((await poll(a)).board.encounter.draft.id,prepared.snapshot.board.encounter.draft.id);
 assert((await event(a,'encounter',{action:'library-remove',data:{id:shelfId}})).ack.error);
 assert((await event(a,'encounter',{action:'library-remove',data:{id:shelfId,confirm:'REMOVE'}})).ack.ok);
 const queued=await event(a,'encounter',{action:'queue',data:{draftId:prepared.snapshot.board.encounter.draft.id}});assert(queued.ack.ok);
 const enc=queued.snapshot.board.encounter.id;assert.equal((await poll(b)).board.encounter.phase,'joining');assert.equal((await poll(c)).board.encounter.phase,'idle');
 assert((await event(b,'encounter',{action:'begin',data:{id:enc}})).ack.error);
 assert((await event(a,'encounter',{action:'begin',data:{id:enc}})).ack.error);
 assert((await event(a,'board-update',{action:'clear'})).ack.error);
 const joinTwo=await Promise.all([event(b,'encounter',{action:'join',data:{id:enc}}),event(b,'encounter',{action:'join',data:{id:enc}})]);assert(joinTwo.every(x=>x.ack.error));assert.equal((await poll(a)).board.encounter.count,1);
 const begin=await event(a,'encounter',{action:'begin',data:{id:enc,tuning:checklist}});assert(begin.ack.ok,JSON.stringify(begin.ack));
 assert.equal(begin.snapshot.board.round,1);assert.equal(begin.snapshot.board.encounter.phase,'active');assert(begin.snapshot.board.objects.some(o=>o.id==='marker_a'));const enemy=begin.snapshot.board.objects.find(o=>o.label==='Private Sentinel');assert.equal(enemy.hp,28);assert.equal(enemy.attackBonus,5);assert.equal(enemy.enemyPreset,'guardian');assert.equal((await poll(b)).board.objects.find(o=>o.id===enemy.id).enemyPreset,'guardian');
 assert((await poll(b)).board.encounter.joined);assert((await event(a,'encounter',{action:'begin',data:{id:enc}})).ack.error);
 assert((await event(a,'board-update',{action:'turn-step',step:'reset'})).ack.error);
 const ownToken=begin.snapshot.board.objects.find(o=>o.type==='token'&&o.ownerId===bid),overworldHealth=(await poll(b)).profile.hp;
 assert(ownToken);for(let i=0;i<3&&(await poll(a)).board.activeTurn!==ownToken.id;i++)assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok);
 assert.equal((await poll(a)).board.activeTurn,ownToken.id);
 const intentBefore=await poll(a),wrongSequence=intentBefore.board.turnSequence-1;
 for(const [action,data] of [['board-attack',{attackerId:ownToken.id,targetId:enemy.id}],['board-action',{id:ownToken.id,action:'dash'}],['board-death-save',{id:ownToken.id}],['board-first-aid',{id:ownToken.id,targetId:ownToken.id}],['board-grapple-escape',{id:ownToken.id}]]){
  assert.match((await event(a,action,{...data,sequence:wrongSequence,encounterId:enc})).ack.error,/turn has already changed/);
 }
 assert.match((await event(a,'board-attack',{attackerId:ownToken.id,targetId:enemy.id,sequence:intentBefore.board.turnSequence,encounterId:'previous-encounter'})).ack.error,/encounter has already changed/);
 const intentAfter=await poll(a);assert.equal(intentAfter.board.activeTurn,intentBefore.board.activeTurn);assert.equal(intentAfter.board.turnSequence,intentBefore.board.turnSequence);assert.deepEqual(intentAfter.board.objects,intentBefore.board.objects);assert.equal(intentAfter.board.pendingDamage,intentBefore.board.pendingDamage);
 console.log('PASS: delayed tactical actions from prior turns or encounters are rejected without rolls, damage or token mutation.');
 // Real encounter attacks roll to hit, then wait for a separate explicit damage command.
 const originalAttackRandom=crypto.getRandomValues;let manualHit;
 try{crypto.getRandomValues=v=>{v.fill(19);return v};manualHit=await event(b,'board-attack',{attackerId:ownToken.id,targetId:enemy.id});}finally{crypto.getRandomValues=originalAttackRandom}
 assert(manualHit.ack.ok,JSON.stringify(manualHit.ack));
 const pendingAttack=manualHit.snapshot.board.pendingDamage;
 assert(pendingAttack);assert.equal(manualHit.snapshot.board.objects.find(o=>o.id===enemy.id).hp,enemy.hp);
 assert(manualHit.snapshot.events.some(e=>e.event==='board-attack-result'&&e.data.awaitingDamage&&e.data.critical&&e.data.eventSeq&&e.data.encounterId===enc&&e.data.damageRollId===pendingAttack.id));
 assert.equal((await poll(a)).board.pendingDamage.id,pendingAttack.id);assert.equal((await poll(c)).board.pendingDamage,null);
 assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.error);
 assert((await event(b,'board-end-turn',{id:ownToken.id,sequence:manualHit.snapshot.board.turnSequence})).ack.error);
 assert((await event(c,'board-damage',{id:pendingAttack.id})).ack.error);
 assert((await event(b,'board-damage',{id:'stale'})).ack.error);
 await new Promise(resolve=>setTimeout(resolve,850));
 const damages=await Promise.all([event(b,'board-damage',{id:pendingAttack.id}),event(a,'board-damage',{id:pendingAttack.id})]);
 assert.equal(damages.filter(x=>x.ack.ok).length,1);
 const damageEvent=damages.find(x=>x.ack.ok).snapshot.events.find(e=>e.event==='board-damage-result');
 assert(damageEvent.data.critical&&damageEvent.data.damageDice.length>=2&&damageEvent.data.eventSeq);assert.equal(damageEvent.data.damageRollId,pendingAttack.id);
 assert.equal((await poll(a)).board.objects.find(o=>o.id===enemy.id).hp,Math.max(0,enemy.hp-damageEvent.data.damage));
 assert.equal((await poll(b)).board.pendingDamage,null);
 console.log('PASS: one manual attack die followed by separate damage click, persistent pending state, no early HP change, concurrent resolution exactly once.');
 const healthRequest={action:'token-stats',id:ownToken.id,hp:0,maxHp:ownToken.maxHp,ac:ownToken.ac,speed:ownToken.speed,condition:'None'};
 assert((await event(a,'board-update',healthRequest)).ack.ok);
 assert.equal((await poll(b)).board.objects.find(o=>o.id===ownToken.id).deathStatus,'dying');
 assert((await event(c,'board-death-save',{id:ownToken.id})).ack.error);
 const rolledDeath=(await event(b,'board-death-save',{id:ownToken.id})).ack;assert(rolledDeath.face>=1&&rolledDeath.face<=20);
 assert((await event(b,'board-death-save',{id:ownToken.id})).ack.error);
 assert((await poll(a)).events.some(e=>e.event==='death-save-result'&&e.data.id===ownToken.id));
 assert.equal((await poll(b)).profile.hp,rolledDeath.face===20?1:0);
 assert((await event(b,'maim-action',{action:'skip'})).ack.profile);
 assert((await event(a,'board-update',{...healthRequest,hp:ownToken.hp})).ack.ok);
 assert.equal((await poll(b)).board.objects.find(o=>o.id===ownToken.id).deathStatus,undefined);
 // Deterministic dice results in this local fixture only; no real campaign secrets or data.
 assert.equal((await event(a,'dm-maim',{action:'load'})).ack.table.sides,20);
 assert((await event(b,'dm-maim',{action:'save',table:{enabled:true,sides:20}})).ack.error);
 assert((await event(b,'maim-action',{action:'roll'})).ack.error);
 const d20=await event(a,'dm-maim',{action:'save',table:{enabled:true,sides:20}});assert(d20.ack.message);
 assert((await event(a,'board-update',healthRequest)).ack.ok);
 const dropId=(await poll(b)).profile.maim.pendingId;assert(dropId);
 assert((await event(a,'board-update',healthRequest)).ack.ok);assert.equal((await poll(b)).profile.maim.pendingId,dropId);
 const originalRandom=crypto.getRandomValues;
 const rollFixture=async(face,fn)=>{crypto.getRandomValues=v=>{v.fill(face-1);return v};try{return await fn()}finally{crypto.getRandomValues=originalRandom}};
 const advanceToDying=async()=>{for(let i=0;i<4;i++){const state=(await poll(a)).board;if(state.activeTurn===ownToken.id&&state.round>activeRound)return;assert((await event(a,'board-update',{action:'turn-step',step:'next'})).ack.ok)}};
 let activeRound=(await poll(a)).board.round;await advanceToDying();
 const fails=await rollFixture(1,()=>event(b,'board-death-save',{id:ownToken.id}));assert.equal(fails.ack.failures,2);assert.equal(fails.snapshot.profile.maim.pendingId,dropId);
 activeRound=(await poll(a)).board.round;await advanceToDying();
 const dead=await rollFixture(2,()=>event(b,'board-death-save',{id:ownToken.id}));assert.equal(dead.ack.status,'dead');assert.equal(dead.snapshot.profile.maim.pendingId,dropId);
 assert(!(await poll(a)).events.some(e=>e.event==='maim-prompt'));assert((await event(a,'maim-action',{action:'roll'})).ack.error);
 assert((await event(a,'dm-only-rolls',{enabled:true})).ack.enabled);
 assert((await event(b,'maim-action',{action:'roll',pendingId:dropId})).ack.error);
 assert((await event(b,'maim-action',{action:'roll',id:bid,pendingId:dropId})).ack.error);
 assert((await event(c,'maim-action',{action:'roll',id:bid,pendingId:dropId})).ack.error);
 assert((await event(a,'maim-action',{action:'roll',id:bid,pendingId:'stale'})).ack.error);
 const delegatedMaim=await rollFixture(9,()=>event(a,'maim-action',{action:'roll',id:bid,pendingId:dropId}));
 assert.equal(delegatedMaim.ack.character.maim.effects[0].name,'Lingering ache');
 assert((await event(a,'maim-action',{action:'roll',id:bid,pendingId:dropId})).ack.error);
 assert.equal((await poll(b)).profile.maim.pending,false);
 assert.equal((await event(a,'dm-only-rolls',{enabled:false})).ack.enabled,false);
 const effect={ack:{profile:delegatedMaim.ack.character},snapshot:await poll(b)};
 assert.equal(effect.snapshot.board.objects.find(o=>o.id===ownToken.id).hp,1);assert.equal(effect.snapshot.profile.hp,1);assert.equal(effect.ack.profile.maxHp,Math.max(1,Math.floor(overworldHealth*.9)));
 assert((await poll(a)).events.some(e=>e.event==='maim-result'&&e.data.face===9&&e.data.eventSeq===e.seq));assert(!(await poll(c)).events.some(e=>e.event==='maim-result'));
 assert((await event(b,'maim-action',{action:'roll'})).ack.error);
 const effectId=effect.ack.profile.maim.effects[0].id;
 assert((await event(b,'dm-maim',{action:'clear',id:bid,effectId})).ack.error);
 assert((await event(a,'dm-maim',{action:'clear',id:bid,effectId})).ack.message);assert.equal((await poll(b)).profile.maim.effects.length,0);
 assert((await event(a,'board-update',{...healthRequest,hp:ownToken.hp})).ack.ok);assert.equal((await poll(b)).profile.maxHp,overworldHealth);
 console.log('PASS: optional Maim at 0 battle HP; death saves and later death do not re-trigger; public d20 and DM removal.');
 console.log('PASS: encounter death saves, ownership/turn protection, public dice and synchronized character HP.');
 const wounded=Math.max(1,ownToken.hp-3);
 assert((await event(a,'board-update',{...healthRequest,hp:wounded})).ack.ok);
 assert.equal((await poll(b)).profile.hp,wounded);
 const reduced=await event(a,'dm-character',{id:bid,action:'health',delta:-1});assert(reduced.ack.message);
 assert.equal((await poll(b)).board.objects.find(o=>o.id===ownToken.id).hp,wounded-1);
 assert((await event(a,'dm-character',{id:bid,action:'health',delta:1})).ack.message);
 assert.equal((await poll(b)).board.objects.find(o=>o.id===ownToken.id).hp,wounded);
 const defeated=await event(a,'board-update',{action:'token-stats',id:enemy.id,hp:0,maxHp:enemy.maxHp,ac:enemy.ac,speed:enemy.speed,condition:'None'});
 assert(defeated.ack.ok);
 const report=(await poll(b)).board.encounter.report;assert(report);assert.equal(report.partial,false);
 const ownReport=report.party.find(p=>p.id===bid);assert.equal(ownReport.hits,1);assert.equal(ownReport.damage,Math.min(enemy.hp,damageEvent.data.damage));
 assert.equal((await poll(a)).board.encounter.report.party.find(p=>p.id===bid).damage,ownReport.damage);
 assert.equal((await poll(c)).board.encounter.report,undefined);
 console.log('PASS: authoritative victory contribution card, simultaneous damage counted exactly once and realm isolation.');
 assert((await event(b,'encounter',{action:'end',data:{id:enc}})).ack.error);
 assert((await event(a,'encounter',{action:'end',data:{id:enc}})).ack.ok);
 const chronicle=(await poll(b)).profile.battleChronicle;assert.equal(chronicle[0].id,enc);assert.equal(chronicle[0].damage,ownReport.damage);assert.equal(chronicle[0].hits,ownReport.hits);assert.equal(chronicle[0].claimed,false);assert.equal(chronicle[0].xp,undefined);assert(!(await poll(c)).profile.battleChronicle?.some(v=>v.id===enc));assert((await poll(a)).players.every(p=>!Object.hasOwn(p,'battleChronicle')));
 console.log('PASS persistent victory chronicle matches actual battle contributions and excludes other realms/public profiles.');
 assert.equal((await poll(b)).profile.hp,wounded);
 assert((await event(a,'dm-character',{id:bid,action:'health',delta:3})).ack.message);
 console.log('PASS: actual encounter damage and healing synchronize both directions and persist after ending. Generic map HP is independent.');
 sandboxPosition(aid,oldALocation);
 assert.equal((await poll(b)).board.encounter.phase,'idle');assert.equal((await poll(a)).board.round,0);assert((await poll(a)).board.objects.some(o=>o.id==='marker_a'));
 // Static content validation must not bypass authentication/campaign gates.
 const staticAsset=await req('/vendor/phaser.esm.js',{cookie:b});assert.equal(staticAsset.status,200);const etag=staticAsset.headers.get('etag');assert(/^"[a-f0-9]{64}"$/.test(etag));assert(staticAsset.headers.get('cache-control').includes('private'));assert.equal(staticAsset.headers.get('vary'),'Cookie');
 const conditional=async(cookie,tag)=>worker.fetch(new Request(origin+'/vendor/phaser.esm.js',{headers:{...(cookie?{cookie}:{}),'If-None-Match':tag}}),env);
 assert.equal((await conditional(b,etag)).status,304);assert.equal((await conditional(b,'W/'+etag)).status,304);assert.equal((await conditional(null,etag)).status,401);assert.equal((await conditional(b,'"oldetag"')).status,200);
 assert((await req('/play',{cookie:b})).headers.get('cache-control').includes('no-store'));assert((await req('/api/poll',{cookie:b})).headers.get('cache-control').includes('no-store'));
 console.log('PASS: authenticated static asset revalidation, no leakage after sign-out, private dynamic content still no-store.');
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
 const inspectedResult=await event(hostAgain,'dm-character-sheet',{id:late.ack.id}),inspected=inspectedResult.ack.character;assert.equal(inspectedResult.ack.revision,inspectedResult.snapshot.board.partyRoster.find(p=>p.id===late.ack.id).inspectionRevision);assert.equal((await poll(d)).board.partyRoster,undefined);assert(!(await poll(c)).board.partyRoster.some(p=>p.id===late.ack.id));
 assert.deepEqual(inspected.abilities,assigned);assert.equal(inspected.name,'Late Scout');
 const beforeHP=inspected.maxHp,scores={...inspected.abilities,CON:20,WIS:20};
 assert((await event(d,'dm-character',{id:late.ack.id,action:'abilities',scores})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:late.ack.id,action:'abilities',scores:{...scores,CON:21}})).ack.error);
 const changedResult=await event(hostAgain,'dm-character',{id:late.ack.id,action:'abilities',scores,expectedScores:inspected.abilities}),changed=changedResult.ack.character;assert.notEqual(changedResult.ack.revision,inspectedResult.ack.revision);assert.equal(changedResult.ack.revision,changedResult.snapshot.board.partyRoster.find(p=>p.id===late.ack.id).inspectionRevision);
 assert.deepEqual(changed.abilities,scores);assert(changed.maxHp>=beforeHP);assert.deepEqual((await poll(d)).profile.abilities,scores);
 assert.match((await event(hostAgain,'dm-character',{id:late.ack.id,action:'abilities',scores:inspected.abilities,expectedScores:inspected.abilities})).ack.error,/Ability scores changed/);assert.deepEqual((await poll(d)).profile.abilities,scores);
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
 const delegateRequest=(await event(hostAgain,'dm-request-check',{id:late.ack.id,kind:'skill',skill:'Stealth',mode:'disadvantage',dc:19,showDC:false})).ack.request;
 assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===late.ack.id).pendingCheck.dc,19);
 assert.equal((await poll(d)).pendingCheck.dc,undefined);assert.equal((await poll(d)).board.partyRoster,undefined);
 assert((await event(hostAgain,'dm-request-check',{id:late.ack.id,ability:'STR'})).ack.error);
 assert((await event(d,'dm-fulfill-check',{id:late.ack.id,requestId:delegateRequest.id})).ack.error);
 assert((await event(c,'dm-fulfill-check',{id:late.ack.id,requestId:delegateRequest.id})).ack.error);
 assert((await event(hostAgain,'dm-cancel-check',{id:late.ack.id,requestId:'stale'})).ack.error);
 assert((await event(hostAgain,'dm-fulfill-check',{id:late.ack.id,requestId:'stale'})).ack.error);
 now+=1300;
 const delegated=(await event(hostAgain,'dm-fulfill-check',{id:late.ack.id,requestId:delegateRequest.id})).ack.roll;
 assert.equal(delegated.face,Math.min(...delegated.rolls));assert.equal((await poll(d)).pendingCheck,null);
 assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===late.ack.id).pendingCheck,null);
 assert((await event(d,'accept-check-request',{id:delegateRequest.id})).ack.error);
 assert((await event(hostAgain,'dm-fulfill-check',{id:late.ack.id,requestId:delegateRequest.id})).ack.error);
 const delegatedPublic=(await poll(d)).events.filter(e=>e.event==='check-result').at(-1).data;
 assert.equal(delegatedPublic.name,'DM for Late Scout');assert.equal(delegatedPublic.dc,undefined);
 const delegatedPrivate=(await poll(hostAgain)).events.filter(e=>e.event==='check-request-outcome').at(-1).data;
 assert.equal(delegatedPrivate.delegated,true);assert.equal(delegatedPrivate.dc,19);
 now+=1300;
 const revealed=(await event(hostAgain,'dm-request-check',{id:late.ack.id,kind:'save',ability:'CON',dc:15,showDC:true})).ack.request;assert.equal((await poll(d)).pendingCheck.dc,15);assert((await event(hostAgain,'dm-cancel-check',{id:late.ack.id})).ack.message);assert.equal((await poll(d)).pendingCheck,null);assert((await event(d,'accept-check-request',{id:revealed.id})).ack.error);
 
 assert((await event(d,'dm-roll-for',{id:late.ack.id,sides:20})).ack.error);
 assert((await event(c,'dm-roll-for',{id:late.ack.id,sides:20})).ack.error);
 assert((await event(hostAgain,'dm-roll-for',{id:late.ack.id,sides:12})).ack.ok);
 const delegateRoll=(await poll(d)).events.filter(e=>e.event==='world-dice-result').at(-1).data;assert.equal(delegateRoll.name,'DM for Late Scout');assert.equal(delegateRoll.sides,12);
 now+=1100;assert((await event(hostAgain,'dm-roll-for',{id:late.ack.id,abilityId:granted.id})).ack.ok);
 assert.equal((await poll(d)).events.filter(e=>e.event==='ability-dice-result').at(-1).data.character,'DM for Late Scout');

 // A campaign-wide lock is independent of each player's existing restrictions.
 assert((await event(d,'dm-only-rolls',{enabled:true})).ack.error);
 assert((await event(hostAgain,'dm-only-rolls',{enabled:'true'})).ack.error);
 assert.equal((await event(hostAgain,'dm-only-rolls',{enabled:true})).ack.enabled,true);
 assert.equal((await poll(d)).board.dmOnlyRolls,true);assert.equal((await poll(b2)).board.dmOnlyRolls,true);assert.equal((await poll(c)).board.dmOnlyRolls,false);
 for(const [name,payload] of [['world-dice',{sides:20}],['roll-check',{ability:'WIS'}],['ability-dice',{abilityId:granted.id}],['board-attack',{}],['board-death-save',{}],['board-first-aid',{}],['rest-spend',{}],['maim-action',{action:'roll'}],['building-service',{id:'regional:activity'}]])assert.match((await event(d,name,payload)).ack.error,/DM-only rolls/);
 now+=1300;assert((await event(hostAgain,'dm-roll-for',{id:late.ack.id,sides:20})).ack.ok);
 now+=1300;assert((await event(hostAgain,'dm-roll-check',{id:late.ack.id,ability:'DEX'})).ack.roll);
 const invited=(await event(hostAgain,'dm-request-check',{id:late.ack.id,kind:'ability',ability:'DEX'})).ack.request;
 now+=1300;assert((await event(d,'accept-check-request',{id:invited.id})).ack.roll);
 const raceRequest=(await event(hostAgain,'dm-request-check',{id:late.ack.id,ability:'WIS',dc:12,showDC:true})).ack.request;
 now+=1300;const race=await Promise.all([event(hostAgain,'dm-fulfill-check',{id:late.ack.id,requestId:raceRequest.id}),event(d,'accept-check-request',{id:raceRequest.id})]);
 assert.equal(race.filter(x=>x.ack.roll).length,1);assert.equal((await poll(d)).pendingCheck,null);
 assert.equal((await event(hostAgain,'dm-only-rolls',{enabled:false})).ack.enabled,false);
 assert.equal((await poll(b2)).board.dmOnlyRolls,false);assert.equal((await poll(d)).profile.diceLocked,true);
 now+=1300;assert((await event(b2,'world-dice',{sides:20})).ack.ok);
 console.log('PASS: campaign-wide DM-only rolls, player and campaign isolation, directed checks and DM delegate allowed, individual locks preserved.');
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
 // Only players physically at an overridden site receive the settings.
 const storm={...environment,weather:'storm',intensity:95,ambient:'wind'},siteId='emberhaven';
 const oldEnvPos=sandboxPosition(bid,{zone:siteId});const oldHostEnv=sandboxPosition(aid,{zone:'trail:0'});
 assert((await event(b2,'dm-environment',{...storm,siteId})).ack.error);
 assert((await event(hostAgain,'dm-environment',{...storm,siteId:'not-a-location'})).ack.error);
 const scopedEnv=await event(hostAgain,'dm-environment',{...storm,siteId});
 assert.deepEqual(scopedEnv.ack.environment,environment);assert.deepEqual(scopedEnv.ack.environmentEditor.overrides[siteId],storm);
 assert.deepEqual((await poll(b2)).board.environment,storm);assert.equal((await poll(b2)).board.environmentEditor,undefined);assert.equal((await poll(c)).board.environment.weather,'auto');
 sandboxPosition(bid,{zone:'trail:0'});assert.deepEqual((await poll(b2)).board.environment,environment);
 sandboxPosition(bid,{zone:siteId});assert((await event(hostAgain,'dm-environment',{siteId,action:'clear'})).ack.message);assert.deepEqual((await poll(b2)).board.environment,environment);
 sandboxPosition(bid,oldEnvPos);sandboxPosition(aid,oldHostEnv);
 console.log('PASS: location override exact physical location, DM-only, no outsider leakage, clear reverts campaign defaults.');
 // Campaign-wide suspense flag is host-only and accompanies each authoritative roll.
 assert((await event(b2,'dm-suspenseful-dice',{enabled:true})).ack.error);
 assert((await event(hostAgain,'dm-suspenseful-dice',{enabled:true})).ack.enabled);
 assert((await poll(b2)).board.suspensefulDice);assert.equal((await poll(c)).board.suspensefulDice,false);
 // Any character can roll server-authoritative public dice, campaign-scoped and rate-limited.
 const rolled=await event(b2,'world-dice',{sides:37,result:9999,mode:'advantage',rolls:[9999,9999]});assert(rolled.ack.ok);const publicRoll=(await poll(hostAgain)).events.filter(e=>e.event==='world-dice-result').at(-1);assert.equal(publicRoll.data.sides,37);assert.equal(publicRoll.data.suspenseful,true);assert(publicRoll.data.result>=1&&publicRoll.data.result<=37);assert.equal(publicRoll.data.name,'Bela');assert.equal(publicRoll.data.rolls.length,2);assert.equal(publicRoll.data.result,Math.max(...publicRoll.data.rolls));assert(!(await poll(c)).events.some(e=>e.event==='world-dice-result'));
 assert((await event(b2,'world-dice',{sides:1001})).ack.error);assert((await event(b2,'world-dice',{sides:20})).ack.error);
 // A DM adjudicates the recorded result rather than rerolling it.
 const rid=publicRoll.data.rollId;assert(Number.isSafeInteger(rid));assert(!(await poll(b2)).board.rollRulings);
 assert((await poll(hostAgain)).board.rollRulings.some(r=>r.rollId===rid&&r.total===publicRoll.data.result));
 assert((await event(b2,'dm-roll-ruling',{rollId:rid,outcome:'success'})).ack.error);
 assert((await event(c,'dm-roll-ruling',{rollId:rid,outcome:'success'})).ack.error);
 assert((await event(hostAgain,'dm-roll-ruling',{rollId:rid,outcome:'maybe'})).ack.error);
 assert((await event(hostAgain,'dm-roll-ruling',{rollId:rid,outcome:'success'})).ack.ok);
 assert((await event(hostAgain,'dm-roll-ruling',{rollId:rid,outcome:'success'})).ack.ok);
 const ruling=(await poll(b2)).events.filter(e=>e.event==='roll-ruling-result'&&e.data.rollId===rid);assert.equal(ruling.length,1);assert.equal(ruling[0].data.total,publicRoll.data.result);assert.equal(ruling[0].data.outcome,'success');
 assert((await event(hostAgain,'dm-roll-ruling',{rollId:rid,outcome:'failure'})).ack.ok);assert.equal((await poll(b2)).events.filter(e=>e.event==='roll-ruling-result'&&e.data.rollId===rid).at(-1).data.outcome,'failure');
 assert(!(await poll(c)).events.some(e=>e.event==='roll-ruling-result'&&e.data.rollId===rid));

 assert.equal((await event(hostAgain,'dm-suspenseful-dice',{enabled:false})).ack.enabled,false);assert.equal((await poll(b2)).board.suspensefulDice,false);

 assert((await event(b2,'world-dice',{sides:20,private:true})).ack.error);
 now+=1300;assert((await event(hostAgain,'world-dice',{sides:20,private:true,mode:'bad'})).ack.error);assert((await event(hostAgain,'world-dice',{sides:20,private:true,mode:'disadvantage'})).ack.ok);
 const privateDie=(await poll(hostAgain)).events.filter(x=>x.event==='world-dice-result').at(-1);assert(privateDie.data.private);assert.equal(privateDie.data.result,Math.min(...privateDie.data.rolls));assert(!(await poll(b2)).events.some(x=>x.seq===privateDie.seq));assert(!(await poll(c)).events.some(x=>x.data?.private&&x.event==='world-dice-result'));
 assert((await event(hostAgain,'dm-roll-ruling',{rollId:privateDie.data.rollId,outcome:'failure'})).ack.ok);
 assert((await poll(hostAgain)).events.some(e=>e.event==='roll-ruling-result'&&e.data.rollId===privateDie.data.rollId&&e.data.private));
 assert(!(await poll(b2)).events.some(e=>e.event==='roll-ruling-result'&&e.data.rollId===privateDie.data.rollId));
 console.log('PASS: DM-only success/failure rulings are durable, retain server rolls, idempotent, campaign scoped, private when original roll was private.');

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
 const absent=await poll(b2);assert(!absent.players.some(p=>p.id===aid));assert(!absent.giftRecipients.some(p=>p.id===aid));assert(!absent.board.objects.some(o=>o.id==='host_ghost_token'));assert(!absent.events.some(e=>e.data.id===aid));
 now+=1500;assert((await event(hostAgain,'world-dice',{sides:20})).ack.ok);const visibleRoll=(await poll(b2)).events.filter(e=>e.event==='world-dice-result').at(-1);assert.equal(visibleRoll.data.name,'Dungeon Master');assert.equal(visibleRoll.data.id,null);assert((await event(hostAgain,'chat','Ghost speaks')).ack.error);
 now+=1500;assert((await event(hostAgain,'world-dice',{sides:12,mode:'disadvantage',private:true})).ack.ok);
 const ghostPrivate=(await poll(hostAgain)).events.filter(e=>e.event==='world-dice-result').at(-1);
 assert(ghostPrivate.data.private);assert.equal(ghostPrivate.data.name,'Dungeon Master');assert.equal(ghostPrivate.data.result,Math.min(...ghostPrivate.data.rolls));assert(!(await poll(b2)).events.some(e=>e.seq===ghostPrivate.seq));assert(!(await poll(c)).events.some(e=>e.event==='world-dice-result'&&e.data.rollId===ghostPrivate.data.rollId&&e.data.name==='Dungeon Master'));
 now+=1500;assert((await event(hostAgain,'world-dice',{sides:8,mode:'advantage',private:false})).ack.ok);
 const ghostPublic=(await poll(b2)).events.filter(e=>e.event==='world-dice-result').at(-1);assert.equal(ghostPublic.data.name,'Dungeon Master');assert.equal(ghostPublic.data.id,null);assert.equal(ghostPublic.data.private,false);assert.equal(ghostPublic.data.result,Math.max(...ghostPublic.data.rolls));assert(!(await poll(b2)).board.rollRulings);
 console.log('PASS: ghost DM can switch between public advantage and private disadvantage without exposing identity, rolls or rulings to unauthorized members.');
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
 const triggerHp=(await poll(b2)).profile.hp;assert(triggerHp>0);
 const lastTrap=(await sceneCall(hostAgain,'save',{trigger:{kind:'trap',name:'Closing gate',message:'The gate drops.',scope:'player',damage:Math.min(triggerHp,30),once:false}})).ack.triggers.at(-1);
 await sceneCall(hostAgain,'fire',{id:lastTrap.id,playerId:bid,confirm:true});
 const afterTrap=(await poll(b2)).profile;assert.equal(afterTrap.hp,0);assert(afterTrap.maim.pendingId);
 assert.equal((await poll(d)).profile.maim.pending,false);
 await sceneCall(hostAgain,'fire',{id:lastTrap.id,playerId:bid,confirm:true});
 const healthAdjust=delta=>event(hostAgain,'dm-character',{action:'health',id:bid,delta});
 assert((await healthAdjust(1)).ack.character.hp===1);
 assert.equal((await healthAdjust(-1)).ack.character.maim.pendingId,afterTrap.maim.pendingId);
 const skipped=await event(b2,'maim-action',{action:'skip',pendingId:afterTrap.maim.pendingId});const nextDrop=skipped.ack.profile.maim.pendingId;assert(nextDrop&&nextDrop!==afterTrap.maim.pendingId);
 assert((await event(b2,'maim-action',{action:'skip',pendingId:afterTrap.maim.pendingId})).ack.error);
 const secondSkip=await event(b2,'maim-action',{action:'skip',pendingId:nextDrop});assert(!secondSkip.ack.profile.maim.pending);
 await healthAdjust(triggerHp);
 console.log('PASS: traps and DM overworld damage trigger private Maim at 0 HP; no duplicate at 0; healed second drop queues; stale choice rejected.');
 const windScene=(await sceneCall(hostAgain,'save',{trigger:{kind:'weather',name:'Snowfall',message:'Snow drifts down.',weather:'snow',intensity:40}})).ack.triggers.at(-1);
 assert((await sceneCall(hostAgain,'fire',{id:windScene.id,confirm:true})).ack.message);
 assert.equal((await poll(b2)).board.environment.weather,'snow');assert.equal((await poll(b2)).board.environment.time,'night');assert.equal((await poll(c)).board.environment.weather,'auto');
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
 const previewRestore=(await event(hostAgain,'dm-snapshot',{action:'preview',data:{id:savedSession.id}})).ack.preview;assert(previewRestore.stamp);assert.equal(previewRestore.diff.board.removed,1);assert(previewRestore.diff.environment.some(e=>e.key==='weather'&&e.before==='mist'&&e.after==='snow'));assert.equal(previewRestore.diff.locations.removed,1);
 assert((await event(hostAgain,'board-update',{action:'notes',notes:'Changed after preview'})).ack.ok);
 assert.match((await event(hostAgain,'dm-snapshot',{action:'restore',data:{id:savedSession.id,confirm:'RESTORE',stamp:previewRestore.stamp}})).ack.error,/Preview restore again/);
 assert((await poll(hostAgain)).board.objects.some(o=>o.id==='later_scene'));
 const confirmedPreview=(await event(hostAgain,'dm-snapshot',{action:'preview',data:{id:savedSession.id}})).ack.preview;
 const restore=await event(hostAgain,'dm-snapshot',{action:'restore',data:{id:savedSession.id,confirm:'RESTORE',stamp:confirmedPreview.stamp}});assert(restore.ack.restored.board);assert(restore.ack.snapshots.some(s=>s.rollback));
 const preserved=(await poll(b2));assert.equal(preserved.profile.hp,liveHp);assert.equal(preserved.profile.gold,initial.gold);assert.deepEqual(preserved.profile.inventory,initial.inventory);assert.equal(preserved.profile.zone,initial.zone);assert.equal(preserved.locations.verdant,undefined);assert.equal(preserved.board.environment.weather,'snow');assert(!(await poll(hostAgain)).board.objects.some(o=>o.id==='later_scene'));assert.deepEqual((await poll(hostAgain)).board.objects.map(o=>o.id).sort(),originalMap.sort());
 const backup=restore.ack.snapshots.find(s=>s.rollback);const backupPreview=(await event(hostAgain,'dm-snapshot',{action:'preview',data:{id:backup.id}})).ack.preview;assert((await event(hostAgain,'dm-snapshot',{action:'restore',data:{id:backup.id,confirm:'RESTORE',stamp:backupPreview.stamp}})).ack.restored);
 assert.equal((await poll(b2)).locations.verdant,'Later name');assert((await poll(hostAgain)).board.objects.some(o=>o.id==='later_scene'));assert.equal((await poll(b2)).profile.hp,liveHp);
 // Private import drafts must not replace the published realm or shared board.
 const pdfOutline=new TextEncoder().encode('%PDF-1.4\n1 0 obj\n<< /Length 110 >>\nstream\nBT (World: Hollow Coast) Tj (Zone: Harbor | coast) Tj (Building: Gull Inn | inn) Tj ET\nendstream\nendobj\n%%EOF');
 const parsePdf=async cookie=>worker.fetch(new Request(origin+'/api/world-draft/pdf',{method:'POST',headers:{origin,cookie,'content-type':'application/pdf','X-DND-Realm':ca},body:pdfOutline}),env);
 assert.equal((await parsePdf(b2)).status,403);const imported=await (await parsePdf(hostAgain)).json();assert.equal(imported.outline.zones[0].buildings[0].name,'Gull Inn');
 const boardBeforeDraft=(await poll(hostAgain)).board.objects.map(o=>o.id);
 assert((await event(b2,'dm-world-draft',{action:'load'})).ack.error);
 const savedDraft=(await event(hostAgain,'dm-world-draft',{action:'save',source:imported.source+'\nZone: Pine Trail | pine\nPortal: Harbor'})).ack.draft;assert.equal(savedDraft.zones.length,2);const zoneId=savedDraft.zones[0].id;
 const mapDraft=(await event(hostAgain,'dm-world-draft-map',{zoneId,image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nt0AAAAASUVORK5CYII=',buildings:[{x:.1,y:.2,x2:.3,y2:.4,label:'Gull Inn'}],blocks:[{x:.76,y:.74,x2:.93,y2:.9}]})).ack.draft;assert(mapDraft.zones[0].map.mapId);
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
 const scenePlaces=(await sceneCall(hostAgain,'list',{})).ack.locations;
 assert(scenePlaces.some(z=>z.id==='custom:'+z0.id+':'+inn.id));
 assert((await sceneCall(hostAgain,'save',{trigger:{kind:'dialogue',name:'Invalid',message:'Invalid',scope:'location',zone:'custom:unknown'}})).ack.error);
 const outdoorScene=(await sceneCall(hostAgain,'save',{trigger:{kind:'dialogue',name:'Custom shoreline cue',message:'The lanterns shimmer.',scope:'location',zone:'custom:'+z0.id,tone:'mystery',duration:10}})).ack.triggers.at(-1);
 assert((await sceneCall(hostAgain,'fire',{id:outdoorScene.id,confirm:true})).ack.message);
 assert((await poll(b2)).events.some(e=>e.event==='scene-cue'&&e.data.name==='Custom shoreline cue'&&e.data.tone==='mystery'&&e.data.duration===10));
 assert(!JSON.stringify(await poll(d)).includes('The lanterns shimmer.'));
 assert(!JSON.stringify(await poll(c)).includes('The lanterns shimmer.'));
 const roomScene=(await sceneCall(hostAgain,'save',{trigger:{kind:'dialogue',name:'Custom inn cue',message:'The fireplace secret.',scope:'location',zone:'custom:'+z0.id+':'+inn.id,tone:'silent',duration:14}})).ack.triggers.at(-1);
 assert((await sceneCall(hostAgain,'fire',{id:roomScene.id,confirm:true})).ack.error);

 let my=entered;
 async function customWalk(target,room=null,cookie=b2){
  let walker=cookie===b2?my:(await poll(cookie)).customWorld.me;const z=layout.zones.find(z=>z.id===walker.zone),size=65,pt=i=>({x:(i%size+.5)/size,y:(Math.floor(i/size)+.5)/size}),can=p=>room?roomWalk(room,p.x,p.y):canWalkZone(z,p.x,p.y),clear=(a,b)=>room?roomPath(room,a,b):clearWorldPath(z,a,b);
  const start=Array.from({length:size*size},(_,i)=>i).filter(i=>can(pt(i))&&clear(walker,pt(i))).sort((a,b)=>Math.hypot(pt(a).x-walker.x,pt(a).y-walker.y)-Math.hypot(pt(b).x-walker.x,pt(b).y-walker.y))[0],prev=new Map([[start,null]]),queue=[start];let end;
  for(let i=0;i<queue.length;i++){const k=queue[i],a=pt(k);if(Math.hypot(a.x-target.x,a.y-target.y)<.027&&clear(a,target)){end=k;break}for(const j of [k%size?k-1:-1,k%size<size-1?k+1:-1,k-size,k+size])if(j>=0&&j<size*size&&!prev.has(j)&&can(pt(j))&&clear(a,pt(j))){prev.set(j,k);queue.push(j)}}
  assert(end!==undefined,'custom target reachable');const route=[];for(let k=end;k!==null;k=prev.get(k))route.unshift(pt(k));route.push(target);
  for(const p of route){const ack=(await event(cookie,'custom-world-walk',{...p,zone:walker.zone,room:walker.room,facing:'down',moving:true,revision:layout.revision})).ack;assert(!ack.error,ack.error);walker=ack.explorer}if(cookie===b2)my=walker
 }
 await customWalk(inn.door);my=(await event(b2,'custom-world',{action:'door',id:inn.id,revision:layout.revision})).ack.explorer;assert.equal(my.room,inn.id);
 assert((await sceneCall(hostAgain,'fire',{id:outdoorScene.id,confirm:true})).ack.error);
 assert((await sceneCall(hostAgain,'fire',{id:roomScene.id,confirm:true})).ack.message);
 assert((await poll(b2)).events.some(e=>e.event==='scene-cue'&&e.data.name==='Custom inn cue'&&e.data.tone==='silent'&&e.data.duration===14));
 assert(!JSON.stringify(await poll(d)).includes('The fireplace secret.'));
 console.log('PASS: custom map outdoor/room scene cues, no stale original zone, validated style and targeted privacy.');

 const stash=z0.caches[0];assert(stash&&!stash.reward);assert((await event(b2,'custom-world',{action:'loot',id:stash.id,revision:layout.revision})).ack.error);
 await customWalk(inn.interior.resident,inn.interior);assert((await event(b2,'custom-world',{action:'talk',revision:layout.revision})).ack.message);
 assert((await event(b2,'custom-world',{action:'service',id:'rest',revision:layout.revision,priceMultiplier:5})).ack.error.includes('Prices changed'));
 now+=8500;const indoorRecoil=await event(b2,'chat','shit');assert(!indoorRecoil.ack.error);assert(Object.keys(indoorRecoil.snapshot.customWorld.motions).some(k=>k.startsWith('resident:')));assert.equal(Object.keys((await poll(hostAgain)).customWorld.motions).length,0);
 await customWalk(inn.interior.spawn,inn.interior);my=(await event(b2,'custom-world',{action:'door',revision:layout.revision})).ack.explorer;assert.equal(my.room,null);
 await customWalk(stash);await customWalk(stash,null,hostAgain);
 const treasureRace=await Promise.all([event(b2,'custom-world',{action:'loot',id:stash.id,revision:layout.revision}),event(hostAgain,'custom-world',{action:'loot',id:stash.id,revision:layout.revision})]);
 assert.equal(treasureRace.filter(x=>x.ack.lootId===stash.id).length,1,JSON.stringify(treasureRace.map(x=>x.ack)));
 const got=treasureRace.find(x=>x.ack.lootId===stash.id).ack;assert(got.rewards.gold>0&&got.profile.claimedLoot.includes(stash.id));
 assert((await poll(b2)).profile.realmClaimedLoot.includes(stash.id));assert((await poll(hostAgain)).profile.realmClaimedLoot.includes(stash.id));
 assert((await event(b2,'custom-world',{action:'loot',id:stash.id,revision:layout.revision})).ack.error);
 assert((await event(hostAgain,'custom-world',{action:'loot',id:stash.id,revision:layout.revision})).ack.error);
 console.log('PASS: imported shared chest simultaneous race, all members see opened, first award only.');
 assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-custom-fishrod',mode:'grant',recipients:[bid],gold:0,xp:0,items:[{key:'fishing-rod',quantity:1}],majorEncounter:false,reason:'Custom water test',confirm:'APPLY'})).ack.message);
 await customWalk({x:.73,y:.80});
 const customCast=(await event(b2,'custom-world',{action:'fishing',kind:'start',revision:layout.revision})).ack.cast;assert(customCast?.zone.startsWith('custom:'));
 assert((await poll(hostAgain)).customWorld.peers.find(p=>p.id===bid)?.fishing?.id===customCast.id);
 assert((await event(b2,'custom-world',{action:'fishing',kind:'reel',id:customCast.id,revision:layout.revision})).ack.error);
 now=customCast.biteAt+100;const customCatch=(await event(b2,'custom-world',{action:'fishing',kind:'reel',id:customCast.id,revision:layout.revision})).ack;assert(customCatch.caught&&customCatch.profile.inventory[customCatch.caught]>0);
 assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-custom-fishrod-remove',mode:'revoke',recipients:[bid],gold:0,xp:0,items:[{key:'fishing-rod',quantity:1}],majorEncounter:false,reason:'Custom water test complete',confirm:'APPLY'})).ack.message);
 console.log('PASS: fishing at reviewed imported water and custom world inventory/cast isolation.');
 await customWalk(z0.portals[0]);my=(await event(b2,'custom-world',{action:'portal',id:z0.portals[0].id,revision:layout.revision})).ack.explorer;assert.notEqual(my.zone,z0.id);
 const currentZone=layout.zones.find(z=>z.id===my.zone),witness=currentZone.npcs.find(n=>n.route.length>1);assert(witness);await customWalk({x:witness.x,y:witness.y});now+=8500;
 const recoil=await event(b2,'chat','shit');assert(!recoil.ack.error);assert(recoil.snapshot.events.some(e=>e.event==='custom-world-recoil'||e.type==='custom-world-recoil'||e.name==='custom-world-recoil'));assert(Object.keys(recoil.snapshot.customWorld.motions).length>0);assert.equal(Object.keys((await poll(hostAgain)).customWorld.motions).length,0);
 const customSaved={zone:my.zone,x:my.x,y:my.y};assert.equal((await poll(b2)).customWorld.peers.length,0);const giftAcrossWorld=await poll(hostAgain);assert(!giftAcrossWorld.players.some(p=>p.id===bid));assert(giftAcrossWorld.giftRecipients.some(p=>p.id===bid));
 const nextDraft=(await event(hostAgain,'dm-world-draft',{action:'save',source:imported.source.replace('Hollow Coast','New Coast')+'\nZone: Pine Trail | pine\nPortal: Harbor'})).ack.draft;
 const nextPreview=(await event(hostAgain,'dm-world-preview',{})).ack;assert.notEqual(nextPreview.revision,layout.revision);
 assert((await event(hostAgain,'dm-world-publish',{confirm:'PUBLISH',revision:nextPreview.revision})).ack.error.includes('return'));
 assert((await event(b2,'custom-world',{action:'leave'})).ack.ok);
 const resumed=(await event(b2,'custom-world',{action:'enter'})).ack.explorer;assert.deepEqual({zone:resumed.zone,x:resumed.x,y:resumed.y},customSaved);
 assert((await event(b2,'custom-world',{action:'leave'})).ack.ok);assert((await event(hostAgain,'custom-world',{action:'leave'})).ack.ok);
 assert.deepEqual([beforeCustom.zone,beforeCustom.x,beforeCustom.y],[(await poll(b2)).profile.zone,(await poll(b2)).profile.x,(await poll(b2)).profile.y]);
 assert.deepEqual((await poll(hostAgain)).board.objects.map(o=>o.id),boardBeforeDraft);
 console.log('PASS: published campaign world uses member-bound maps, dedicated positions, peer zones, legal room/portal traversal, stale quote and live replacement rejection.');
 // Full-world map: private draft access, generated physical trails, published asset isolation.
 const atlasSource=nextDraft.source,atlasMarkers=proposeAtlasMarkers(nextDraft.zones),atlasImage='data:image/jpeg;base64,'+(await readFile(new URL('../client/social-card.jpg',import.meta.url))).toString('base64');
 assert((await event(b2,'dm-world-atlas-map',{source:atlasSource,markers:atlasMarkers,image:atlasImage})).ack.error);
 const atlasDraft=(await event(hostAgain,'dm-world-atlas-map',{source:atlasSource,markers:atlasMarkers,image:atlasImage})).ack.draft;assert(atlasDraft.atlas.mapId);const atlasId=atlasDraft.atlas.mapId,privateAtlas='/api/world-draft/map/'+atlasId,publicAtlas='/api/custom-world/map/'+atlasId;
 assert.equal((await req(privateAtlas,{cookie:hostAgain})).status,200);assert.equal((await req(privateAtlas,{cookie:b2})).status,403);assert.equal((await req(publicAtlas,{cookie:b2})).status,404);
 const atlasPreview=(await event(hostAgain,'dm-world-preview',{})).ack;assert.equal(atlasPreview.counts.zones,3);assert.equal(atlasPreview.world.atlas.routes.length,1);
 assert((await event(hostAgain,'dm-world-publish',{confirm:'PUBLISH',revision:atlasPreview.revision})).ack.ok);assert.equal((await req(publicAtlas,{cookie:b2})).status,200);assert.equal((await req(publicAtlas,{cookie:c})).status,404);
 const importedAtlas=(await event(b2,'custom-world-layout',{})).ack.world;assert.equal(importedAtlas.atlas.mapId,atlasId);const trail=importedAtlas.zones.find(z=>z.trail);assert(trail&&trail.portals.length===2);
 assert(importedAtlas.zones.filter(z=>!z.trail).every(z=>z.portals.some(p=>p.destination===trail.id)));
 console.log('PASS: DM atlas upload, private preview, physical connector route, member-only published map and outsider denial.');
 // Party relocation in a published world is DM-only, revision-bound and safe;
 // it must not give out discovery XP or overwrite original-world coordinates.
 const teleportChoices=(await event(hostAgain,'dm-teleport-locations',{})).ack;assert.equal(teleportChoices.revision,importedAtlas.revision);
 const dest=importedAtlas.zones.find(z=>z.buildings.length),destRoom=dest.buildings[0];
 const teleRequest={zone:'custom:'+dest.id+':'+destRoom.id,scope:'all',revision:importedAtlas.revision};
 assert(teleportChoices.locations.some(z=>z.id===teleRequest.zone));assert((await event(b2,'dm-teleport-locations',{})).ack.error);
 assert((await event(b2,'dm-teleport',teleRequest)).ack.error);assert((await event(hostAgain,'dm-teleport',{...teleRequest,revision:'old'})).ack.error);assert((await event(hostAgain,'dm-teleport',{...teleRequest,zone:'custom:unknown'})).ack.error);
 const beforeTele=(await poll(b2)).profile,hostBeforeTele=(await poll(hostAgain)).profile;
 assert((await event(hostAgain,'dm-teleport',teleRequest)).ack.message);
 const afterTele=await poll(b2),hostTele=await poll(hostAgain);assert(afterTele.customWorld.me.active);assert.equal(afterTele.customWorld.me.room,destRoom.id);assert.equal(hostTele.customWorld.me.room,destRoom.id);
 assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).location,dest.name+' / '+destRoom.name);assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).locationId,'custom:'+dest.id+':'+destRoom.id);assert.equal(afterTele.board.partyRoster,undefined);
 assert(roomWalk(destRoom.interior,afterTele.customWorld.me.x,afterTele.customWorld.me.y));assert(roomWalk(destRoom.interior,hostTele.customWorld.me.x,hostTele.customWorld.me.y));assert.notDeepEqual([afterTele.customWorld.me.x,afterTele.customWorld.me.y],[hostTele.customWorld.me.x,hostTele.customWorld.me.y]);
 assert.deepEqual([beforeTele.zone,beforeTele.x,beforeTele.y,beforeTele.xp],[afterTele.profile.zone,afterTele.profile.x,afterTele.profile.y,afterTele.profile.xp]);assert.equal(hostTele.profile.xp,hostBeforeTele.xp);assert.equal((await poll(c)).customWorld,null);
 const regularEnv=afterTele.board.environment,customEnv={...regularEnv,time:'morning',light:70},localEnvRequest={...customEnv,siteId:teleRequest.zone,worldRevision:importedAtlas.revision};
 assert((await event(hostAgain,'dm-environment',{...localEnvRequest,worldRevision:'old'})).ack.error);assert((await event(b2,'dm-environment',localEnvRequest)).ack.error);
 assert.deepEqual((await event(hostAgain,'dm-environment',localEnvRequest)).ack.environment,customEnv);
 assert.deepEqual((await poll(b2)).board.environment,customEnv);assert.equal((await poll(c)).board.environment.time,'auto');
 const firstTele=afterTele.customWorld.me;assert((await event(b2,'custom-world-walk',{zone:dest.id,room:destRoom.id,revision:importedAtlas.revision,x:firstTele.x,y:firstTele.y,facing:'down'})).ack.error);
 assert((await event(b2,'custom-world-walk',{zone:dest.id,room:destRoom.id,revision:importedAtlas.revision,teleportId:firstTele.teleportId,x:firstTele.x,y:firstTele.y,facing:'down'})).ack.ok);
 assert((await event(hostAgain,'dm-teleport',{zone:'custom:'+trail.id,scope:'all',revision:importedAtlas.revision})).ack.message);
 assert.deepEqual((await poll(b2)).board.environment,regularEnv);const trailTele=(await poll(b2)).customWorld.me;assert.equal(trailTele.zone,trail.id);assert.equal(trailTele.room,null);assert.notEqual(trailTele.teleportId,firstTele.teleportId);assert(canWalkZone(trail,trailTele.x,trailTele.y));
 assert((await event(hostAgain,'dm-teleport',teleRequest)).ack.message);assert.notEqual((await poll(b2)).customWorld.me.teleportId,firstTele.teleportId);assert.deepEqual((await poll(b2)).board.environment,customEnv);assert((await event(hostAgain,'dm-environment',{...localEnvRequest,action:'clear'})).ack.message);assert.deepEqual((await poll(b2)).board.environment,regularEnv);
 // Route instructions are scoped to the announced rally and adapt to the player's world.
 const routeDraft=(await event(hostAgain,'encounter',{action:'save',data:{...checklist,siteId:'custom:'+trail.id}})).snapshot.board.encounter.draft;
 await poll(b2);await poll(d);
 const routeQueue=await event(hostAgain,'encounter',{action:'queue',data:{draftId:routeDraft.id,includeHost:true}});assert(routeQueue.ack.ok);
 const routeView=(await poll(b2)).board.encounter;assert.equal(routeView.routeSite,'custom:'+trail.id);assert.match(routeView.routeHint,/leave the current building/);assert(!(await poll(c)).board.encounter.routeHint);
 assert((await event(b2,'custom-world',{action:'leave'})).ack.ok);
 const crossWorld=(await poll(b2)).board.encounter;assert.match(crossWorld.routeHint,/Explore New Coast/);assert(!crossWorld.routeSite);
 assert((await event(hostAgain,'encounter',{action:'end',data:{id:routeQueue.snapshot.board.encounter.id}})).ack.ok);assert(!(await poll(b2)).board.encounter.routeHint);
 for(const cookie of [hostAgain,d])assert((await event(cookie,'custom-world',{action:'leave'})).ack.ok);
 console.log('PASS: DM custom-world party teleport, separate walkable room/trail arrivals, stale prediction and permission rejection, no XP or original position changes.');


 // Gifts transfer exact quantities atomically, including coins. Same gift ID retries
 // are idempotent even with a different transport request ID; other campaigns cannot receive.
 const giverBefore=(await poll(hostAgain)).profile,recipientBefore=(await poll(b2)).profile;
 const giftsSnapshot=await event(hostAgain,'gift-options',{}),options=giftsSnapshot.ack;assert.deepEqual(giftsSnapshot.snapshot.giftRecipients,options.recipients);assert(options.recipients.every(x=>Object.keys(x).sort().join(',')==='id,name'));assert(!options.recipients.some(x=>x.id===aid));assert(options.recipients.some(x=>x.id===bid));assert(!options.recipients.some(x=>x.id===C.ack.id));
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

 // Cross the channel by ferry, following legal world nodes to the pier and across the deck.
 assert((await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'})).ack.message);
 async function walkBuiltIn(goal,cookie=b2){
  let p=(await poll(cookie)).profile,zone=p.zone;const node=(x,y)=>[Math.floor(x/16),Math.floor((y-.1)/16)],coord=n=>[n[0]*16+8,n[1]*16+12],start=node(p.x,p.y),dest=node(goal[0],goal[1]),k=n=>n.join(','),queue=[start],prior=new Map([[k(start),null]]);
  for(let i=0;i<queue.length;i++){const [x,y]=queue[i];if(k(queue[i])===k(dest))break;for(const q of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(!prior.has(k(q))&&canStand(...coord(q),zone)){prior.set(k(q),queue[i]);queue.push(q)}}
  assert(prior.has(k(dest)),'no walking path to '+goal);const path=[];for(let n=dest;n;n=prior.get(k(n)))path.unshift(coord(n));path.push(goal);
  for(const [x,y] of path){const a=await event(cookie,'move',{x,y,zone,facing:'right',moving:true});assert(a.ack.ok,a.ack.error)}
 }
 // First opener wins the same shared chest, even with racing requests.
 {
  assert((await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'})).ack.message);
  const cache=populationFor('emberhaven').caches[0];
  await walkBuiltIn([cache.x,cache.y],b2);await walkBuiltIn([cache.x,cache.y],hostAgain);
  const before=[(await poll(b2)).profile.gold,(await poll(hostAgain)).profile.gold];
  const race=await Promise.all([event(b2,'claim-loot',{id:cache.id}),event(hostAgain,'claim-loot',{id:cache.id})]);
  assert.equal(race.filter(x=>x.ack.lootId===cache.id).length,1,JSON.stringify(race.map(x=>x.ack)));
  assert.equal(race.filter(x=>/already been opened/.test(x.ack.error||'')).length,1);
  for(const [i,cookie] of [b2,hostAgain].entries()){
   const state=(await poll(cookie)).profile;assert(state.realmClaimedLoot.includes(cache.id));
   assert.equal(state.gold,before[i]+(race[i].ack.rewards?.gold||0));
  }
  assert((await poll(d)).profile.realmClaimedLoot.includes(cache.id));
  assert(!((await poll(c)).profile.realmClaimedLoot||[]).includes(cache.id));
  assert((await event(b2,'claim-loot',{id:cache.id})).ack.error);
  assert((await event(hostAgain,'claim-loot',{id:cache.id})).ack.error);
  console.log('PASS: shared built-in chest first-opener CAS, no duplicate award and other campaign isolation.');
 }
 // Regional specialization and commissions are authoritative, private and one-time.
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:5',scope:'all'})).ack.message);
 assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).location,'Emberhaven / Fishmonger');assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).locationId,'interior:emberhaven:5');
 let desk=interiorServicePoint('interior:emberhaven:5');await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'supply:smoked-fish'})).ack.message);
 assert((await event(b2,'building-service',{id:'supply:fen-tonic'})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:bid,action:'check-lock',enabled:true})).ack.message);
 assert((await event(b2,'building-service',{id:'regional:activity'})).ack.error.includes('locked'));
 { // Locked regional activity can be requested but only the DM can resolve it.
 const ask=await event(b2,'request-regional-check',{});assert(ask.ack.message,ask.ack.error);
 const requestId=ask.ack.profile.regionalRequest.id;
 assert.equal((await poll(hostAgain)).board.partyRoster.find(x=>x.id===bid).pendingRegional.id,requestId);
 assert.equal((await poll(b2)).profile.regionalRequest.id,requestId);
 assert((await event(b2,'request-regional-check',{})).ack.error);
 assert((await event(b2,'dm-fulfill-regional',{id:bid,requestId})).ack.error);
 assert((await event(hostAgain,'dm-fulfill-regional',{id:bid,requestId:'wrong'})).ack.error);
 assert((await event(b2,'cancel-regional-check',{requestId})).ack.message);
 assert((await event(hostAgain,'dm-fulfill-regional',{id:bid,requestId})).ack.error);
 assert((await event(hostAgain,'dm-character',{id:bid,action:'check-lock',enabled:false})).ack.message);
 assert((await event(hostAgain,'dm-only-rolls',{enabled:true})).ack.message);
 const expiry=(await event(b2,'request-regional-check',{})).ack.profile.regionalRequest.id;
 assert(!JSON.stringify(await poll(c)).includes(expiry));
 assert((await event(c,'dm-fulfill-regional',{id:bid,requestId:expiry})).ack.error);
 now+=120100;await poll(b2);await poll(hostAgain);
 assert.equal((await poll(b2)).profile.regionalRequest,null);
 assert((await event(hostAgain,'dm-fulfill-regional',{id:bid,requestId:expiry})).ack.error);
 const second=(await event(b2,'request-regional-check',{})).ack.profile.regionalRequest.id;
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:4',scope:'all'})).ack.message);
 assert((await event(hostAgain,'dm-fulfill-regional',{id:bid,requestId:second})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:5',scope:'all'})).ack.message);
 await walkBuiltIn([desk.x,desk.y]);await poll(b2);now+=1500;
 const priorCount=(await poll(b2)).profile.inventory['smoked-fish']||0;
 const outcomes=await Promise.all([event(hostAgain,'dm-fulfill-regional',{id:bid,requestId:second}),event(hostAgain,'dm-fulfill-regional',{id:bid,requestId:second})]);
 const success=outcomes.filter(x=>x.ack.regionalRoll);assert.equal(success.length,1,JSON.stringify(outcomes));
 const rr=success[0].ack.regionalRoll;
 assert.equal((await poll(b2)).profile.inventory['smoked-fish']||0,priorCount+Number(rr.total>=12));
 assert.equal((await poll(b2)).profile.regionalRequest,null);
 assert((await event(b2,'request-regional-check',{})).ack.error.includes('recover'));
 assert((await poll(b2)).events.some(e=>e.event==='regional-activity-notice'));
 assert((await event(hostAgain,'dm-only-rolls',{enabled:false})).ack.message);
 console.log('PASS: delegated regional request, global and individual locks, campaign isolation, exact ID, expiry, original desk, one concurrent resolution and cooldown.'); }
 assert((await event(hostAgain,'dm-character',{id:bid,action:'check-lock',enabled:false})).ack.message);
 now+=301000;await poll(b2);await poll(hostAgain);
 now+=1500;const regionalRoll=(await event(b2,'building-service',{id:'regional:activity'})).ack.regionalRoll;assert(regionalRoll&&regionalRoll.face+regionalRoll.modifier===regionalRoll.total);
 assert((await poll(hostAgain)).events.some(e=>e.event==='check-result'&&e.data.label==='Cast a fishing net'&&e.data.total===regionalRoll.total));now+=1500;assert((await event(b2,'building-service',{id:'regional:activity'})).ack.error.includes('recover'));
 assert((await poll(b2)).profile.inventory['smoked-fish']>0);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:4',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:emberhaven:4');await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);
 const getHarborQuest=async cookie=>(await event(cookie,'quest-journal',{})).ack.quests.find(q=>q.title==='Harbor supply run');
 assert.equal((await getHarborQuest(b2)).progress,1);assert.equal(await getHarborQuest(hostAgain),undefined);assert.equal(await getHarborQuest(c),undefined);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'ferry:gullrock',scope:'all'})).ack.message);assert.equal((await getHarborQuest(b2)).progress,1);
 assert((await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'})).ack.message);
 const ferryDefault=(await poll(b2)).board.environment,ferryWeather={...ferryDefault,weather:'mist',ambient:'ocean'};assert((await event(hostAgain,'dm-environment',{...ferryWeather,siteId:'ferry:gullrock'})).ack.message);
 const ferryBoard=interactions('emberhaven').find(q=>q.destination==='ferry:gullrock');
 await walkBuiltIn([ferryBoard.x,ferryBoard.y]);const boarded=(await event(b2,'interact',{id:ferryBoard.id})).ack;assert.equal(boarded.player.zone,'ferry:gullrock');assert(boarded.player.ferryTransit.arriveAt>now);assert.deepEqual((await poll(b2)).board.environment,ferryWeather);
 const ferryExit=interactions('ferry:gullrock').find(q=>q.destination==='gullrock');await walkBuiltIn([ferryExit.x,ferryExit.y]);
 const earlyFerry=(await event(b2,'interact',{id:ferryExit.id})).ack;assert(earlyFerry.error?.includes('still crossing'),JSON.stringify(earlyFerry));
 now+=9000;const arrived=(await event(b2,'interact',{id:ferryExit.id})).ack;assert.equal(arrived.player.zone,'gullrock');assert(!arrived.player.ferryTransit);assert.deepEqual((await poll(b2)).board.environment,ferryDefault);assert((await event(hostAgain,'dm-environment',{siteId:'ferry:gullrock',action:'clear'})).ack.message);
 const grottoGate=interactions('gullrock').find(q=>q.destination==='cave:tidal-grotto');
 assert((await event(b2,'interact',{id:grottoGate.id})).ack.error,'distant grotto entry allowed');
 const grottoInn=interactions('gullrock').find(q=>q.destination==='interior:gullrock:0');
 await walkBuiltIn([grottoInn.x,grottoInn.y]);assert.equal((await event(b2,'interact',{id:grottoInn.id})).ack.player.zone,'interior:gullrock:0');
 const islandDesk=interiorServicePoint('interior:gullrock:0');await walkBuiltIn([islandDesk.x,islandDesk.y]);
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);
 const innExit=interactions('interior:gullrock:0').find(q=>q.destination==='gullrock');await walkBuiltIn([innExit.x,innExit.y]);assert.equal((await event(b2,'interact',{id:innExit.id})).ack.player.zone,'gullrock');
 await walkBuiltIn([grottoGate.x,grottoGate.y]);assert.equal((await event(b2,'interact',{id:grottoGate.id})).ack.player.zone,'cave:tidal-grotto');
 await walkBuiltIn([392,140]); // traverse the real horseshoe, not the flooded basin
 const tidalExit=interactions('cave:tidal-grotto')[0];await walkBuiltIn([tidalExit.x,tidalExit.y]);assert.equal((await event(b2,'interact',{id:tidalExit.id})).ack.player.zone,'gullrock');
 await walkBuiltIn([grottoInn.x,grottoInn.y]);await event(b2,'interact',{id:grottoInn.id});await walkBuiltIn([islandDesk.x,islandDesk.y]);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 await walkBuiltIn([innExit.x,innExit.y]);await event(b2,'interact',{id:innExit.id});
 console.log('PASS: island sea grotto reached physically, surveyed safely, returned and claimed one-time commission.');
 const reverseBoard=interactions('gullrock').find(q=>q.destination==='ferry:gullrock');await walkBuiltIn([reverseBoard.x,reverseBoard.y]);assert.equal((await event(b2,'interact',{id:reverseBoard.id})).ack.player.zone,'ferry:gullrock');
 assert.equal((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).location,'The Silver Tern');
 assert.equal((await getHarborQuest(b2)).progress,2);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:4',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:emberhaven:4');await walkBuiltIn([desk.x,desk.y]);
 const beforeCommission=(await poll(b2)).profile;
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);
 const afterCommission=(await poll(b2)).profile;
 assert.equal(afterCommission.xp,beforeCommission.xp+80);assert.equal(afterCommission.gold,beforeCommission.gold+5);
 assert.equal((await getHarborQuest(b2)).status,'complete');assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 console.log('PASS: regional exclusive stock, private commissions, required supply, physical ferry visit, teleport denial and one-time reward.');
 console.log('PASS: actual ferry boarding, legal deck walk, server-enforced crossing clock and return passage.');
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:10:1',scope:'all'})).ack.message);
 const caveGate=interactions('trail:10:1').find(q=>q.destination==='cave:crystal-vein');await walkBuiltIn([caveGate.x,caveGate.y]);assert.equal((await event(b2,'interact',{id:caveGate.id})).ack.player.zone,'cave:crystal-vein');
 const caveExit=interactions('cave:crystal-vein')[0];await walkBuiltIn([caveExit.x,caveExit.y]);assert.equal((await event(b2,'interact',{id:caveExit.id})).ack.player.zone,'trail:10:1');console.log('PASS: actual mountain-side cave entry and safe return.');


 // Elevated route: physically ascend, cross the real boardwalk geometry and
 // descend to Rainleaf Glade. Both destinations retain the original gates.
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:verdant:6',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:verdant:6');await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);
 const guildExit=interactions('interior:verdant:6')[0];await walkBuiltIn([guildExit.x,guildExit.y]);await event(b2,'interact',{id:guildExit.id});
 const canopyEntry=interactions('verdant').find(q=>q.canopy);assert((await event(b2,'interact',{id:canopyEntry.id})).ack.error);
 await walkBuiltIn([canopyEntry.x,canopyEntry.y]);const canopyArrive=(await event(b2,'interact',{id:canopyEntry.id})).ack;assert.equal(canopyArrive.player.zone,'canopy:verdant-bridges');
 const farExit=interactions('canopy:verdant-bridges').find(q=>q.destination==='trail:5:2');
 assert((await event(b2,'interact',{id:farExit.id})).ack.error);
 await walkBuiltIn([farExit.x,farExit.y]);assert.equal((await event(b2,'interact',{id:farExit.id})).ack.player.zone,'trail:5:2');
 const rainEntry=interactions('trail:5:2').find(q=>q.canopy);await walkBuiltIn([rainEntry.x,rainEntry.y]);await event(b2,'interact',{id:rainEntry.id});
 const backExit=interactions('canopy:verdant-bridges').find(q=>q.destination==='verdant');await walkBuiltIn([backExit.x,backExit.y]);assert.equal((await event(b2,'interact',{id:backExit.id})).ack.player.zone,'verdant');
 const guildDoor=interactions('verdant').find(q=>q.destination==='interior:verdant:6');await walkBuiltIn([guildDoor.x,guildDoor.y]);await event(b2,'interact',{id:guildDoor.id});await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 console.log('PASS: elevated treetop crossing traversed bidirectionally, remote climb and descent denied, one-time commission claimed.');


 // Sunstone's hidden solar chamber requires the real winding maze walk, not
 // just a visit to its entrance. The shrine awards one custom potion.
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:sunstone:6',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:sunstone:6');await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);
 const shrineExit=interactions('interior:sunstone:6')[0];await walkBuiltIn([shrineExit.x,shrineExit.y]);await event(b2,'interact',{id:shrineExit.id});
 const ruinEntry=interactions('sunstone').find(q=>q.ruin);assert((await event(b2,'interact',{id:ruinEntry.id})).ack.error);
 await walkBuiltIn([ruinEntry.x,ruinEntry.y]);assert.equal((await event(b2,'interact',{id:ruinEntry.id})).ack.player.zone,'ruin:sun-labyrinth');
 const sunInner=interactions('ruin:sun-labyrinth').find(q=>q.destination==='ruin:sun-chamber');
 assert((await event(b2,'interact',{id:sunInner.id})).ack.error);
 const sunQuest=async()=> (await event(b2,'quest-journal',{})).ack.quests.find(q=>q.title==='The buried sun');
 assert.equal((await sunQuest()).progress,1);
 await walkBuiltIn([sunInner.x,sunInner.y]);assert.equal((await event(b2,'interact',{id:sunInner.id})).ack.player.zone,'ruin:sun-chamber');
 assert.equal((await sunQuest()).progress,2);
 await walkBuiltIn([328,220]);const solarExit=interactions('ruin:sun-chamber')[0];await walkBuiltIn([solarExit.x,solarExit.y]);await event(b2,'interact',{id:solarExit.id});
 const ruinExit=interactions('ruin:sun-labyrinth').find(q=>q.destination==='sunstone');await walkBuiltIn([ruinExit.x,ruinExit.y]);assert.equal((await event(b2,'interact',{id:ruinExit.id})).ack.player.zone,'sunstone');
 const shrineDoor=interactions('sunstone').find(q=>q.destination==='interior:sunstone:6');await walkBuiltIn([shrineDoor.x,shrineDoor.y]);await event(b2,'interact',{id:shrineDoor.id});await walkBuiltIn([desk.x,desk.y]);
 const sunBefore=(await poll(b2)).profile;assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);const sunAfter=(await poll(b2)).profile;assert.equal(sunAfter.gold,sunBefore.gold+13);assert.equal(sunAfter.xp,sunBefore.xp+210);assert.equal(sunAfter.inventory['sun-elixir'],(sunBefore.inventory['sun-elixir']||0)+1);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 console.log('PASS: Sunstone maze and solar chamber physically visited, remote entrance denied, custom rare potion and 210 XP awarded once.');


 // A real capital crafts district with five independent service interiors.
 // The commission cannot complete until all four shops are physically visited.
 assert((await event(hostAgain,'dm-teleport',{zone:'highspire',scope:'all'})).ack.message);
 const arcadeEntry=interactions('highspire').find(q=>q.district);await walkBuiltIn([arcadeEntry.x,arcadeEntry.y]);assert.equal((await event(b2,'interact',{id:arcadeEntry.id})).ack.player.zone,'district:crown-arcade');
 const arcadeDoors=interactions('district:crown-arcade'),guild=arcadeDoors.find(q=>q.destination==='interior:district:crown-arcade:4');
 await walkBuiltIn([guild.x,guild.y]);await event(b2,'interact',{id:guild.id});desk=interiorServicePoint(guild.destination);await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 const leaveArcadeShop=async zone=>{const exit=interactions(zone)[0];await walkBuiltIn([exit.x,exit.y]);assert.equal((await event(b2,'interact',{id:exit.id})).ack.player.zone,'district:crown-arcade')};
 await leaveArcadeShop(guild.destination);
 for(let index=0;index<4;index++){
  const door=arcadeDoors.find(q=>q.destination==='interior:district:crown-arcade:'+index);await walkBuiltIn([door.x,door.y]);assert.equal((await event(b2,'interact',{id:door.id})).ack.player.zone,door.destination);
  if(index===2){const at=interiorServicePoint(door.destination);await walkBuiltIn([at.x,at.y]);const before=(await poll(b2)).profile;assert((await event(b2,'building-service',{id:'supply:oasis-dates'})).ack.message);const after=(await poll(b2)).profile;assert.equal(after.inventory['oasis-dates'],(before.inventory['oasis-dates']||0)+1)}
  if(index===3){
   assert((await event(b2,'bell-court',{action:'start'})).ack.error.includes('Walk to'));await walkBuiltIn([BELL_MARK.x,BELL_MARK.y]);const before=(await poll(b2)).profile;
   let verse=(await event(b2,'bell-court',{action:'start'})).ack.profile.bellCourt.round;assert(verse);assert((await event(b2,'bell-court',{action:'note',id:verse.id,step:0,note:verse.notes[0]})).ack.error.includes('Wait'));
   for(let v=0;v<3;v++){now=verse.readyAt;let receipt;for(let i=0;i<verse.notes.length;i++){receipt=(await event(b2,'bell-court',{action:'note',id:verse.id,step:i,note:verse.notes[i]})).ack;assert(receipt.message,JSON.stringify(receipt));}if(v<2)verse=receipt.profile.bellCourt.round;else{assert.equal(receipt.item,BELL_REWARD);assert.equal(receipt.profile.inventory[BELL_REWARD],(before.inventory[BELL_REWARD]||0)+1);assert.equal(receipt.profile.xp,before.xp+BELL_XP);assert.equal(receipt.profile.gold,before.gold+BELL_GOLD);}}
   assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).bellCourt);assert((await poll(b2)).profile.bellCourt.claimed);console.log('PASS: real tavern entered, walks to performance stage, server validates three verse notes after demonstration and awards private festival medallion, XP and gold once.');
  }

  await leaveArcadeShop(door.destination)
 }
 await walkBuiltIn([guild.x,guild.y]);await event(b2,'interact',{id:guild.id});desk=interiorServicePoint(guild.destination);await walkBuiltIn([desk.x,desk.y]);assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 await leaveArcadeShop(guild.destination);const arcadeExit=arcadeDoors.find(q=>q.destination==='highspire');await walkBuiltIn([arcadeExit.x,arcadeExit.y]);assert.equal((await event(b2,'interact',{id:arcadeExit.id})).ack.player.zone,'highspire');
 console.log('PASS: capital arcade entered, four service interiors visited, exotic supplies purchased, one guild commission, and reciprocal exit.');


 // DM rewards: preview is read-only, grant is atomic, duplicate retries are safe, and notices private.
 const rewardBefore=(await poll(b2)).profile,rewardRequest={requestId:'fixture-reward-001',mode:'grant',recipients:[bid],gold:7,xp:15,items:[{key:'ration',quantity:2}],majorEncounter:false,reason:'Quest reward',confirm:'APPLY'};
 assert((await event(b2,'dm-party-reward-roster',{})).ack.error);assert((await event(b2,'dm-party-reward',rewardRequest)).ack.error);
 assert((await event(hostAgain,'dm-party-reward',{...rewardRequest,recipients:[C.ack.id]})).ack.error);
 assert((await event(hostAgain,'dm-party-reward',{...rewardRequest,items:[{key:'Longsword:mythic',quantity:1}]})).ack.error.includes('major encounter'));
 assert((await event(hostAgain,'dm-party-reward',{...rewardRequest,preview:true})).ack.names.includes(rewardBefore.name));assert.equal((await poll(b2)).profile.gold,rewardBefore.gold);
 assert((await event(hostAgain,'dm-party-reward',{...rewardRequest,confirm:'no'})).ack.error);
 assert((await event(hostAgain,'dm-party-reward',rewardRequest)).ack.message);assert((await event(hostAgain,'dm-party-reward',rewardRequest)).ack.replay);
 const rewardAfter=(await poll(b2)).profile;assert.equal(rewardAfter.gold,rewardBefore.gold+7);assert.equal(rewardAfter.xp,rewardBefore.xp+15);assert.equal(rewardAfter.inventory.ration,(rewardBefore.inventory.ration||0)+2);
 assert((await poll(b2)).events.some(e=>e.event==='dm-party-reward-notice'));assert(!(await poll(c)).events.some(e=>e.event==='dm-party-reward-notice'));assert(!(await poll(hostAgain)).events.some(e=>e.event==='dm-party-reward-notice'));
 assert((await event(hostAgain,'dm-party-reward',{...rewardRequest,gold:8})).ack.error);assert((await event(hostAgain,'dm-party-reward',{...rewardRequest,requestId:'fixture-removal-001',mode:'revoke',gold:1,xp:0,items:[{key:'ration',quantity:1}]})).ack.message);
 console.log('PASS: host-only atomic party rewards and revocation, preview, replay protection, campaign isolation and private notices.');

 // DM campaign objectives appear only in assigned journals, then physical location
 // traversal and manual story checks complete the separate steps.
 const objective={action:'create',id:'fixture-objective-001',scope:'selected',recipients:[bid],title:'Crystal Expedition',description:'Reach the cavern and report your findings.',steps:[{label:'Reach Crystal Vein Cavern',location:'cave:crystal-vein'},{label:'Report to the party',location:null}]};
 assert((await event(b2,'dm-campaign-objectives',objective)).ack.error);assert((await event(hostAgain,'dm-campaign-objectives',objective)).ack.message);
 assert((await event(hostAgain,'dm-campaign-objectives',objective)).ack.message.includes('already created'));
 const getObjective=async cookie=>(await event(cookie,'quest-journal',{})).ack.quests.find(q=>q.title===objective.title);
 assert.equal((await getObjective(b2)).progress,0);assert.equal(await getObjective(hostAgain),undefined);
 assert.equal(await getObjective(c),undefined);assert((await event(b2,'dm-quest-journal',{id:bid})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'cave:crystal-vein',scope:'all'})).ack.message);assert.equal((await getObjective(b2)).progress,0);
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:10:1',scope:'all'})).ack.message);
 await walkBuiltIn([caveGate.x,caveGate.y]);assert.equal((await event(b2,'interact',{id:caveGate.id})).ack.player.zone,'cave:crystal-vein');
 assert.equal((await getObjective(b2)).progress,1);assert((await event(hostAgain,'dm-campaign-objectives',{action:'step',id:objective.id,stepId:'s1',done:true})).ack.message);
 assert.equal((await getObjective(b2)).status,'complete');assert((await event(hostAgain,'dm-campaign-objectives',{action:'list'})).ack.objectives[0].targets[0].progress===2);
 assert((await event(hostAgain,'dm-campaign-objectives',{action:'close',id:objective.id})).ack.message);assert.equal((await getObjective(b2)).status,'complete');
 assert((await event(b2,'dm-campaign-objectives',{action:'list'})).ack.error);assert(!(await poll(c)).events.some(e=>e.event==='campaign-objective-notice'));
 console.log('PASS: private assigned campaign checklist, no teleport shortcut, physical visit + DM manual completion, archived record and outsider denial.');
 // DM-controlled narrative rests, no public exposure or repeat healing.
 const shortReq={action:'short',recipients:[bid],requestId:'fixture-short-rest-1',confirm:'REST'};
 assert((await event(b2,'dm-party-rest',shortReq)).ack.error);assert((await event(c,'dm-party-rest',shortReq)).ack.error);
 const oldHP=(await poll(b2)).profile.hp;assert((await event(hostAgain,'dm-character',{id:bid,action:'health',delta:-Math.max(1,oldHP-1)})).ack.message);
 assert((await event(hostAgain,'dm-party-rest',shortReq)).ack.message);assert((await event(hostAgain,'dm-party-rest',shortReq)).ack.replay);
 const rested=(await event(b2,'rest-status',{})).ack.rest;
 assert(rested.open);assert.deepEqual((await poll(b2)).profile.restStatus,rested);assert.deepEqual((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).restStatus,rested);assert(!(await poll(c)).board.partyRoster.some(p=>p.id===bid));const die=rested.dice.find(d=>d.remaining>0);assert(die);
 assert(!(await event(hostAgain,'rest-status',{})).ack.rest.open);assert(!(await event(c,'rest-status',{})).ack.rest.open);
 const spend={restId:rested.restId,className:die.className,requestId:'fixture-hit-die-001'};
 assert((await event(hostAgain,'rest-spend',spend)).ack.error);assert((await event(c,'rest-spend',spend)).ack.error);
 assert((await event(hostAgain,'dm-only-rolls',{enabled:true})).ack.enabled);
 assert((await event(b2,'rest-spend',spend)).ack.error);
 assert((await event(b2,'rest-status',{id:bid})).ack.error);
 assert((await event(c,'rest-spend',{...spend,id:bid})).ack.error);
 assert((await event(hostAgain,'rest-status',{id:bid})).ack.rest.open);
 const healed=(await event(hostAgain,'rest-spend',{...spend,id:bid})).ack;
 assert(healed.healed>0&&healed.character.hp>1);
 assert((await event(hostAgain,'rest-spend',{...spend,id:bid})).ack.replay);
 assert.equal((await poll(b2)).profile.hp,healed.character.hp);assert.deepEqual((await poll(b2)).profile.restStatus,healed.rest);assert.deepEqual((await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).restStatus,healed.rest);
 assert.equal((await event(hostAgain,'dm-only-rolls',{enabled:false})).ack.enabled,false);
 assert((await poll(b2)).events.some(e=>e.event==='rest-die-result'));assert((await poll(hostAgain)).events.some(e=>e.event==='rest-die-result'&&e.data.name.startsWith('DM for ')));assert(!(await poll(c)).events.some(e=>e.event==='rest-die-result'));
 assert((await event(hostAgain,'dm-party-rest',{action:'close',recipients:[],requestId:'fixture-close-rest-1',confirm:'REST'})).ack.message);assert(!(await poll(b2)).profile.restStatus.open);assert(!(await poll(hostAgain)).board.partyRoster.find(p=>p.id===bid).restStatus.open);
 const rationBefore=(await poll(b2)).profile.inventory.ration||0;assert(rationBefore>0);
 const longReq={action:'long',recipients:[bid],requestId:'fixture-long-rest-01',confirm:'REST',consumeRation:true};
 assert((await event(hostAgain,'dm-party-rest',longReq)).ack.message);
 const full=(await poll(b2)).profile;assert(full.hp===full.maxHp);assert.equal(full.inventory.ration||0,rationBefore-1);assert((await event(hostAgain,'dm-party-rest',longReq)).ack.replay);
 assert.equal((await poll(b2)).profile.inventory.ration||0,rationBefore-1);assert((await event(b2,'rest-status',{})).ack.rest.dice.every(d=>d.remaining===d.total));
 console.log('PASS: DM-only rests, private selected player Hit Die spending, replay-protected healing and rations, restored dice.');
 // Equipment work is local, consumes exactly one unequipped input, and cannot reach Mythic.
 assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-forge-supply',mode:'grant',recipients:[bid],gold:100,xp:0,items:[{key:'Dagger',quantity:1}],majorEncounter:false,reason:'Forge test',confirm:'APPLY'})).ack.message);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:3',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:emberhaven:3');await walkBuiltIn([desk.x,desk.y]);
 // Bulk stock transactions use exact per-unit price and are atomic.
 const bulkBefore=(await poll(b2)).profile;assert((await event(b2,'building-service',{id:'gear:Dagger',quantity:3,priceMultiplier:1,taxFactor:1})).ack.message);
 const bulkBought=(await poll(b2)).profile;assert.equal(bulkBought.inventory.Dagger,bulkBefore.inventory.Dagger+3);assert.equal(bulkBought.gold,bulkBefore.gold-15);
 assert((await event(b2,'building-service',{id:'sell:Dagger',quantity:3})).ack.message);
 const bulkSold=(await poll(b2)).profile;assert.equal(bulkSold.inventory.Dagger,bulkBefore.inventory.Dagger);assert.equal(bulkSold.gold,bulkBought.gold+6);
 assert((await event(b2,'building-service',{id:'gear:Dagger',quantity:100})).ack.error);assert((await event(b2,'building-service',{id:'forge:Dagger',quantity:2})).ack.error);
 console.log('PASS: atomic bulk purchase/sale, exact unit prices and bounded quantity.');
 const forgeBefore=(await poll(b2)).profile;
 assert((await event(b2,'building-service',{id:'forge:Dagger',priceMultiplier:1,taxFactor:1})).ack.forged);
 const forgeAfter=(await poll(b2)).profile;assert.equal(forgeAfter.inventory.Dagger||0,(forgeBefore.inventory.Dagger||0)-1);assert.equal(forgeAfter.inventory['Dagger:rare'],(forgeBefore.inventory['Dagger:rare']||0)+1);assert.equal(forgeAfter.gold,forgeBefore.gold-11);
 assert((await event(b2,'building-service',{id:'forge:Dagger:rare'})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:frostfall:1',scope:'all'})).ack.message);desk=interiorServicePoint('interior:frostfall:1');await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'forge:Dagger:rare'})).ack.forged);assert((await event(b2,'building-service',{id:'forge:Dagger:epic'})).ack.error);
 console.log('PASS: actual local forge service, exact inventory/cost, remote master upgrade and Mythic restriction.');
 // Older tabs cannot start or answer a retired standalone poll.
 const retired=(await event(hostAgain,'dm-ready-check',{action:'start',prompt:'Ready?'})).ack;assert.match(retired.error,/retired/);
 const playerRetired=await event(b2,'ready-check-answer',{id:'retired-poll',answer:'ready'});assert.match(playerRetired.ack.error,/retired/);
 assert.equal((await poll(hostAgain)).readyCheck,undefined);assert.equal(playerRetired.snapshot.readyCheck,undefined);
 const gameClient=await req('/play',{cookie:hostAgain});assert.equal(gameClient.status,200);
 const gameMarkup=await gameClient.text();assert(!gameMarkup.includes('dm-ready-check'));assert(gameMarkup.includes('encounter-wait'));
 assert.equal((await req('/src/ready-check-ui.js',{cookie:hostAgain})).status,404);
 console.log('PASS: standalone ready check and assets removed; old events rejected, encounter staging preserved.');
 // Actual waterfront fishing, paid permanent rod, authoritative timing and one catch.
 assert((await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'})).ack.message);
 await walkBuiltIn([160,360]);assert((await event(b2,'fishing',{action:'start'})).ack.error.includes('rod'));
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:5',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:emberhaven:5');await walkBuiltIn([desk.x,desk.y]);const beforeRod=(await poll(b2)).profile;
 assert((await event(b2,'building-service',{id:'supply:fishing-rod'})).ack.message);
 assert.equal((await poll(b2)).profile.gold,beforeRod.gold-8);assert.equal((await poll(b2)).profile.inventory['fishing-rod'],1);
 assert((await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'})).ack.message);
 await walkBuiltIn([160,360]);const cast=(await event(b2,'fishing',{action:'start'})).ack.cast;assert(cast&&cast.x!==undefined&&cast.biteAt>now);
 assert((await poll(hostAgain)).players.find(p=>p.id===bid)?.fishing?.id===cast.id);assert(!(await poll(c)).players.some(p=>p.id===bid));
 assert((await event(c,'fishing',{action:'reel',id:cast.id})).ack.error);assert((await event(b2,'fishing',{action:'reel',id:cast.id})).ack.error.includes('bobber'));
 const beforeFish=(await poll(b2)).profile;now=cast.biteAt+100;const catchResult=(await event(b2,'fishing',{action:'reel',id:cast.id})).ack;
 assert(catchResult.caught);assert.equal(catchResult.profile.inventory[catchResult.caught],(beforeFish.inventory[catchResult.caught]||0)+1);
 assert.equal(catchResult.profile.fishing,null);assert(catchResult.length>0);assert.equal(catchResult.profile.fishingJournal[catchResult.caught].count,(beforeFish.fishingJournal?.[catchResult.caught]?.count||0)+1);assert.equal((await poll(hostAgain)).players.find(p=>p.id===bid).fishingJournal,undefined);assert((await event(b2,'fishing',{action:'reel',id:cast.id})).ack.error);assert((await event(b2,'fishing',{action:'start'})).ack.error.includes('Wait'));
 now+=13000;const cast2=(await event(b2,'fishing',{action:'start'})).ack.cast;assert(cast2);await walkBuiltIn([160,344]);assert.equal((await poll(b2)).profile.fishing,null);
 assert((await event(b2,'fishing',{action:'reel',id:cast2.id})).ack.error);
 console.log('PASS: live coastal fishing, nearby cast geometry, rod purchase, early and duplicate reel rejection, shared bobber, cooldown and movement cancellation.');
 // Frozen lake: fishing is permitted at three cut holes, not anywhere on
 // the large blue ice surface. Catch must use the actual server clock.
 assert((await event(hostAgain,'dm-teleport',{zone:'frostfall',scope:'all'})).ack.message);
 const iceEntry=interactions('frostfall').find(q=>q.iceLake);assert((await event(b2,'interact',{id:iceEntry.id})).ack.error);
 await walkBuiltIn([iceEntry.x,iceEntry.y]);const iceArrive=(await event(b2,'interact',{id:iceEntry.id})).ack;assert.equal(iceArrive.player.zone,'district:frostglass-lake');
 assert((await event(b2,'fishing',{action:'start'})).ack.error.includes('shore'));
 const iceShop=interactions('district:frostglass-lake').find(q=>q.building);await walkBuiltIn([iceShop.x,iceShop.y]);assert.equal((await event(b2,'interact',{id:iceShop.id})).ack.player.zone,iceShop.destination);
 desk=interiorServicePoint(iceShop.destination);await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 const iceShopExit=interactions(iceShop.destination)[0];await walkBuiltIn([iceShopExit.x,iceShopExit.y]);await event(b2,'interact',{id:iceShopExit.id});
 await walkBuiltIn([200,258]);now+=13000;
 const iceCast=(await event(b2,'fishing',{action:'start'})).ack.cast;assert.equal(iceCast.water,'ice');
 assert((await event(b2,'fishing',{action:'reel',id:iceCast.id})).ack.error.includes('bobber'));
 now=iceCast.biteAt+100;const iceCatch=(await event(b2,'fishing',{action:'reel',id:iceCast.id})).ack;
 assert(['ice-perch','frost-char','golden-fish','glacierfin'].includes(iceCatch.caught));assert(iceCatch.profile.fishingJournal[iceCatch.caught].count>0);
 assert((await event(b2,'fishing',{action:'reel',id:iceCast.id})).ack.error);
 // Verify physical survey/commission without flakiness on random fish tiers.
 // Standalone test exercises real deterministic perch catch and consumption.
 if(iceCatch.caught!=='ice-perch')assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-ice-perch',mode:'grant',recipients:[bid],gold:0,xp:0,items:[{key:'ice-perch',quantity:1}],majorEncounter:false,reason:'Ice fishing commission fixture',confirm:'APPLY'})).ack.message);
 await walkBuiltIn([iceShop.x,iceShop.y]);await event(b2,'interact',{id:iceShop.id});await walkBuiltIn([desk.x,desk.y]);const iceBefore=(await poll(b2)).profile;
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);const iceAfter=(await poll(b2)).profile;
 assert.equal(iceAfter.xp,iceBefore.xp+145);assert.equal(iceAfter.gold,iceBefore.gold+10);
 assert.equal(iceAfter.inventory['ice-perch']||0,(iceBefore.inventory['ice-perch']||0)-1);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 await walkBuiltIn([iceShopExit.x,iceShopExit.y]);await event(b2,'interact',{id:iceShopExit.id});
 const iceExit=interactions('district:frostglass-lake').find(q=>q.destination==='frostfall');await walkBuiltIn([iceExit.x,iceExit.y]);assert.equal((await event(b2,'interact',{id:iceExit.id})).ack.player.zone,'frostfall');
 console.log('PASS: physical frozen-lake entry, hole-only fishing, timed unique species, catch commission and return route.');
 const bathsGate=interactions('frostfall').find(q=>q.thermalSpring);assert(bathsGate);await walkBuiltIn([bathsGate.x,bathsGate.y]);assert.equal((await event(b2,'interact',{id:bathsGate.id})).ack.player.zone,SPRING_ZONE);
 assert((await event(b2,'steamveil-soak',{action:'start'})).ack.error.includes('ledge'));
 const springPrevious=(await poll(b2)).profile;assert((await event(hostAgain,'dm-character',{id:bid,action:'health',delta:999})).ack.message);const springFull=(await poll(b2)).profile;assert(springFull.maxHp>3);assert((await event(hostAgain,'dm-character',{id:bid,action:'health',delta:-Math.floor(springFull.maxHp/2)})).ack.message);
 const seat=SPRING_SEATS[0];await walkBuiltIn([seat.x,seat.y]);assert((await event(b2,'fishing',{action:'start'})).ack.error.includes('shore'));
 let soak=(await event(b2,'steamveil-soak',{action:'start'})).ack.profile.thermalSpring.active;assert(soak);assert((await event(b2,'steamveil-soak',{action:'finish',id:soak.id})).ack.error.includes('soaking'));
 await walkBuiltIn([296,244]);await walkBuiltIn([seat.x,seat.y]);assert((await event(b2,'steamveil-soak',{action:'finish',id:soak.id})).ack.error);let springBefore=(await poll(b2)).profile;
 soak=(await event(b2,'steamveil-soak',{action:'start'})).ack.profile.thermalSpring.active;now=soak.readyAt+1;const spring=(await event(b2,'steamveil-soak',{action:'finish',id:soak.id})).ack;
 assert.equal(spring.healed,Math.min(springBefore.maxHp-springBefore.hp,Math.max(2,Math.ceil(springBefore.maxHp*.25))));assert.equal(spring.profile.hp,springBefore.hp+spring.healed);assert.equal(spring.profile.xp,springBefore.xp);assert.equal(spring.profile.gold,springBefore.gold);assert((await event(b2,'steamveil-soak',{action:'finish',id:soak.id})).ack.error);assert((await event(b2,'steamveil-soak',{action:'start'})).ack.error.includes('blessing'));assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).thermalSpring);
 await event(hostAgain,'dm-character',{id:bid,action:'health',delta:springPrevious.hp-spring.profile.hp});const bathsExit=interactions(SPRING_ZONE)[0];await walkBuiltIn([bathsExit.x,bathsExit.y]);assert.equal((await event(b2,'interact',{id:bathsExit.id})).ack.player.zone,'frostfall');console.log('PASS: actual geothermal baths approached from Frostfall, physical ledges, early denial, moving cancels soak, one bounded heal, shared cooldown, private state and reciprocal exit.');


 // Roadside camps give real recipe-based cooking, only with actual ingredients and proximity.
 assert((await event(b2,'camp-cook',{recipe:'grill-mackerel'})).ack.error);
 assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-camp-ingredients',mode:'grant',recipients:[bid],gold:0,xp:0,items:[{key:'mackerel',quantity:1},{key:'trail-bread',quantity:1}],majorEncounter:false,reason:'Camp cooking test',confirm:'APPLY'})).ack.message);
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:0',scope:'all'})).ack.message);
 const camp=zoneInfo('trail:0').landmarks.find(l=>l.kind==='camp');await walkBuiltIn([camp.x*16+8,camp.y*16+10]);
 const beforeCook=(await poll(b2)).profile,cooked=(await event(b2,'camp-cook',{recipe:'grill-mackerel'})).ack;assert.equal(cooked.result,'grilled-fish');
 assert.equal(cooked.profile.inventory.mackerel||0,beforeCook.inventory.mackerel-1);assert.equal(cooked.profile.inventory['trail-bread']||0,beforeCook.inventory['trail-bread']-1);
 assert.equal(cooked.profile.inventory['grilled-fish'],(beforeCook.inventory['grilled-fish']||0)+1);assert((await event(b2,'camp-cook',{recipe:'grill-mackerel'})).ack.error);
 console.log('PASS: actual campfire proximity, atomic recipe consumption, food output and cooldown.');
 // Regional recipes are visible only at their own public town hearth and
 // enforced independently at the Worker, even with ingredients in hand.
 now+=1500;
 assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-wagon-ingredients',mode:'grant',recipients:[bid],gold:0,xp:0,items:[{key:'road-jerky',quantity:1},{key:'oasis-dates',quantity:1}],majorEncounter:false,reason:'Local cooking test',confirm:'APPLY'})).ack.message);
 const caravanBefore=(await poll(b2)).profile;assert((await event(b2,'camp-cook',{recipe:'caravan-pilaf'})).ack.error.includes('own town hearth'));assert.deepEqual((await poll(b2)).profile.inventory,caravanBefore.inventory);
 assert((await event(hostAgain,'dm-teleport',{zone:'lanternrest',scope:'all'})).ack.message);
 const wagonCamp=zoneInfo('lanternrest').landmarks.find(l=>l.kind==='camp');await walkBuiltIn([wagonCamp.x*16+8,wagonCamp.y*16+10]);
 const localMeal=(await event(b2,'camp-cook',{recipe:'caravan-pilaf'})).ack;assert.equal(localMeal.result,'caravan-pilaf');
 assert.equal(localMeal.profile.inventory['road-jerky']||0,caravanBefore.inventory['road-jerky']-1);assert.equal(localMeal.profile.inventory['oasis-dates']||0,caravanBefore.inventory['oasis-dates']-1);assert.equal(localMeal.profile.inventory['caravan-pilaf'],(caravanBefore.inventory['caravan-pilaf']||0)+1);
 assert((await event(b2,'camp-cook',{recipe:'caravan-pilaf'})).ack.error);console.log('PASS: town hearth cooking, regional recipe restriction, single atomic result.');
 // Brew a portable tonic at the exact regional camp. This consumes the
 // fruit and grants one item, no immediate HP, XP or gold mutation.
 now+=1500;
 assert((await event(hostAgain,'dm-party-reward',{requestId:'fixture-silverwood-brew',mode:'grant',recipients:[bid],gold:0,xp:0,items:[{key:'silverwood-berries',quantity:2}],majorEncounter:false,reason:'Forage brew test',confirm:'APPLY'})).ack.message);
 const berries=(await poll(b2)).profile;assert((await event(b2,'camp-cook',{recipe:'silverwood-syrup'})).ack.error);assert.deepEqual((await poll(b2)).profile.inventory,berries.inventory);
 assert((await event(hostAgain,'dm-teleport',{zone:'juniper',scope:'all'})).ack.message);
 const juniperFire=zoneInfo('juniper').landmarks.find(l=>l.kind==='camp');await walkBuiltIn([juniperFire.x*16+8,juniperFire.y*16+10]);const beforeBrew=(await poll(b2)).profile;
 const brew=(await event(b2,'camp-cook',{recipe:'silverwood-syrup'})).ack;assert.equal(brew.result,'silverwood-syrup');assert.equal(brew.profile.inventory['silverwood-berries']||0,(beforeBrew.inventory['silverwood-berries']||0)-2);assert.equal(brew.profile.inventory['silverwood-syrup']||0,(beforeBrew.inventory['silverwood-syrup']||0)+1);assert.equal(brew.profile.hp,beforeBrew.hp);assert.equal(brew.profile.gold,beforeBrew.gold);assert((await event(b2,'camp-cook',{recipe:'silverwood-syrup'})).ack.error);
 console.log('PASS actual Juniper hearth brewing uses two owned berries, produces one portable heal, rejects other camps and duplicate action.');

 const wayfarerInn='interior:lanternrest:0',innkeeper=populationFor(wayfarerInn).npcs[0];assert((await event(hostAgain,'dm-teleport',{zone:wayfarerInn,scope:'all'})).ack.message);const innDesk=interiorServicePoint(wayfarerInn);await walkBuiltIn([innDesk.x,innDesk.y]);
 const innGreeting=(await event(b2,'talk-npc',{id:innkeeper.id})).ack;assert(innGreeting.resident&&innGreeting.message.includes(localNpcGreeting(zoneInfo(wayfarerInn),innkeeper,now)));
 console.log('PASS: actual hosted NPC greeting includes deterministic local dialogue and preserves service access.');


 assert((await event(b2,'gather',{id:'trail:0:1:13:7'})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:0:1',scope:'all'})).ack.message);
 await walkBuiltIn([216,92]);const fruit=(await event(b2,'gather',{id:'trail:0:1:13:7'})).ack;
 assert.equal(fruit.item,'jungle-fruit');assert((await event(b2,'gather',{id:'trail:0:1:13:7'})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'interior:emberhaven:3',scope:'all'})).ack.message);
 desk=interiorServicePoint('interior:emberhaven:3');await walkBuiltIn([desk.x,desk.y]);
 assert((await event(b2,'building-service',{id:'supply:mining-pick'})).ack.message);
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:3:2',scope:'all'})).ack.message);
 await walkBuiltIn([120,156]);const crystal=(await event(b2,'gather',{id:'trail:3:2:7:11'})).ack;
 assert.equal(crystal.item,'moon-crystal');assert.equal(crystal.profile.inventory['mining-pick'],1);
 console.log('PASS: actual trails, nearby foraging, remote/cooldown protection, shop pick and reachable mining.');
 // Cinderfall has a physically divided lava gorge, a smithy and a
 // gather/craft loop. No teleport from the trail into the shop.
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:8:2',scope:'all'})).ack.message);
 const fireEntry=interactions('trail:8:2').find(q=>q.volcanic);await walkBuiltIn([fireEntry.x,fireEntry.y]);assert.equal((await event(b2,'interact',{id:fireEntry.id})).ack.player.zone,'district:cinderfall-forge');
 assert((await event(b2,'gather',{id:'district:cinderfall-forge:15:4'})).ack.error);
 const fireShop=interactions('district:cinderfall-forge').find(q=>q.building);assert((await event(b2,'interact',{id:fireShop.id})).ack.error);
 await walkBuiltIn([fireShop.x,fireShop.y]);assert.equal((await event(b2,'interact',{id:fireShop.id})).ack.player.zone,fireShop.destination);
 desk=interiorServicePoint(fireShop.destination);await walkBuiltIn([desk.x,desk.y]);assert((await event(b2,'building-service',{id:'regional:accept'})).ack.message);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 const fireShopExit=interactions(fireShop.destination)[0];await walkBuiltIn([fireShopExit.x,fireShopExit.y]);await event(b2,'interact',{id:fireShopExit.id});
 await walkBuiltIn([232,76]);now+=2000;const ember=(await event(b2,'gather',{id:'district:cinderfall-forge:15:4'})).ack;assert.equal(ember.item,'emberglass');assert((await event(b2,'gather',{id:'district:cinderfall-forge:15:4'})).ack.error);
 await walkBuiltIn([fireShop.x,fireShop.y]);await event(b2,'interact',{id:fireShop.id});await walkBuiltIn([desk.x,desk.y]);const fireBefore=(await poll(b2)).profile;
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.message);const fireAfter=(await poll(b2)).profile;
 assert.equal(fireAfter.xp,fireBefore.xp+195);assert.equal(fireAfter.gold,fireBefore.gold+14);assert.equal(fireAfter.inventory['emberward-salve'],(fireBefore.inventory['emberward-salve']||0)+1);
 assert((await event(b2,'building-service',{id:'regional:complete'})).ack.error);
 await walkBuiltIn([fireShopExit.x,fireShopExit.y]);await event(b2,'interact',{id:fireShopExit.id});
 const fireExit=interactions('district:cinderfall-forge').find(q=>q.destination==='trail:8:2');await walkBuiltIn([fireExit.x,fireExit.y]);assert.equal((await event(b2,'interact',{id:fireExit.id})).ack.player.zone,'trail:8:2');
 console.log('PASS: volcanic gorge bridge crossed, physically entered smithy, gathered unique material, earned authentic epic salve and 195 XP once, returned.');
 // Moonroot, a living-tree shrine unlocked by a physically visited rune sequence.
 assert((await event(hostAgain,'dm-teleport',{zone:'juniper',scope:'all'})).ack.message);
 const woodlandEntry=interactions('juniper').find(q=>q.woodland);assert((await event(b2,'woodland-rune',{id:'seed'})).ack.error);
 await walkBuiltIn([woodlandEntry.x,woodlandEntry.y]);assert.equal((await event(b2,'interact',{id:woodlandEntry.id})).ack.player.zone,'district:moonroot-grove');
 const grove=zoneInfo('district:moonroot-grove'),sealed=interactions(grove.id).find(q=>q.runeGate);
 await walkBuiltIn([sealed.x,sealed.y]);assert((await event(b2,'interact',{id:sealed.id})).ack.error.includes('sealed'));
 await walkBuiltIn([grove.runeClue.x,grove.runeClue.y]);assert((await event(b2,'woodland-rune',{id:'inscription'})).ack.clue);
 assert((await event(b2,'woodland-rune',{id:'bloom'})).ack.error);
 const performRune=async id=>{const r=grove.runeStones.find(q=>q.id===id);await walkBuiltIn([r.x,r.y]);now+=700;return (await event(b2,'woodland-rune',{id})).ack};
 assert.equal((await performRune('sun')).progress.step,0);
 assert.equal((await performRune('seed')).progress.step,1);
 assert.equal((await performRune('bloom')).progress.step,0);
 assert.equal((await performRune('seed')).progress.step,1);
 assert.equal((await performRune('rain')).progress.step,2);
 assert.equal((await poll(b2)).profile.woodlandRunes.step,2,'server persisted private progress');
 assert.equal((await performRune('sun')).progress.step,3);const runeBefore=(await poll(b2)).profile;
 const runeResult=await performRune('bloom');assert(runeResult.progress.solved);assert.equal(runeResult.reward.xp,175);assert.equal(runeResult.profile.xp,runeBefore.xp+175);assert.equal(runeResult.profile.gold,runeBefore.gold+10);
 assert((await performRune('bloom')).unchanged);assert.equal((await poll(b2)).profile.xp,runeBefore.xp+175);assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).woodlandRunes);
 await walkBuiltIn([sealed.x,sealed.y]);assert.equal((await event(b2,'interact',{id:sealed.id})).ack.player.zone,'district:rootheart-sanctum');
 assert((await event(b2,'woodland-rune',{id:'rootheart'})).ack.error);await walkBuiltIn([328,186]);const nectarBefore=(await poll(b2)).profile;assert((await event(b2,'woodland-rune',{id:'rootheart'})).ack.nectar);assert.equal((await poll(b2)).profile.inventory['rootheart-nectar'],(nectarBefore.inventory['rootheart-nectar']||0)+1);assert((await event(b2,'woodland-rune',{id:'rootheart'})).ack.unchanged);assert.equal((await poll(b2)).profile.inventory['rootheart-nectar'],(nectarBefore.inventory['rootheart-nectar']||0)+1);
 const innerExit=interactions('district:rootheart-sanctum')[0];await walkBuiltIn([innerExit.x,innerExit.y]);assert.equal((await event(b2,'interact',{id:innerExit.id})).ack.player.zone,grove.id);
 const groveExit=interactions(grove.id).find(q=>q.destination==='juniper');await walkBuiltIn([groveExit.x,groveExit.y]);assert.equal((await event(b2,'interact',{id:groveExit.id})).ack.player.zone,'juniper');
 console.log('PASS: actual Moonroot grove traversal, sealed sanctuary denial, clue, mistaken order, persistent sequence, one-time reward, private player state and genuine sanctuary return route.');
 // Roadside fairground: the real Worker validates physical range, every
 // release timestamp and shot identity, and pays each ribbon only once.
 assert((await event(hostAgain,'dm-teleport',{zone:'lanternrest',scope:'all'})).ack.message);
 assert((await event(b2,'archery-contest',{action:'start'})).ack.error.includes('archery line'));
 await walkBuiltIn([480,208]);const archeryBefore=(await poll(b2)).profile;
 let archery= (await event(b2,'archery-contest',{action:'start'})).ack;
 assert(archery.round.id);assert((await event(b2,'archery-contest',{action:'release',id:archery.round.id,shot:0})).ack.error.includes('Wait'));
 const shotId=archery.round.id;
 for(const [i,center] of [.40,.62,.37].entries()){
  now=archery.round.readyAt+Math.round(center*4800);
  archery=(await event(b2,'archery-contest',{action:'release',id:shotId,shot:i})).ack;assert.equal(archery.points,3);
  if(i<2){assert((await event(b2,'archery-contest',{action:'release',id:shotId,shot:i})).ack.error);assert.equal((await poll(b2)).profile.archeryContest.round.shots.length,i+1)}
 }
 assert.equal(archery.ribbon,'Gold');assert.equal(archery.total,9);assert.equal(archery.reward.item,'Shortbow:rare');
 const archeryAfter=(await poll(b2)).profile;
 assert.equal(archeryAfter.xp,archeryBefore.xp+125);assert.equal(archeryAfter.gold,archeryBefore.gold+12);assert.equal(archeryAfter.inventory['Shortbow:rare'],(archeryBefore.inventory['Shortbow:rare']||0)+1);
 assert.equal(archeryAfter.archeryContest.best,9);assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).archeryContest);
 assert((await event(b2,'archery-contest',{action:'release',id:shotId,shot:2})).ack.error);
 now+=3200;archery=(await event(b2,'archery-contest',{action:'start'})).ack;const replayId=archery.round.id;
 for(const [i,center] of [.40,.62,.37].entries()){now=archery.round.readyAt+Math.round(center*4800);archery=(await event(b2,'archery-contest',{action:'release',id:replayId,shot:i})).ack;assert.equal(archery.points,3)}
 assert.deepEqual(archery.reward,{xp:0,gold:0});assert.equal((await poll(b2)).profile.inventory['Shortbow:rare'],archeryAfter.inventory['Shortbow:rare']);
 console.log('PASS: actual roadside archery player walks to line, server times three releases, awards gold ribbon/rare bow once, denies stale double release and hides private contest from other players.');
 // Cloudbreak is an actual reachable valley crossing, not a DM teleport into
 // a ride or an immediate shortcut. Travel remains an option beside old hikes.
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:11:1',scope:'all'})).ack.message);
 const ropeBoard=worldInteractions('trail:11:1').find(q=>q.destination==='ride:gondola:0');
 assert(ropeBoard);assert(!(interactions('trail:11:1').some(q=>q.id===ropeBoard.id)));
 assert((await event(b2,'interact',{id:ropeBoard.id})).ack.error.includes('Move closer'));
 await walkBuiltIn([ropeBoard.x,ropeBoard.y]);const ropeBefore=(await poll(b2)).profile;
 const rope=(await event(b2,'interact',{id:ropeBoard.id})).ack;assert.equal(rope.player.zone,'ride:gondola:0');
 assert.equal(rope.player.x,320);assert.equal(rope.player.y,244);assert.equal(rope.player.xp,ropeBefore.xp);
 assert.equal(rope.player.ferryTransit.arriveAt-rope.player.ferryTransit.departAt,23000);
 assert((await event(b2,'move',{zone:'ride:gondola:0',x:350,y:244,facing:'right'})).ack.error);
 assert((await event(b2,'interact',{id:'ride:disembark'})).ack.error.includes('Still travelling'));
 assert((await poll(b2)).profile.ferryTransit.arriveAt===rope.player.ferryTransit.arriveAt);
 now=rope.player.ferryTransit.arriveAt+1;const upper=(await event(b2,'interact',{id:'ride:disembark'})).ack.player;
 assert.equal(upper.zone,'trail:11:2');assert.deepEqual([upper.x,upper.y],[368,144]);assert(!upper.ferryTransit);
 const reverseRope=worldInteractions('trail:11:2').find(q=>q.destination==='ride:gondola:1');
 assert.equal((await event(b2,'interact',{id:reverseRope.id})).ack.player.zone,'ride:gondola:1');
 const onWay=(await poll(b2)).profile;assert((await event(b2,'interact',{id:'ride:disembark'})).ack.error.includes('Still travelling'));
 now=onWay.ferryTransit.arriveAt+1;const lower=(await event(b2,'interact',{id:'ride:disembark'})).ack.player;
 assert.equal(lower.zone,'trail:11:1');assert.deepEqual([lower.x,lower.y],[400,288]);assert(!lower.visited.includes('ride:gondola:1'));
 console.log('PASS: actual Cloudbreak player walks to ropeway station, boards, transit clock prevents early exit, arrives at Cloudbreak Ridge, returns to Silver Snowsteps.');
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:8',scope:'all'})).ack.message);
 const sailGate=worldInteractions('trail:8').find(q=>q.destination==='ride:sailcart:0');assert(sailGate);assert((await event(b2,'interact',{id:sailGate.id})).ack.error.includes('Move closer'));
 await walkBuiltIn([sailGate.x,sailGate.y]);const sailBefore=(await poll(b2)).profile;
 const sail=(await event(b2,'interact',{id:sailGate.id})).ack.player;assert.equal(sail.zone,'ride:sailcart:0');assert.equal(sail.xp,sailBefore.xp);assert.equal(sail.ferryTransit.arriveAt-sail.ferryTransit.departAt,17000);
 assert((await event(b2,'interact',{id:'ride:disembark'})).ack.error.includes('Still travelling'));now=sail.ferryTransit.arriveAt+1;
 const oasis=(await event(b2,'interact',{id:'ride:disembark'})).ack.player;assert.equal(oasis.zone,'trail:8:1');assert.deepEqual([oasis.x,oasis.y],[216,292]);
 const reverseSail=worldInteractions(oasis.zone).find(q=>q.destination==='ride:sailcart:1');const sailBack=(await event(b2,'interact',{id:reverseSail.id})).ack.player;assert.equal(sailBack.zone,'ride:sailcart:1');assert((await event(b2,'interact',{id:'ride:disembark'})).ack.error.includes('Still travelling'));now=sailBack.ferryTransit.arriveAt+1;
 const dunes=(await event(b2,'interact',{id:'ride:disembark'})).ack.player;assert.equal(dunes.zone,'trail:8');assert.deepEqual([dunes.x,dunes.y],[392,260]);assert(!dunes.visited.includes('ride:sailcart:0'));
 console.log('PASS: physical desert sailcart station, both timed wind-driven crossings, early exit denied, safe approach/disembark, no transit discovery or boarding XP.');

 // Minecart is a real mountain shortcut from an established trail station.
 assert((await event(hostAgain,'dm-teleport',{zone:'trail:10:1',scope:'all'})).ack.message);
 const mineGate=worldInteractions('trail:10:1').find(q=>q.destination==='ride:minecart:0');assert(mineGate);await walkBuiltIn([mineGate.x,mineGate.y]);const mineBefore=(await poll(b2)).profile;
 const mine=(await event(b2,'interact',{id:mineGate.id})).ack.player;assert.equal(mine.zone,'ride:minecart:0');assert.equal(mine.xp,mineBefore.xp);assert.equal(mine.ferryTransit.arriveAt-mine.ferryTransit.departAt,18000);assert((await event(b2,'move',{zone:mine.zone,x:355,y:244,facing:'right'})).ack.error);
 assert((await event(b2,'interact',{id:'ride:disembark'})).ack.error.includes('Still travelling'));now=mine.ferryTransit.arriveAt+1;
 const terrace=(await event(b2,'interact',{id:'ride:disembark'})).ack.player;assert.equal(terrace.zone,'lanternterrace');assert.deepEqual([terrace.x,terrace.y],[312,328]);assert(!terrace.ferryTransit);
 const backGate=worldInteractions(terrace.zone).find(q=>q.destination==='ride:minecart:1');const mineBack=(await event(b2,'interact',{id:backGate.id})).ack.player;assert.equal(mineBack.zone,'ride:minecart:1');assert((await event(b2,'interact',{id:'ride:disembark'})).ack.error.includes('Still travelling'));now=mineBack.ferryTransit.arriveAt+1;
 const crystalReturn=(await event(b2,'interact',{id:'ride:disembark'})).ack.player;assert.equal(crystalReturn.zone,'trail:10:1');assert.deepEqual([crystalReturn.x,crystalReturn.y],[232,152]);assert(!crystalReturn.visited.includes('ride:minecart:0'));console.log('PASS: physical Crystal Ledge rail station, server-owned forward/return minecart crossings and preserved walking routes.');


 // Skywatch's star chart is an optional private puzzle in the real upper
 // observatory, not a remotely claimable reward.
 const targetLens=skyLensTarget(bid);assert((await event(b2,'sky-lens',{rings:targetLens})).ack.error);
 assert((await event(hostAgain,'dm-teleport',{zone:'skywatch',scope:'all'})).ack.message);
 const skyDoor=interactions('skywatch').find(q=>q.destination==='interior:skywatch:0');await walkBuiltIn([skyDoor.x,skyDoor.y]);assert.equal((await event(b2,'interact',{id:skyDoor.id})).ack.player.zone,'interior:skywatch:0');
 const skyStair=interactions('interior:skywatch:0').find(q=>q.destination===SKY_LENS_ZONE);await walkBuiltIn([skyStair.x,skyStair.y]);assert.equal((await event(b2,'interact',{id:skyStair.id})).ack.player.zone,SKY_LENS_ZONE);
 assert((await event(b2,'sky-lens',{rings:targetLens})).ack.error.includes('brass observatory'));
 await walkBuiltIn([SKY_LENS_MARK.x,SKY_LENS_MARK.y]);const lensBefore=(await poll(b2)).profile;
 const wrongLens=(await event(b2,'sky-lens',{rings:skyLensStart(bid)})).ack;assert(wrongLens.mistake&&wrongLens.correct===0);assert.equal((await poll(b2)).profile.xp,lensBefore.xp);
 const lensSuccess=(await event(b2,'sky-lens',{rings:targetLens})).ack;assert(lensSuccess.solved);assert.equal(lensSuccess.profile.inventory[SKY_LENS_REWARD],(lensBefore.inventory[SKY_LENS_REWARD]||0)+1);assert.equal(lensSuccess.profile.xp,lensBefore.xp+SKY_LENS_XP);
 assert((await event(b2,'sky-lens',{rings:targetLens})).ack.replay);assert.equal((await poll(b2)).profile.inventory[SKY_LENS_REWARD],lensSuccess.profile.inventory[SKY_LENS_REWARD]);assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).skyLensSolved);
 const lensDown=interactions(SKY_LENS_ZONE)[0];await walkBuiltIn([lensDown.x,lensDown.y]);assert.equal((await event(b2,'interact',{id:lensDown.id})).ack.player.zone,'interior:skywatch:0');
 console.log('PASS: Skywatch physical staircase to observatory lens, wrong/remote rejection, correct chart reward once and private state.');
 // River and oasis views are reachable using real movement, no remote claim
 // or duplicate XP. Other party members never receive the private journal.
 for(const [zone,x,y,name] of [['trail:5:1',248,208,'The Silver Veil of Moonvine'],['trail:8:1',400,272,'Copper Mirror Oasis']]){
  assert((await event(hostAgain,'dm-teleport',{zone,scope:'all'})).ack.message);
  const at=(await poll(b2)).profile;
  if(Math.hypot(at.x-x,at.y-y)>=28)assert((await event(b2,'observe-vista',{})).ack.error);
  await walkBuiltIn([x,y]);const before=(await poll(b2)).profile;
  const gift=(await event(b2,'observe-vista',{})).ack;assert.equal(gift.name,name);assert.equal(gift.reward,35);assert.equal(gift.profile.xp,before.xp+35);
  assert((await event(b2,'observe-vista',{})).ack.replay);assert.equal((await poll(b2)).profile.xp,before.xp+35);
  assert((await poll(b2)).profile.vistaJournal.includes(zone));assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).vistaJournal);
 }
 console.log('PASS: new Moonvine and Copper Oasis lookouts physically reachable, one-time 35 XP and private journals.');
 // Two different botanicals are collected by physically walking to their
 // authored verges. A second harvest is blocked, while held fruit heals.
 for(const [zone,x,y,key,kind] of [['trail:5:2',328,234,'rainleaf-berries','rainleaf'],['trail:3:2',408,234,'frostroot-berries','frostroot']]){
  assert((await event(hostAgain,'dm-teleport',{zone,scope:'all'})).ack.message);
  const node=zone+':forage:'+kind,entry=(await poll(b2)).profile;
  if(Math.hypot(entry.x-x,entry.y-y)>=34)assert((await event(b2,'gather',{id:node})).ack.error);
  await walkBuiltIn([x,y]);now+=2000;const collected=(await event(b2,'gather',{id:node})).ack;assert.equal(collected.item,key);assert.equal(collected.profile.inventory[key],(entry.inventory[key]||0)+1);
  assert((await event(b2,'gather',{id:node})).ack.error);assert(!(await poll(hostAgain)).profile.gatherCooldowns?.[node]);
  const priorHP=collected.profile.hp,priorHunger=collected.profile.hunger;sandboxPosition(bid,{hp:1,hunger:Math.max(0,priorHunger-2)});
  const eaten=(await event(b2,'use-item',{id:key})).ack;assert.match(eaten.message,/Used/);assert(eaten.profile.hp>=2);assert.equal(eaten.profile.inventory[key]||0,entry.inventory[key]||0);
  sandboxPosition(bid,{hp:priorHP,hunger:priorHunger});
 }
 console.log('PASS: actual river and alpine plant collection, remote denial, private regrowth, healing food consumption and no duplicated supply.');

 // Wayfarer Inn's gallery has a discoverable panorama on its existing
 // walkable upper floor. The new view gives one personal reward only.
 assert((await event(hostAgain,'dm-teleport',{zone:'lanternrest',scope:'all'})).ack.message);
 const galleryDoor=interactions('lanternrest').find(q=>q.destination==='interior:lanternrest:0');await walkBuiltIn([galleryDoor.x,galleryDoor.y]);assert.equal((await event(b2,'interact',{id:galleryDoor.id})).ack.player.zone,'interior:lanternrest:0');
 const galleryStair=interactions('interior:lanternrest:0').find(q=>q.destination==='story:lanternrest:0:upper');
 await walkBuiltIn([galleryStair.x,galleryStair.y]);assert.equal((await event(b2,'interact',{id:galleryStair.id})).ack.player.zone,'story:lanternrest:0:upper');
 assert((await event(b2,'observe-vista',{})).ack.error.includes('panoramic window'));
 await walkBuiltIn([320,124]);const galleryBefore=(await poll(b2)).profile,galleryView=(await event(b2,'observe-vista',{})).ack;
 assert.equal(galleryView.name,'Lanterns Along the Caravan Road');assert.equal(galleryView.reward,35);assert.equal(galleryView.profile.xp,galleryBefore.xp+35);
 assert((await event(b2,'observe-vista',{})).ack.replay);assert.equal((await poll(b2)).profile.xp,galleryBefore.xp+35);assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).vistaJournal);
 const galleryDown=interactions('story:lanternrest:0:upper')[0];await walkBuiltIn([galleryDown.x,galleryDown.y]);assert.equal((await event(b2,'interact',{id:galleryDown.id})).ack.player.zone,'interior:lanternrest:0');
 console.log('PASS actual Wayfarer Inn door and stairs, private caravan panorama award and one-time XP, safe descent.');

 // Frostfall lookout: physical watchtower entry, real stair, private
 // one-time observation reward and no remote collection.
 assert((await event(hostAgain,'dm-teleport',{zone:'frostfall',scope:'all'})).ack.message);
 const watchDoor=interactions('frostfall').find(q=>q.destination==='interior:frostfall:3');await walkBuiltIn([watchDoor.x,watchDoor.y]);assert.equal((await event(b2,'interact',{id:watchDoor.id})).ack.player.zone,'interior:frostfall:3');
 const watchStair=interactions('interior:frostfall:3').find(q=>q.destination==='story:frostfall:3:upper');assert(watchStair);
 await walkBuiltIn([watchStair.x,watchStair.y]);assert.equal((await event(b2,'interact',{id:watchStair.id})).ack.player.zone,'story:frostfall:3:upper');
 assert((await event(b2,'observe-vista',{})).ack.error.includes('panoramic window'));
 await walkBuiltIn([320,124]);const watchBefore=(await poll(b2)).profile;
 const watchView=(await event(b2,'observe-vista',{})).ack;assert.equal(watchView.name,'Lanterns Across the White Valley');assert.equal(watchView.reward,35);assert.equal(watchView.profile.xp,watchBefore.xp+35);
 assert((await event(b2,'observe-vista',{})).ack.replay);assert.equal((await poll(b2)).profile.xp,watchBefore.xp+35);assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).vistaJournal);
 const watchDown=interactions('story:frostfall:3:upper')[0];await walkBuiltIn([watchDown.x,watchDown.y]);assert.equal((await event(b2,'interact',{id:watchDown.id})).ack.player.zone,'interior:frostfall:3');
 console.log('PASS actual Frostfall watchtower door and stairs, private named valley vista and one-time award, safe descent.');

 // Lighthouse lookout uses original cottage door and physical stair. Journal
 // stays private; observation is one-time and never granted remotely.
 assert((await event(hostAgain,'dm-teleport',{zone:'gullrock',scope:'all'})).ack.message);
 const lighthouseDoor=interactions('gullrock').find(q=>q.destination==='interior:gullrock:2');await walkBuiltIn([lighthouseDoor.x,lighthouseDoor.y]);assert.equal((await event(b2,'interact',{id:lighthouseDoor.id})).ack.player.zone,'interior:gullrock:2');
 const lighthouseStair=interactions('interior:gullrock:2').find(q=>q.destination==='story:gullrock:2:upper');assert(lighthouseStair);
 await walkBuiltIn([lighthouseStair.x,lighthouseStair.y]);assert.equal((await event(b2,'interact',{id:lighthouseStair.id})).ack.player.zone,'story:gullrock:2:upper');
 assert((await event(b2,'observe-vista',{})).ack.error.includes('panoramic window'));
 await walkBuiltIn([320,124]);const viewBefore=(await poll(b2)).profile;
 const view=(await event(b2,'observe-vista',{})).ack;assert.equal(view.name,'The Lantern Coast');assert.equal(view.reward,35);assert.equal(view.profile.xp,viewBefore.xp+35);
 assert((await event(b2,'observe-vista',{})).ack.replay);assert.equal((await poll(b2)).profile.xp,viewBefore.xp+35);assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).vistaJournal);
 assert((await poll(b2)).profile.vistaJournal.includes('story:gullrock:2:upper'));
 const down=interactions('story:gullrock:2:upper')[0];await walkBuiltIn([down.x,down.y]);assert.equal((await event(b2,'interact',{id:down.id})).ack.player.zone,'interior:gullrock:2');
 console.log('PASS: actual Gullrock cottage and lighthouse stair, walks to panoramic window, vista journal reward only once, private, actual return downstairs.');
 // A living island tide is server-timed, never moves the ocean collision,
 // and gives each character only one shell per cooldown from the actual pool.
 const cottageOut=interactions('interior:gullrock:2').find(q=>q.destination==='gullrock');await walkBuiltIn([cottageOut.x,cottageOut.y]);assert.equal((await event(b2,'interact',{id:cottageOut.id})).ack.player.zone,'gullrock');
 assert((await event(b2,'gather-tidepool',{id:'east-glass'})).ack.error.includes('Walk to'));
 await walkBuiltIn([248,372]);now=Math.ceil(now/72000)*72000+50000;
 const highTide=(await event(b2,'gather-tidepool',{id:'western-shell'})).ack;assert(highTide.error.includes('High tide'));
 now=Math.ceil(now/72000)*72000+5000;const shellBefore=(await poll(b2)).profile;
 const shell=(await event(b2,'gather-tidepool',{id:'western-shell'})).ack;assert.equal(shell.item,'pearl-shell');
 assert.equal(shell.profile.inventory['pearl-shell'],(shellBefore.inventory['pearl-shell']||0)+1);
 assert((await event(b2,'gather-tidepool',{id:'western-shell'})).ack.error.includes('replenishes'));
 assert.equal((await poll(b2)).profile.inventory['pearl-shell'],shell.profile.inventory['pearl-shell']);
 assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).gatherCooldowns);
 console.log('PASS: physical beachcombing, high tide blocks harvest, low tide yields rare shell once per cooldown, private and unchanged ocean collision.');
 // An optional chase through the real marsh bridge, ordinary player inputs only.
 assert((await event(hostAgain,'dm-teleport',{zone:WISP_ZONE,scope:'all'})).ack.message);
 await walkBuiltIn([WISP_MARK.x,WISP_MARK.y]);const wispBefore=(await poll(b2)).profile;
 const startWisp=(await event(b2,'lantern-wisp',{action:'start'})).ack;const wispId=startWisp.profile.lanternWisp.round.id;
 assert((await event(b2,'lantern-wisp',{action:'touch',id:wispId,stage:0})).ack.error.includes('closer'));
 for(const [i,q] of WISP_ANCHORS.entries()){
  await walkBuiltIn([q.x,q.y]);const receipt=(await event(b2,'lantern-wisp',{action:'touch',id:wispId,stage:i})).ack;assert(receipt.message,JSON.stringify(receipt));
  assert((await event(b2,'lantern-wisp',{action:'touch',id:wispId,stage:i})).ack.error);
  if(i===2){assert.equal(receipt.item,WISP_REWARD);assert.equal(receipt.profile.inventory[WISP_REWARD],(wispBefore.inventory[WISP_REWARD]||0)+1);assert.equal(receipt.profile.xp,wispBefore.xp+WISP_XP)}
 }
 assert(!(await poll(hostAgain)).players.find(p=>p.id===bid).lanternWisp);
 assert((await poll(b2)).profile.lanternWisp.claimed);
 console.log('PASS: actual player visits old lantern, walks across Lantern Fen bridge, touches three drifting lights, receives one private gift and XP.');



 // Walk to the DM’s actual cave location, then tune and explicitly start.
 assert((await event(hostAgain,'dm-teleport',{zone:'cave:crystal-vein',scope:'all'})).ack.message);
 const rallyExit=interactions('cave:crystal-vein')[0];await walkBuiltIn([rallyExit.x,rallyExit.y]);
 assert.equal((await event(b2,'interact',{id:rallyExit.id})).ack.player.zone,'trail:10:1');
 await walkBuiltIn([rallyExit.x,rallyExit.y],hostAgain);
 assert.equal((await event(hostAgain,'interact',{id:rallyExit.id})).ack.player.zone,'trail:10:1');
 assert((await poll(hostAgain)).board.encounter.rallySites.some(z=>z.id==='cave:crystal-vein'));
 assert(!(await poll(b2)).board.encounter.rallySites);
 const tuning={...checklist,name:'Crystal Gatekeeper',notes:'Private lore for the tuning room',siteId:'cave:crystal-vein'};
 assert((await event(hostAgain,'encounter',{action:'save',data:{...tuning,siteId:'made-up-zone'}})).ack.error);
 const draftRally=await event(hostAgain,'encounter',{action:'save',data:tuning});assert(draftRally.ack.ok);assert.equal(draftRally.snapshot.board.encounter.draft.siteId,'cave:crystal-vein');
 const originalDraft=draftRally.snapshot.board.encounter.draft;
 assert((await event(b2,'encounter',{action:'save-queue',data:{draft:tuning}})).ack.error);
 assert((await event(hostAgain,'encounter',{action:'save-queue',data:{draft:{...tuning,siteId:'made-up-zone'}}})).ack.error);
 assert((await event(hostAgain,'encounter',{action:'save-queue',data:{draft:{...tuning,enemies:[]}}})).ack.error);
 assert.equal((await poll(hostAgain)).board.encounter.draft.id,originalDraft.id);
 const updatedDraft={...tuning,name:'Crystal Gatekeeper renewed'};
 const queueRace=await Promise.all([event(hostAgain,'encounter',{action:'save-queue',data:{draft:updatedDraft}}),event(hostAgain,'encounter',{action:'save-queue',data:{draft:updatedDraft}})]);
 assert.equal(queueRace.filter(x=>x.ack.ok).length,1);const rally=queueRace.find(x=>x.ack.ok);
 assert.equal(rally.snapshot.board.encounter.draft.name,updatedDraft.name);
 assert.notEqual(rally.snapshot.board.encounter.draft.id,originalDraft.id);
 assert.equal(rally.snapshot.board.encounter.queued.name,updatedDraft.name);
 console.log('PASS: atomic one-click encounter save and queue, rejected bad locations/stats/permissions, simultaneous clicks queue only once.');
 const rallyId=rally.snapshot.board.encounter.id;
 assert.equal(rally.snapshot.board.encounter.location,'Crystal Vein Cavern');assert.equal(rally.snapshot.board.encounter.count,0);assert(!rally.snapshot.board.encounter.ready);assert.equal(rally.snapshot.board.round,0);assert.equal(rally.snapshot.board.encounter.total,1);
 const navigation=(await poll(b2)).board.encounter;assert(!navigation.queued);assert(!JSON.stringify(await poll(b2)).includes('Private lore'));assert.equal(navigation.routeSite,'cave:crystal-vein');assert.match(navigation.routeHint,/^Next:/);assert(!(await poll(c)).board.encounter.routeHint);
 assert((await event(b2,'encounter',{action:'join',data:{id:rallyId}})).ack.error.includes('Walk to'));
 assert((await event(hostAgain,'encounter',{action:'begin',data:{id:rallyId,tuning}})).ack.error.includes('required players'));
 await walkBuiltIn([caveGate.x,caveGate.y]);assert.equal((await event(b2,'interact',{id:caveGate.id})).ack.player.zone,'cave:crystal-vein');
 const waiting=await poll(b2),rallyHost=await poll(hostAgain);assert(waiting.board.encounter.ready&&waiting.board.encounter.joined);assert(!waiting.board.encounter.routeHint);assert(!waiting.board.encounter.routeSite);assert.equal(waiting.board.round,0);assert.equal(rallyHost.board.encounter.party.length,1);assert.equal(rallyHost.board.encounter.layoutParty.length,1);assert.equal(typeof rallyHost.board.encounter.mapAvailable,'boolean');assert(!waiting.board.encounter.party);assert.equal(waiting.board.encounter.layoutParty,undefined);assert.equal(waiting.board.encounter.mapAvailable,undefined);
 const tuned={...tuning,difficulty:8,rewards:{xp:125,gold:13,loot:false},enemies:tuning.enemies.map(e=>({...e,hp:42}))};
 assert((await event(b2,'encounter',{action:'begin',data:{id:rallyId,tuning:tuned}})).ack.error);
 const startedRally=await event(hostAgain,'encounter',{action:'begin',data:{id:rallyId,tuning:tuned}});assert(startedRally.ack.ok,JSON.stringify(startedRally.ack));
 assert.equal(startedRally.snapshot.board.objects.filter(o=>o.label==='Private Sentinel').at(-1).hp,42);assert.equal(startedRally.snapshot.board.round,1);assert.equal(startedRally.snapshot.board.encounter.rewardPreview.xp,125);assert.equal(startedRally.snapshot.board.encounter.rewardPreview.gold,13);assert.equal(startedRally.snapshot.board.encounter.rewardPreview.loot,false);assert.equal(startedRally.snapshot.board.encounter.rewardPreview.legendaryChance,0);assert(startedRally.snapshot.board.encounter.rewardPreview.rated>=1&&startedRally.snapshot.board.encounter.rewardPreview.rated<=10);assert.equal((await poll(b2)).board.encounter.rewardPreview,undefined);
 const hazardBoard=(await poll(hostAgain)).board,hazardEnemy=hazardBoard.objects.find(o=>o.label==='Private Sentinel'&&hazardBoard.encounter.participants.includes(o.id)),hazardInput={preset:'lava',amount:2,targetIds:[hazardEnemy.id]},hazardPreview=previewBattleHazard(hazardBoard,hazardInput);assert(!hazardPreview.error);const hazardPayload={...hazardInput,stamp:hazardPreview.stamp,confirm:true};
 assert.match((await event(b2,'board-hazard',hazardPayload)).ack.error,/Dungeon Master/);
 const hazardRid='hazard-rally-'+rallyId,hazardApplied=await event(hostAgain,'board-hazard',hazardPayload,hazardRid);assert.equal(hazardApplied.ack.count,1,JSON.stringify(hazardApplied.ack));assert.equal(hazardApplied.snapshot.board.objects.find(o=>o.id===hazardEnemy.id).hp,40);assert.equal((await poll(b2)).board.objects.find(o=>o.id===hazardEnemy.id).hp,40);
 const hazardEvents=(await poll(b2)).events.filter(e=>e.event==='board-hazard-result'&&e.data.encounterId===rallyId);assert.equal(hazardEvents.length,1);assert.equal(hazardEvents[0].data.rows[0].hpLost,2);assert(!(await poll(c)).events.some(e=>e.event==='board-hazard-result'));
 const retryHazard=await event(hostAgain,'board-hazard',hazardPayload,hazardRid);assert.equal(retryHazard.ack.count,1);assert.equal(retryHazard.snapshot.board.objects.find(o=>o.id===hazardEnemy.id).hp,40);
 assert.match((await event(hostAgain,'board-hazard',hazardPayload)).ack.error,/changed/);
 const areaBoard=(await poll(hostAgain)).board,areaToken=areaBoard.objects.find(o=>o.id===hazardEnemy.id),area={grid:areaBoard.grid,cx:Math.round(areaToken.x*areaBoard.grid),cy:Math.round(areaToken.y*areaBoard.grid),radius:5},areaInput={preset:'frost',amount:1,targetIds:[areaToken.id],area},areaForecast=previewBattleHazard(areaBoard,areaInput);assert(!areaForecast.error,JSON.stringify(areaForecast));assert(areaBoard.hazardEligibleIds.includes(areaToken.id));assert.equal((await poll(b2)).board.hazardEligibleIds,undefined);
 const areaHit=await event(hostAgain,'board-hazard',{...areaInput,stamp:areaForecast.stamp,confirm:true});assert.equal(areaHit.ack.count,1,JSON.stringify(areaHit.ack));assert.equal(areaHit.snapshot.board.objects.find(o=>o.id===areaToken.id).hp,39);
 const savedBoard=(await poll(hostAgain)).board,savedInput={preset:'lightning',amount:9,targetIds:[areaToken.id],savingThrow:{onSuccess:'half',results:[{id:areaToken.id,passed:true}]}},savedPlan=previewBattleHazard(savedBoard,savedInput);assert.equal(savedPlan.rows[0].damage,4);
 assert.match((await event(b2,'board-hazard',{...savedInput,stamp:savedPlan.stamp,confirm:true})).ack.error,/Dungeon Master/);
 assert.match((await event(hostAgain,'board-hazard',{...savedInput,savingThrow:{...savedInput.savingThrow,onSuccess:'none'},stamp:savedPlan.stamp,confirm:true})).ack.error,/changed/);
 const savedHit=await event(hostAgain,'board-hazard',{...savedInput,stamp:savedPlan.stamp,confirm:true});assert.equal(savedHit.ack.count,1);assert.equal(savedHit.snapshot.board.objects.find(o=>o.id===areaToken.id).hp,35);
 const eventSave=(await poll(b2)).events.filter(e=>e.event==='board-hazard-result'&&e.data.encounterId===rallyId).at(-1);assert.equal(eventSave.data.rows[0].saveResult,'passed');assert.equal(eventSave.data.rows[0].hpLost,4);
 const avoidBoard=(await poll(hostAgain)).board,avoid={...savedInput,savingThrow:{...savedInput.savingThrow,onSuccess:'none'}},avoidPlan=previewBattleHazard(avoidBoard,avoid);assert.equal(avoidPlan.rows[0].damage,0);
 const avoided=await event(hostAgain,'board-hazard',{...avoid,stamp:avoidPlan.stamp,confirm:true});assert.equal(avoided.ack.count,1);assert.equal(avoided.snapshot.board.objects.find(o=>o.id===areaToken.id).hp,35);
 console.log('PASS hazard save success half/no damage, permission and authoritative outcome broadcast.');
 const cinematicInput={encounterId:rallyId,preset:'fog',duration:4,title:'Mist descends',message:'Fog settles.'};
 assert.match((await event(b2,'board-scene-cue',cinematicInput)).ack.error,/Dungeon Master/);
 assert.match((await event(hostAgain,'board-scene-cue',{...cinematicInput,encounterId:'old'})).ack.error,/changed/);
 const sceneReceipt=await event(hostAgain,'board-scene-cue',cinematicInput,'battle-scene-'+rallyId);assert.equal(sceneReceipt.ack.count,2,JSON.stringify(sceneReceipt.ack));assert.equal(sceneReceipt.snapshot.board.objects.find(o=>o.id===areaToken.id).hp,35);assert.equal(sceneReceipt.snapshot.board.round,1);
 const scenePublic=(await poll(b2)).events.filter(e=>e.event==='board-scene-cue-result');assert.equal(scenePublic.length,1);assert.equal(scenePublic[0].data.title,'Mist descends');assert(!(await poll(c)).events.some(e=>e.event==='board-scene-cue-result'));
 assert.match((await event(hostAgain,'board-scene-cue',cinematicInput)).ack.error,/fade/);
 const repeatedScene=await event(hostAgain,'board-scene-cue',cinematicInput,'battle-scene-'+rallyId);assert.equal(repeatedScene.ack.cue.cueId,sceneReceipt.ack.cue.cueId);
 console.log('PASS active encounter cinematic cues, DM-only, scoped party broadcast, receipt, cooldown, no HP/turn change.');
 const beforeWolfJournal=(await poll(b2)).profile.creatureJournal?.wolf||{faced:0,defeated:0};const waveBoard=(await poll(hostAgain)).board,waveInput={encounterId:rallyId,preset:'wolf',difficulty:3,count:2,side:'auto',name:'Dusk Wolf'},wavePlan=reinforcementPreview(waveBoard,waveInput);assert(!wavePlan.error,JSON.stringify(wavePlan));assert.match((await event(b2,'board-reinforcements-preview',waveInput)).ack.error,/Dungeon Master/);const waveForecast=await event(hostAgain,'board-reinforcements-preview',waveInput);assert.equal(waveForecast.ack.stamp,wavePlan.stamp);assert(waveForecast.ack.rating>=1&&waveForecast.ack.rating<=10);assert.equal(waveForecast.ack.rewards.xp,125);assert.equal(waveForecast.ack.rewards.gold,13);assert.equal(waveForecast.snapshot.board.encounter.enemyCount,1);
 const wavePayload={...waveInput,stamp:wavePlan.stamp,confirm:true,expectedRating:waveForecast.ack.rating};assert.match((await event(hostAgain,'board-reinforcements',{...wavePayload,expectedRating:99})).ack.error,/difficulty changed/);
 assert.match((await event(b2,'board-reinforcements',wavePayload)).ack.error,/Dungeon Master/);
 const waveReceipt=await event(hostAgain,'board-reinforcements',wavePayload,'wave-'+rallyId);assert.equal(waveReceipt.ack.count,2,JSON.stringify(waveReceipt.ack));assert.equal(waveReceipt.ack.rating,waveForecast.ack.rating);
 const afterWave=waveReceipt.snapshot.board;assert.equal(afterWave.encounter.enemyCount,3);assert.equal(afterWave.activeTurn,waveBoard.activeTurn);assert.equal(afterWave.round,waveBoard.round);assert.equal(afterWave.turnSequence,waveBoard.turnSequence);assert.equal(afterWave.objects.find(o=>o.id===areaToken.id).hp,35);
 const newTokens=afterWave.objects.filter(o=>o.reinforcement&&o.label.startsWith('Dusk Wolf'));assert.equal(newTokens.length,2);assert(newTokens.every(o=>afterWave.encounter.participants.includes(o.id)));
 const waveGuest=await poll(b2);assert.equal(waveGuest.board.encounter.reinforcementConfig,undefined);assert(waveGuest.board.objects.filter(o=>o.reinforcement).length===2);let waveEvent=waveGuest.events.find(e=>e.event==='board-reinforcements-result');assert(waveEvent&&waveEvent.data.tokens.length===2);assert.equal(waveEvent.data.rating,undefined);assert(!(await poll(c)).events.some(e=>e.event==='board-reinforcements-result'));
 const waveReplay=await event(hostAgain,'board-reinforcements',wavePayload,'wave-'+rallyId);assert.equal(waveReplay.ack.count,2);assert.equal(waveReplay.snapshot.board.encounter.enemyCount,3);assert((await event(hostAgain,'board-reinforcements',wavePayload)).ack.error);
 console.log('PASS DM-only confirmed reinforcements preserve current turn, append two initiative participants and reject stale/duplicate additions.');
 const journalWave=(await poll(b2));assert.equal(journalWave.profile.creatureJournal.wolf.faced,beforeWolfJournal.faced+2);assert.equal(journalWave.profile.creatureJournal.wolf.defeated,beforeWolfJournal.defeated);assert(journalWave.profile.creatureJournal.guardian.faced>=1);assert(journalWave.players.every(p=>!Object.hasOwn(p,'creatureJournal')));assert((await poll(hostAgain)).board.partyRoster.every(p=>!Object.hasOwn(p,'creatureJournal')));
 const killBoard=(await poll(hostAgain)).board,killWolf={preset:'lava',amount:50,targetIds:[newTokens[0].id]},killPlan=previewBattleHazard(killBoard,killWolf);const wolfKilled=await event(hostAgain,'board-hazard',{...killWolf,stamp:killPlan.stamp,confirm:true},'journal-defeat-'+rallyId);assert.equal(wolfKilled.ack.count,1);
 const journalKill=(await poll(b2)).profile.creatureJournal.wolf;assert.equal(journalKill.faced,beforeWolfJournal.faced+2);assert.equal(journalKill.defeated,beforeWolfJournal.defeated+1);
 assert.equal((await event(hostAgain,'board-hazard',{...killWolf,stamp:killPlan.stamp,confirm:true},'journal-defeat-'+rallyId)).ack.count,1);assert.equal((await poll(b2)).profile.creatureJournal.wolf.defeated,beforeWolfJournal.defeated+1);
 console.log('PASS real Worker creature journal, private sighting and defeat counts, replay exactly once.');
 assert.equal((await poll(c)).board.encounter.phase,'idle');assert((await event(hostAgain,'encounter',{action:'end',data:{id:rallyId}})).ack.ok);
 console.log('PASS DM-only arena hazard, exact health forecast, player projection, replay receipt and stale preview protection.');
 console.log('PASS: world placement creation stays private; actual cave travel gates encounter, hidden pre-fight tuning and explicit DM start.');
 const authored='World: Placement test\nQuest: Follow the gold trail | cave:crystal-vein\nBoss: Night Warden | cave:crystal-vein\nBoss notes: private phase two\nItem: Hidden remedy | cave:crystal-vein';
 assert((await event(hostAgain,'dm-world-draft',{action:'save',source:authored})).ack.message);
 assert((await event(b2,'dm-world-placement',{action:'list'})).ack.error);
 const placements=(await event(hostAgain,'dm-world-placement',{action:'list'})).ack.rows;
 assert.equal(placements.length,3);assert(placements.every(x=>x.choices.length===1));
 const activate=(kind,extra={})=>event(hostAgain,'dm-world-placement',{action:'activate',ref:placements.find(x=>x.kind===kind).ref,siteId:'cave:crystal-vein',...extra});
 assert((await activate('quest')).ack.message);assert((await activate('quest')).ack.error);
 assert((await activate('item',{item:'Longsword:mythic'})).ack.error);assert((await activate('item',{item:'potion'})).ack.message);
 const localCache=(await poll(b2)).board.placementCaches[0];assert.equal(localCache.name,'Hidden remedy');assert.equal((await poll(c)).board.placementCaches.length,0);
 const cExit=interactions('cave:crystal-vein')[0];await walkBuiltIn([cExit.x,cExit.y]);assert.equal((await event(b2,'interact',{id:cExit.id})).ack.player.zone,'trail:10:1');
 assert((await event(b2,'claim-placement-cache',{id:localCache.id})).ack.error);assert.equal((await poll(b2)).board.placementCaches.length,0);
 await walkBuiltIn([caveGate.x,caveGate.y]);assert.equal((await event(b2,'interact',{id:caveGate.id})).ack.player.zone,'cave:crystal-vein');
 assert((await event(b2,'quest-journal',{})).ack.quests.some(q=>q.title==='Follow the gold trail'&&q.status==='complete'));
 const anchor=teleportSpots('cave:crystal-vein',1)[0];await walkBuiltIn([anchor.x,anchor.y]);assert((await poll(b2)).board.placementCaches[0].near);
 const oldPotion=(await poll(b2)).profile.inventory.potion||0,claim=await event(b2,'claim-placement-cache',{id:localCache.id});assert.equal(claim.ack.item,'potion');assert.equal(claim.ack.profile.inventory.potion,oldPotion+1);
 assert((await event(b2,'claim-placement-cache',{id:localCache.id})).ack.error);assert.equal((await poll(b2)).board.placementCaches.length,0);
 await walkBuiltIn([caveGate.x,caveGate.y],hostAgain);assert.equal((await event(hostAgain,'interact',{id:caveGate.id})).ack.player.zone,'cave:crystal-vein');await walkBuiltIn([anchor.x,anchor.y],hostAgain);assert(!(await poll(hostAgain)).board.placementCaches.some(x=>x.id===localCache.id));assert((await event(hostAgain,'claim-placement-cache',{id:localCache.id})).ack.error.includes('already'));
 const livePlan=(await event(hostAgain,'dm-world-placement',{action:'list'})).ack.liveRows;
 const cached=livePlan.find(p=>p.type==='item'),authoredQuest=livePlan.find(p=>p.type==='quest');
 const editCache={action:'edit-live',id:cached.id,name:'Traveler’s remedy',siteId:'emberhaven',paused:true};
 assert((await event(b2,'dm-world-placement',editCache)).ack.error);
 assert((await event(hostAgain,'dm-world-placement',editCache)).ack.message.includes('paused'));
 await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'});
 assert(!(await poll(b2)).board.placementCaches.some(x=>x.id===cached.id));assert((await event(b2,'claim-placement-cache',{id:cached.id})).ack.error);
 assert((await event(hostAgain,'dm-world-placement',{...editCache,paused:false})).ack.message.includes('history'));
 assert((await event(b2,'claim-placement-cache',{id:cached.id})).ack.error);
 const reloaded=(await event(hostAgain,'dm-world-placement',{action:'list'})).ack.liveRows.find(x=>x.id===cached.id);assert.equal(reloaded.claimed,1);assert.equal(reloaded.siteId,'emberhaven');
 const reviseQuest={action:'edit-live',id:authoredQuest.id,name:'Follow the copper trail',siteId:'emberhaven',description:'Ask the harbor guide for a letter.'};
 assert((await event(hostAgain,'dm-world-placement',reviseQuest)).ack.message.includes('completions'));
 const revised=(await event(b2,'quest-journal',{})).ack.quests.find(q=>q.title===reviseQuest.name);
 assert.equal(revised.status,'complete');assert.equal(revised.description,reviseQuest.description);
 await event(hostAgain,'dm-teleport',{zone:'cave:crystal-vein',scope:'all'});
 console.log('PASS: live quest revisions retain completion; cache moves and pause preserve one-time claims.');
 const oldDraft=(await poll(hostAgain)).board.encounter.draft.id,boss=await activate('boss',{preset:'drake'});
 assert.equal(boss.snapshot.board.encounter.queued.enemies[0].preset,'drake');assert.equal(boss.snapshot.board.encounter.queued.notes,'private phase two');assert.equal(boss.snapshot.board.encounter.draft.id,oldDraft);
 const memberBoss=(await poll(b2)).board.encounter;assert(memberBoss.ready&&memberBoss.joined);assert(!JSON.stringify(await poll(b2)).includes('private phase two'));assert.equal(memberBoss.name,'Night Warden');
 assert((await event(hostAgain,'encounter',{action:'end',data:{id:memberBoss.id}})).ack.ok);
 console.log('PASS: authored quests, creature rally and proximity-gated caches are playable; no private notes, repeated claims or Mythic cache grants.');
 const wayZone='trail:0:2',wayDoor=interactions(wayZone).find(g=>g.building?.kind==='shop');
 assert((await event(hostAgain,'dm-teleport',{zone:wayZone,scope:'all'})).ack.message);
 assert((await event(b2,'interact',{id:wayDoor.id})).ack.error);
 await walkBuiltIn([wayDoor.x,wayDoor.y]);assert.equal((await event(b2,'interact',{id:wayDoor.id})).ack.player.zone,wayDoor.destination);
 const wayDesk=interiorServicePoint(wayDoor.destination);await walkBuiltIn([wayDesk.x,wayDesk.y]);
 const initialRation=(await poll(b2)).profile.inventory.ration||0,wayPurchase=await event(b2,'building-service',{id:'buy-ration'});assert(wayPurchase.ack.message,JSON.stringify(wayPurchase.ack));
 assert.equal((await poll(b2)).profile.inventory.ration,initialRation+1);
 const wayExit=interactions(wayDoor.destination)[0];await walkBuiltIn([wayExit.x,wayExit.y]);assert.equal((await event(b2,'interact',{id:wayExit.id})).ack.player.zone,wayZone);
 console.log('PASS: real walk to enterable roadside provisioner, purchase at resident desk, and reciprocal exit.');

 {
 const stock=stableAnimals('emberhaven')[0];
 assert((await event(hostAgain,'dm-teleport',{zone:'emberhaven',scope:'all'})).ack.message);
 for(const [pid,cookie] of [[aid,hostAgain],[bid,b2]]){await walkBuiltIn([stock.x,stock.y],cookie);sandboxPosition(pid,{gold:100});}
 const price=(await poll(hostAgain)).board.companions.find(a=>a.id===stock.id).price;
 const competingAnimals=await Promise.all([event(hostAgain,'companion-action',{action:'buy',id:stock.id,price}),event(b2,'companion-action',{action:'buy',id:stock.id,price})]);
 assert.equal(competingAnimals.filter(x=>x.ack.profile?.companion?.id===stock.id).length,1);
 assert.equal(competingAnimals.filter(x=>x.ack.error).length,1);
 const owner=competingAnimals[0].ack.profile?.companion?hostAgain:b2,other=owner===hostAgain?b2:hostAgain;
 assert.equal((await poll(owner)).profile.gold,100-price);assert.equal((await poll(other)).profile.gold,100);
 assert.equal((await event(owner,'companion-action',{action:'rename',id:stock.id,name:'Moonwind'})).ack.profile.companion.name,'Moonwind');
 assert((await event(other,'companion-action',{action:'rename',id:stock.id,name:'No'})).ack.error);
 assert(!(await poll(other)).board.companions.find(x=>x.id===stock.id).handler);
 assert(!(await poll(other)).board.companions.find(x=>x.id===stock.id).inventory);
 assert(!(await poll(c)).profile?.companion);
 const beforePraise=(await poll(owner)).profile,gesture=await event(owner,'companion-action',{action:'praise',id:stock.id});
 assert.match(gesture.ack.message,/Moonwind enjoys your attention/);
 assert.deepEqual(gesture.ack.profile.companion,beforePraise.companion);assert.equal(gesture.ack.profile.gold,beforePraise.gold);assert.equal(gesture.ack.profile._lastCompanionPraise,undefined);
 assert((await event(other,'companion-action',{action:'praise',id:stock.id})).ack.error);
 assert((await poll(other)).events.some(e=>e.event==='companion-praise'&&e.data.id===stock.id));assert(!(await poll(c)).events.some(e=>e.event==='companion-praise'&&e.data.id===stock.id));
 console.log('PASS: companion purchase race is exclusive, exact gold, persisted owner/name, private pack, same-zone petting and campaign isolation.');
 }

 {
  const ground='interior:highspire:2',spiral='story:highspire:2:spiral',upper='story:highspire:2:upper',dungeon='story:highspire:2:dungeon';
  assert((await event(hostAgain,'dm-teleport',{zone:ground,scope:'all'})).ack.message);
  const stair=interactions(ground).find(g=>g.destination===spiral);
  assert((await event(b2,'interact',{id:stair.id})).ack.error);
  async function walkStory(dest){const from=(await poll(b2)).profile.zone,g=interactions(from).find(g=>g.destination===dest);assert(g);await walkBuiltIn([g.x,g.y]);const r=await event(b2,'interact',{id:g.id});assert.equal(r.ack.player.zone,dest,JSON.stringify(r.ack));}
  await walkStory(spiral);
  const summit=interactions(spiral).find(g=>g.destination===upper);assert((await event(b2,'interact',{id:summit.id})).ack.error);
  await walkStory(upper);const point=interiorServicePoint(upper);await walkBuiltIn([point.x,point.y]);assert((await event(b2,'building-service',{id:'study'})).ack.message);
  await walkStory(spiral);await walkStory(ground);await walkStory(dungeon);
  const chest=populationFor(dungeon).caches[0];assert(chest);await walkBuiltIn([chest.x,chest.y]);assert.equal((await event(b2,'claim-loot',{id:chest.id})).ack.lootId,chest.id);assert((await event(b2,'claim-loot',{id:chest.id})).ack.error);await walkStory(ground);
  console.log('PASS: actual Worker walks spiral stair into war room, studies, reverses, opens dungeon cache once and exits.');
 }
 now+=31*24*60*60*1000;assert.equal((await req('/api/poll',{cookie:hostAgain})).status,401);

 console.log('PASS: invite → personal accounts → host/join, salted peppered password hashes, campaign roles and isolated maps/events/membership, private profiles, CAS concurrent markers/chat, board walk/interior/shop, server collision/travel, logout/relogin persistence beyond gate expiry, account session expiry, legacy database untouched');
}finally{Date.now=nativeNow;db.close()}
