import {maimCarryUsed,effectiveCarryLimit} from '../shared/maim.js';
import {recoverInteriorPosition} from '../shared/map.js';
// Cloudflare Worker ESM campaign entry point. Public assets remain gated; no third-party
// login, remote DB, tunnel, or runtime Node process required. All secrets are bindings.
import {inferWorldOutline,formatOutline,saveWorldDraft,worldPlanFromForm,worldPlanLines} from '../shared/world-draft.js';
import {extractPDFText} from './pdf-text.js';
import {ASSETS} from './assets.js';
import {freshRealm,realmEvent,snapshot,privateProfile,roster} from './realm.js';
import {campaignRules} from '../shared/rules.js';
import {setupRealmInvites} from './invite-script.js';

const encoder=new TextEncoder();
const accountTtl=30*24*60*60*1000;
// Cloudflare production WebCrypto is capped at 100,000 PBKDF2 iterations. A dedicated
// high-entropy server-only HMAC pepper additionally protects password hashes against
// database-only compromise; do not rotate it without a migration/recovery plan.
const rounds=100000;
const noCache={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8',...noCache,...headers}});
const hex=x=>Array.from(x,v=>v.toString(16).padStart(2,'0')).join('');
const rand=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const digest=async v=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof v==='string'?encoder.encode(v):v)));
async function secretEquals(text,secret){if(typeof text!=='string'||typeof secret!=='string'||text.length>512||!secret)return false;const [a,b]=await Promise.all([digest(text),digest(secret)]);let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
function sameOrigin(req){return req.headers.get('origin')===new URL(req.url).origin}
function portalAllowed(req,env){
 const origin=req.headers.get('origin');if(!origin)return false;
 return sameOrigin(req)||(env.PORTAL_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean).includes(origin)
}
const redirect=(to,cookie)=>new Response(null,{status:303,headers:{Location:to,...noCache,...(cookie?{'Set-Cookie':cookie}:{})}});
const cookie=(name,token,maxAge)=>name+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax'+(maxAge===null||maxAge===undefined?'':'; Max-Age='+maxAge);
async function body(req,limit){
 const len=Number(req.headers.get('content-length')||0);if(len>limit)throw new Error('payload-too-large');
 const reader=req.body?.getReader();if(!reader)return '';
 const decoder=new TextDecoder();let n=0,s='';while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>limit){await reader.cancel();throw new Error('payload-too-large')}s+=decoder.decode(value,{stream:true})}return s+decoder.decode()
}
const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pageSecurity="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
function accessPage(heading,content,note='',status=200){
 const markup='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DNDonline · '+escapeHTML(heading)+'</title><link rel="icon" type="image/svg+xml" sizes="96x96" href="/favicon.svg?v=5"><meta name="description" content="DNDonline: a multiplayer pixel-art tabletop adventure. Sign in, host a campaign or join friends with their campaign code."><meta property="og:type" content="website"><meta property="og:site_name" content="DNDonline"><meta property="og:title" content="DNDonline"><meta property="og:description" content="Gather your party. Explore an enchanted world together."><meta property="og:url" content="https://dnd.sankrillion.com/"><meta property="og:image" content="https://dnd.sankrillion.com/social-card.jpg?v=1"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="DNDonline logo over a moonlit pixel-art forest, lake and mountains"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="DNDonline"><meta name="twitter:image" content="https://dnd.sankrillion.com/social-card.jpg?v=1"><style>*{box-sizing:border-box}body{margin:0;color:#f1dfb0;font:16px ui-monospace,monospace;background:radial-gradient(ellipse at 50% 25%,#284a3f,#0e211e 70%);min-height:100svh;display:grid;place-items:center;padding:18px}main{width:min(460px,100%);padding:30px;border:1px solid #63846a;border-radius:12px;background:#183129;box-shadow:0 18px 80px #0c1713}h1{font-size:34px;margin:0 0 12px}h2{font-size:21px;margin:8px 0}p{line-height:1.5;color:#c8c4aa}form{display:grid;gap:12px;margin:15px 0}input,select,textarea,button,.button{font:inherit;padding:13px;border-radius:6px}input,select,textarea{border:1px solid #63846a;background:#10231c;color:#f7e6be;min-width:0;width:100%}button,.button{display:block;text-align:center;background:#ddbd75;border:0;color:#14251c;font-weight:bold;cursor:pointer;text-decoration:none}a{color:#e9c981}.note{color:#f4a888}.secondary{background:#29483a;color:#f1dfb0;border:1px solid #6c8a6b}.box{padding:18px 0;border-top:1px solid #54715c}.key{padding:12px;border:1px dashed #b79e67;letter-spacing:.2em;background:#10231c;color:#f9df9b;font-weight:bold;user-select:all;overflow-wrap:anywhere}.realm-invite{margin-top:10px}.invite-toggle,.invite-copy{width:100%;padding:8px}.invite-details[hidden]{display:none}.invite-details .key{margin:7px 0}.rule-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rule-grid label{display:grid;gap:6px;font-size:13px}.rule-grid select,.rule-grid input{width:100%}.sub{font-size:13px}@media(max-width:390px){.rule-grid{grid-template-columns:1fr}}.tag{font-size:13px;letter-spacing:.1em;color:#b7c5a3}.remember-switch{display:flex;align-items:center;gap:12px;color:#cbd7bc;font-size:14px}.remember-switch input{appearance:none;width:39px;height:22px;position:relative;background:#172f26;border:1px solid #7b9374;border-radius:999px;padding:0;flex:0 0 39px}.remember-switch input::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#e2d9b0;transition:transform .15s}.remember-switch input:checked{background:#507a55}.remember-switch input:checked::after{transform:translateX(17px);background:#ffdc98}.realm-card{border:1px solid #728c695c;border-radius:10px;margin:12px 0;padding:13px;background:#203a2d}.realm-card h2{margin:0 0 3px}.realm-card form{margin:10px 0 0}.realm-card small{color:#b6c6aa}.current-realm{border-color:#d4b877}</style></head><body><main><p class="tag">THE COASTAL REALM</p><h1>'+escapeHTML(heading)+'</h1>'+(note?'<p class="note" role="alert">'+escapeHTML(note)+'</p>':'')+content+'</main></body></html>';
 return new Response(markup,{status,headers:{'Content-Type':'text/html; charset=utf-8',...noCache,'Content-Security-Policy':pageSecurity,...(['Your realms','Choose a campaign','Campaign settings','Development requests'].includes(heading)?{'X-Robots-Tag':'noindex, nofollow'}:{})}})
}
function accountPage(mode='login',note='',status=200){
 const signup=mode==='register';
 return accessPage(signup?'Create your account':'Welcome back', '<p>'+(signup?'Create a personal username and a unique password. Your characters and saved realms stay linked to this account.':'Sign into your personal DNDonline account.')+'</p><form method="post" action="/account/'+(signup?'register':'login')+'"><label for="username">Username</label><input id="username" name="username" type="text" minlength="3" maxlength="24" autocomplete="username" autocapitalize="none" required autofocus><label for="password">Password</label><input id="password" name="password" type="password" '+(signup?'minlength="8" ':'')+'maxlength="128" required autocomplete="'+(signup?'new-password':'current-password')+'"><label class="remember-switch"><input type="checkbox" name="remember" value="1"> Remember me on this device</label><button type="submit">'+(signup?'Create account':'Sign in')+'</button></form>'+(signup?'<p>Already registered? <a href="/account?mode=login">Sign in.</a></p>':'<p>New to the realm? <a href="/account?mode=register">Create an account.</a></p>')+'<p class="sub">Use a unique password of at least eight characters. Never reuse your school or other account password.</p>',note,status);
}
async function campaignPage(env,session,note='',status=200){
 const user=escapeHTML(session.username),signout='<form method="post" action="/logout"><button class="secondary" type="submit">Sign out</button></form>';
 const rows=(await env.DB.prepare('SELECT c.id,c.name,CASE WHEN c.host_account_id=? THEN 1 ELSE 0 END AS dm,m.joined_at FROM dnd_realm_memberships m JOIN dnd_campaigns c ON c.id=m.campaign_id WHERE m.account_id=? ORDER BY m.joined_at DESC,c.name').bind(session.client_id,session.client_id).all()).results||[];
 const cards=rows.map(row=>'<div class="realm-card '+(row.id===session.campaign_id?'current-realm':'')+'"><h2>'+escapeHTML(row.name)+'</h2><small>'+ (row.dm?'Dungeon Master':'adventurer')+(row.id===session.campaign_id?' · Last selected':'')+'</small>'+(row.dm?'<div class="realm-invite" data-realm="'+row.id+'"><button type="button" class="secondary invite-toggle" aria-expanded="false">Invite</button><div class="invite-details" hidden><p class="key" aria-label="Campaign join code"></p><button type="button" class="secondary invite-copy">Copy join code</button></div><small class="invite-status" role="status" aria-live="polite"></small></div>':'')+'<form method="post" action="/campaign/select"><input type="hidden" name="realm" value="'+row.id+'"><button type="submit">Load realm</button></form></div>').join('');
 const canHost=rows.length<30;
 return accessPage(rows.length?'Your realms':'Choose a campaign','<p>Welcome, <strong>'+user+'</strong>. Your characters and progress are saved separately in every realm.</p><h2>Saved realms</h2>'+(cards||'<p>No saved realms yet.</p>')+'<div class="box"><h2>Join a new realm</h2><form method="post" action="/campaign/join"><label for="join-code">Host’s 8-character code</label><input id="join-code" name="code" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false" required><button class="secondary" type="submit">Join new realm</button></form></div>'+(canHost?'<div class="box"><h2>Host a campaign</h2><p>Create a realm for your friends.</p><a class="button" href="/campaign/setup">Host campaign</a><p class="sub">Set the starting level, progression and world rules first.</p></div>':'')+(rows.some(row=>row.dm)?'<script src="/invite-copy.js" defer></script>':'')+signout,note,status)
}
function campaignSetup(note='',status=200){
 const number=(label,key,value,min,max)=>'<label>'+label+'<input type="number" name="'+key+'" value="'+value+'" min="'+min+'" max="'+max+'" required></label>';
 const toggle=(label,key)=>'<label>'+label+'<select name="'+key+'"><option value="on">Enabled</option><option value="off">Disabled</option></select></label>';
 return accessPage('Campaign settings','<p>Shape your realm before your friends join. These settings apply to new characters in this campaign.</p><form method="post" action="/campaign/host"><label for="campaign-name">Campaign name</label><input id="campaign-name" name="name" maxlength="60" placeholder="The Coastal Realm" autocomplete="off"><div class="box"><h2>Character progression</h2><div class="rule-grid">'+number('Starting level','startLevel',1,1,20)+number('Level cap','maxLevel',20,1,20)+toggle('Subclasses','subclasses')+toggle('Multiclassing','multiclass')+'</div><p class="sub">Subclasses unlock at class level 3. Multiclassing requires total level 5 and ability prerequisites.</p><label for="progression">Leveling style</label><select id="progression" name="progression"><option value="xp">Experience points</option><option value="milestone">DM-granted milestones</option></select></div><div class="box"><h2>Travel & supplies</h2><div class="rule-grid">'+number('Starting gold (GP)','startingGold',15,0,5000)+number('Starting rations','startingRations',3,0,99)+toggle('Hunger tracking','hunger')+'</div><p class="sub">Survival tracking and the level-5 multiclass limit are realm-specific rules, not official tabletop requirements.</p></div><div id="campaign-world-plan"></div><script type="module" src="/src/world-plan-ui.js"></script><button type="submit">Create campaign</button><a class="button secondary" href="/campaign">Back</a></form>',note,status)
}
function parseCampaignSettings(form){
 const settings={};
 for(const key of ['startLevel','maxLevel','startingGold','startingRations']){if(form.has(key)){const str=form.get(key);if(!/^\d{1,4}$/.test(str))return null;settings[key]=Number(str)}}
 for(const key of ['subclasses','multiclass','hunger']){if(form.has(key)){const str=form.get(key);if(!['on','off'].includes(str))return null;settings[key]=str==='on'}}
 if(form.has('progression')){if(!['xp','milestone'].includes(form.get('progression')))return null;settings.progression=form.get('progression')}
 const normalized=campaignRules(settings);
 // Reject out-of-range settings rather than silently accepting surprising values.
 if(Object.keys(settings).some(key=>settings[key]!==normalized[key]))return null;
 return normalized
}
function cookieToken(req,name){return new RegExp('(?:^|;\\s*)'+name+'=([a-f0-9]{64})(?:;|$)').exec(req.headers.get('cookie')||'')?.[1]||null}
async function auth(req,env){
 const token=cookieToken(req,'dnd_account_session');if(!token)return null;
 return env.DB.prepare(
  'SELECT s.token_hash,s.account_id AS client_id,s.expires_at,s.last_seen,a.username,m.campaign_id,old.campaign_id AS legacy_campaign_id,c.name AS campaign_name,c.join_code AS campaign_code,c.host_account_id AS host_id,CASE WHEN c.host_account_id=a.id THEN 1 ELSE 0 END AS dm FROM dnd_account_sessions s JOIN dnd_accounts a ON a.id=s.account_id LEFT JOIN dnd_memberships old ON old.account_id=a.id LEFT JOIN dnd_session_realms sr ON sr.token_hash=s.token_hash LEFT JOIN dnd_realm_memberships m ON m.account_id=a.id AND m.campaign_id=CASE WHEN sr.token_hash IS NULL THEN old.campaign_id ELSE sr.campaign_id END LEFT JOIN dnd_campaigns c ON c.id=m.campaign_id WHERE s.token_hash=? AND s.expires_at>?'
 ).bind(await digest(token),Date.now()).first()
}
const landing=session=>session?'/campaign':'/account';
async function rateAllowed(req,env,kind,limit,globalLimit){
 const bucket=Math.floor(Date.now()/60000),ip=req.headers.get('cf-connecting-ip')||'unknown';
 const per=await digest(kind+'|'+ip+'|'+accountPepper(env));
 async function bump(k){const r=await env.DB.prepare('INSERT INTO dnd_limits(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key,bucket) DO UPDATE SET count=count+1 RETURNING count').bind(k,bucket).first();return Number(r?.count||0)}
 const n=await bump(per),global=await bump(kind+'|global');
 if(Math.random()<.05)await env.DB.prepare('DELETE FROM dnd_limits WHERE bucket<?').bind(bucket-5).run();
 return n<=limit&&global<=globalLimit
}
const passwordOK=p=>typeof p==='string'&&p.length>=8&&p.length<=128;
const usernameOK=u=>typeof u==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.-]{2,23}$/.test(u);
const unhex=s=>Uint8Array.from(s.match(/.{2}/g)||[],x=>parseInt(x,16));
const accountPepper=env=>env.DND_AUTH_PEPPER||env.DM_PASSWORD;
async function passwordHash(password,salt,n,env){
 const pepper=accountPepper(env);if(typeof pepper!=='string'||pepper.length<24)throw Error('Account security binding unavailable');
 if(!Number.isInteger(n)||n<10000||n>100000)throw Error('Invalid KDF rounds');
 const mac=await crypto.subtle.importKey('raw',encoder.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const mixed=await crypto.subtle.sign('HMAC',mac,encoder.encode(password));
 const key=await crypto.subtle.importKey('raw',mixed,'PBKDF2',false,['deriveBits']);
 return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(salt),iterations:n,hash:'SHA-256'},key,256)))
}
async function accountRate(req,env,username){
 // Separate per-account budget limits distributed guessing without storing raw usernames in rate keys.
 const bucket=Math.floor(Date.now()/60000),key='account|'+await digest(username+'|'+accountPepper(env));
 const r=await env.DB.prepare('INSERT INTO dnd_limits(key,bucket,count) VALUES(?,?,1) ON CONFLICT(key,bucket) DO UPDATE SET count=count+1 RETURNING count').bind(key,bucket).first();
 return Number(r?.count||0)<=6
}
async function mintAccountSession(env,id,remember=false){
 const token=rand(32),hash=await digest(token),now=Date.now(),ttl=remember?accountTtl:24*60*60*1000;
 await env.DB.batch([env.DB.prepare('INSERT INTO dnd_account_sessions(token_hash,account_id,expires_at,last_seen) VALUES(?,?,?,?)').bind(hash,id,now+ttl,now),env.DB.prepare('INSERT INTO dnd_session_realms(token_hash,campaign_id) VALUES(?,NULL)').bind(hash)]);
 return cookie('dnd_account_session',token,remember?ttl/1000:null)
}
async function accountForm(req,env,url,session){
 const mode=(req.method==='GET'?url.searchParams.get('mode')==='register':url.pathname==='/account/register')?'register':'login';
 if(session)return redirect(landing(session));
 if(req.method==='GET'&&url.pathname==='/account')return accountPage(mode);
 if(req.method!=='POST'||!['/account/login','/account/register'].includes(url.pathname))return accountPage(mode,'Method not allowed.',405);
 if(!sameOrigin(req))return accountPage(mode,'Open the account page in this tab and try again.',403);
 if(!accountPepper(env)||accountPepper(env).length<24)return accountPage(mode,'The host has not configured account security yet.',503);
 if(!await rateAllowed(req,env,mode==='register'?'register':'login',mode==='register'?5:12,100))return accountPage(mode,'Too many attempts. Wait a minute and try again.',429);
 let form;try{form=new URLSearchParams(await body(req,4096))}catch{return accountPage(mode,'Invalid credentials.',400)}
 const username=(form.get('username')||'').trim(),password=form.get('password'),key=username.toLowerCase();
 if(!usernameOK(username)||!passwordOK(password))return mode==='register'?accountPage(mode,'Choose a valid 3–24-character username and a password of at least 8 characters.',400):accountPage(mode,'Incorrect username or password.',401);
 if(!await accountRate(req,env,key))return accountPage(mode,'Too many attempts. Wait a minute and try again.',429);
 if(mode==='register'){
  const salt=rand(16),hash=await passwordHash(password,salt,rounds,env),id=rand(16);
  const result=await env.DB.prepare('INSERT OR IGNORE INTO dnd_accounts(id,username_key,username,password_salt,password_hash,password_rounds,created_at) VALUES(?,?,?,?,?,?,?)').bind(id,key,username,salt,hash,rounds,Date.now()).run();
  if(Number(result.meta?.changes)!==1)return accountPage(mode,'That username is unavailable. Choose another or sign in.',409);
  return redirect('/campaign',await mintAccountSession(env,id,form.get('remember')==='1'));
 }
 const row=await env.DB.prepare('SELECT id,password_salt,password_hash,password_rounds FROM dnd_accounts WHERE username_key=?').bind(key).first();
 // Perform the same KDF on a missing username so that incorrect credentials have similar timing.
 const candidate=await passwordHash(password,row?.password_salt||'00000000000000000000000000000000',row?.password_rounds||rounds,env);
 if(!await secretEquals(candidate,row?.password_hash||'0000000000000000000000000000000000000000000000000000000000000000')||!row)return accountPage(mode,'Incorrect username or password.',401);
 return redirect('/campaign',await mintAccountSession(env,row.id,form.get('remember')==='1'));
}
function joinCode(){const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',bytes=crypto.getRandomValues(new Uint8Array(8));return Array.from(bytes,v=>alphabet[v&31]).join('')}
async function selectRealm(env,session,cid){
 const m=await env.DB.prepare('SELECT campaign_id FROM dnd_realm_memberships WHERE account_id=? AND campaign_id=?').bind(session.client_id,cid).first();if(!m)return false;
 await env.DB.batch([env.DB.prepare('INSERT INTO dnd_session_realms(token_hash,campaign_id) VALUES(?,?) ON CONFLICT(token_hash) DO UPDATE SET campaign_id=excluded.campaign_id').bind(session.token_hash,cid),env.DB.prepare('UPDATE dnd_account_sessions SET last_seen=? WHERE token_hash=?').bind(Date.now(),session.token_hash)]);return true
}
async function campaignForm(req,env,url,session){
 if(!session)return redirect('/account');
 if(req.method==='GET'&&url.pathname==='/campaign')return campaignPage(env,session);
 if(req.method==='GET'&&url.pathname==='/campaign/setup'){const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM dnd_realm_memberships WHERE account_id=?').bind(session.client_id).first();return count.n>=30?campaignPage(env,session,'You have reached the 30 saved-realm limit.',429):campaignSetup()}
 if(req.method!=='POST'||!['/campaign/host','/campaign/join','/campaign/select'].includes(url.pathname))return campaignPage(env,session,'Method not allowed.',405);
 if(!sameOrigin(req))return campaignPage(env,session,'Invalid request origin.',403);
 if(!await rateAllowed(req,env,'campaign',12,150))return campaignPage(env,session,'Too many attempts. Wait a minute.',429);
 let form;try{form=new URLSearchParams(await body(req,32768))}catch{return campaignPage(env,session,'Invalid campaign details.',400)}
 const id=session.client_id,now=Date.now();
 if(url.pathname==='/campaign/select'){const cid=form.get('realm');if(!/^[a-f0-9]{32}$/.test(cid||'')||!await selectRealm(env,session,cid))return campaignPage(env,session,'Realm not found in your saved realms.',404);return redirect('/play')}
 if(url.pathname==='/campaign/host'){
  const max=await env.DB.prepare('SELECT COUNT(*) AS n FROM dnd_realm_memberships WHERE account_id=?').bind(id).first();if(max.n>=30)return campaignPage(env,session,'You have reached the 30 saved-realm limit.',429);
  const settings=parseCampaignSettings(form);if(!settings)return campaignSetup('Check the numerical ranges and make sure the level cap is at least the starting level.',400);
  const name=(form.get('name')||'The Coastal Realm').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,60)||'The Coastal Realm';
  const plan=worldPlanFromForm(form);if(!plan)return campaignSetup('Complete both the name and location for each planned entry.',400);
  const initial=freshRealm(settings);if(worldPlanLines(plan).length){const r=saveWorldDraft(null,['World: '+name,...worldPlanLines(plan)].join('\n'),now);if(r.error)return campaignSetup(r.error,400);initial.worldDraft=r.draft;}
  for(let i=0;i<5;i++){const cid=rand(16),code=joinCode();try{
    await env.DB.batch([
     env.DB.prepare('INSERT INTO dnd_campaigns(id,join_code,name,host_account_id,created_at) SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM dnd_realm_memberships WHERE account_id=?)<30').bind(cid,code,name,id,now,id),
     env.DB.prepare('INSERT OR IGNORE INTO dnd_realm_memberships(account_id,campaign_id,joined_at) SELECT ?,id,? FROM dnd_campaigns WHERE id=? AND host_account_id=?').bind(id,now,cid,id),
     env.DB.prepare('INSERT OR IGNORE INTO dnd_memberships(account_id,campaign_id,joined_at) SELECT ?,id,? FROM dnd_campaigns WHERE id=? AND host_account_id=?').bind(id,now,cid,id),
     env.DB.prepare('INSERT OR IGNORE INTO dnd_campaign_state(campaign_id,version,payload) SELECT id,0,? FROM dnd_campaigns WHERE id=? AND host_account_id=?').bind(JSON.stringify(initial),cid,id)
    ]);
    if(await selectRealm(env,session,cid))return redirect('/campaign');return campaignPage(env,session,'Could not create realm. Check the saved-realm limit.',429)
   }catch(e){if(i===4)throw e}}
  return campaignPage(env,session,'Could not create the campaign. Try again.',503)
 }
 const code=(form.get('code')||'').trim().toUpperCase().replace(/[- ]/g,'');if(!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/.test(code))return campaignPage(env,session,'Enter the host’s 8-character code.',400);
 await env.DB.batch([
   env.DB.prepare('INSERT OR IGNORE INTO dnd_realm_memberships(account_id,campaign_id,joined_at) SELECT ?,c.id,? FROM dnd_campaigns c WHERE c.join_code=? AND (SELECT count(*) FROM dnd_realm_memberships m WHERE m.campaign_id=c.id)<30 AND (SELECT count(*) FROM dnd_realm_memberships WHERE account_id=?)<30').bind(id,now,code,id),
   env.DB.prepare('INSERT OR IGNORE INTO dnd_memberships(account_id,campaign_id,joined_at) SELECT m.account_id,m.campaign_id,m.joined_at FROM dnd_realm_memberships m JOIN dnd_campaigns c ON c.id=m.campaign_id WHERE m.account_id=? AND c.join_code=?').bind(id,code)
 ]);
 const member=await env.DB.prepare('SELECT c.id FROM dnd_realm_memberships m JOIN dnd_campaigns c ON c.id=m.campaign_id WHERE m.account_id=? AND c.join_code=?').bind(id,code).first();
 return member&&await selectRealm(env,session,member.id)?redirect('/play'):campaignPage(env,session,'Campaign not found or full, or saved-realm limit reached.',404)
}
async function touch(env,session){
 const now=Date.now();if(now-session.last_seen<8000)return;
 await env.DB.prepare('UPDATE dnd_account_sessions SET last_seen=? WHERE token_hash=? AND last_seen<?').bind(now,session.token_hash,now-8000).run();
 session.last_seen=now;
}
async function liveIDs(env,session){
 const r=await env.DB.prepare('SELECT DISTINCT s.account_id AS client_id FROM dnd_account_sessions s LEFT JOIN dnd_memberships old ON old.account_id=s.account_id LEFT JOIN dnd_session_realms sr ON sr.token_hash=s.token_hash JOIN dnd_realm_memberships m ON m.account_id=s.account_id AND m.campaign_id=CASE WHEN sr.token_hash IS NULL THEN old.campaign_id ELSE sr.campaign_id END WHERE m.campaign_id=? AND s.expires_at>? AND s.last_seen>? LIMIT 30').bind(session.campaign_id,Date.now(),Date.now()-35000).all();
 return new Set([session.client_id,...r.results.map(x=>x.client_id)])
}
async function readState(env,campaignId){
 let row=await env.DB.prepare('SELECT version,payload FROM dnd_campaign_state WHERE campaign_id=?').bind(campaignId).first();
 if(!row){await env.DB.prepare('INSERT OR IGNORE INTO dnd_campaign_state(campaign_id,version,payload) VALUES(?,0,?)').bind(campaignId,JSON.stringify(freshRealm())).run();row=await env.DB.prepare('SELECT version,payload FROM dnd_campaign_state WHERE campaign_id=?').bind(campaignId).first()}
 const s=JSON.parse(row.payload);for(const p of [...Object.values(s.players||{}),...(s.customNpcs||[])]){const q=recoverInteriorPosition(p.zone,p.x,p.y);if(q)Object.assign(p,q,{moving:false})}return {version:Number(row.version),s}
}
function receiptAck(s,id,r,live){
 if(r.event==='join')return {id,players:roster(s,id,live)};
 const out={...r.ack};if(r.profile)out.profile=privateProfile(s.players[id],s.maimTable);if(r.player)out.player=privateProfile(s.players[id],s.maimTable);if(r.draft)out.draft=s.worldDraft||null;return out
}
function remember(s,id,rid,event,ack){
 const {profile,player,players,draft,...safe}=ack;
 const list=s.receipts[id]||[];
 list.push({rid,event,ack:safe,profile:!!profile,player:!!player,draft:!!draft});
 s.receipts[id]=list.slice(-12);
}
async function transact(env,session,event,data,mapId,live,rid){
 const id=session.client_id,stable=event!=='move'&&event!=='board-walk'&&event!=='custom-world-walk';
 for(let i=0;i<8;i++){
  const {s,version}=await readState(env,session.campaign_id);
  const receipt=stable&&s.receipts[id]?.find(r=>r.rid===rid);
  if(receipt)return {s,version,ack:receipt.event===event?receiptAck(s,id,receipt,live):{error:'Request identifier already used'}};
  const injured=Object.values(s.players).filter(p=>effectiveCarryLimit(p)!==null).map(p=>[p.id,maimCarryUsed(p)]);
  const result=realmEvent(s,session,event,data,mapId,live);
  if(result.changed&&injured.some(([pid,before])=>{const p=s.players[pid],limit=effectiveCarryLimit(p);return limit!==null&&maimCarryUsed(p)>Math.max(before,limit)})){
   const previous=await readState(env,session.campaign_id);
   return {...previous,ack:{error:'A lingering injury limits carrying capacity. Make room before gaining more items.'}}
  }
  if(!result.changed&&!(event==='roll-check'&&!result.ack.error))return {s,version,ack:result.ack};
  if(stable)remember(s,id,rid,event,result.ack);
  // Keep amplification bounded below the D1 single-row limit (map bytes are in R2).
  const encoded=JSON.stringify(s);if(encoded.length>1200000){const previous=await readState(env,session.campaign_id);return {...previous,ack:{error:'Campaign storage limit reached'}}}
  const r=await env.DB.prepare('UPDATE dnd_campaign_state SET version=version+1,payload=? WHERE campaign_id=? AND version=?').bind(encoded,session.campaign_id,version).run();
  if(Number(r.meta?.changes)===1)return {s,version:version+1,ack:result.ack};
  await new Promise(res=>setTimeout(res,8+i*6+Math.floor(Math.random()*9)));
 }
 return null;
}
function bytesFromBase64(s){const raw=atob(s),a=new Uint8Array(raw.length);for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i);return a}
function dimensions(b,mime){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(mime==='png'&&b.length>=24&&hex(b.subarray(0,8))==='89504e470d0a1a0a'&&String.fromCharCode(...b.subarray(12,16))==='IHDR')return [v.getUint32(16),v.getUint32(20)];
 if(mime==='jpeg'&&b[0]===255&&b[1]===216){for(let i=2;i<b.length-9;){if(b[i++]!==255)return null;while(b[i]===255)i++;const m=b[i++];if(m===216||m===1||m>=208&&m<=215)continue;if(m===217||m===218||i+2>=b.length)break;const len=v.getUint16(i);if(len<2||i+len>b.length)break;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&len>=8)return [v.getUint16(i+5),v.getUint16(i+3)];i+=len}}
 if(mime==='webp'&&b.length>=30&&String.fromCharCode(...b.subarray(0,4))==='RIFF'&&String.fromCharCode(...b.subarray(8,12))==='WEBP'){
  const tag=String.fromCharCode(...b.subarray(12,16));
  if(tag==='VP8X')return [1+b[24]+b[25]*256+b[26]*65536,1+b[27]+b[28]*256+b[29]*65536];
  if(tag==='VP8L'&&b[20]===47){const n=v.getUint32(21,true);return [(n&16383)+1,((n>>>14)&16383)+1]}
  if(tag==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42)return [v.getUint16(26,true)&16383,v.getUint16(28,true)&16383]
 }
 return null;
}
async function storeMap(env,session,value){
 if(value===null)return null;
 if(typeof value!=='string'||value.length>2100000)return undefined;
 const m=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);if(!m)return undefined;
 let bytes;try{bytes=bytesFromBase64(m[2])}catch{return undefined}
 if(bytes.length<16||bytes.length>1500000)return undefined;
 const wh=dimensions(bytes,m[1]);if(!wh||wh.some(x=>!Number.isInteger(x)||x<=0||x>2048)||wh[0]*wh[1]>4200000)return undefined;
 if(!env.BUCKET)return undefined;
 const prefix=encoder.encode(session.campaign_id+'|'),input=new Uint8Array(prefix.length+bytes.length);input.set(prefix);input.set(bytes,prefix.length);
 const id=await digest(input);
 await env.BUCKET.put('campaigns/'+session.campaign_id+'/maps/'+id,bytes,{httpMetadata:{contentType:'image/'+m[1]}});
 return id
}
async function poll(req,env,session,url){
 const raw=Number(url.searchParams.get('since')||0),since=Number.isSafeInteger(raw)&&raw>=0?raw:0;
 await touch(env,session);const [state,live]=await Promise.all([readState(env,session.campaign_id),liveIDs(env,session)]);
 return json(snapshot(state.s,session,live,since,state.version))
}
const validEvent=/^[a-z-]{2,30}$/;
async function action(req,env,session){
 if(req.method!=='POST')return json({error:'Method not allowed'},405);
 if(!sameOrigin(req))return json({error:'Invalid request origin'},403);
 let v;try{v=JSON.parse(await body(req,2300000))}catch{return json({error:'Invalid request or oversized payload'},400)}
 if(!v||typeof v.event!=='string'||!validEvent.test(v.event)||typeof v.rid!=='string'||!/^[a-zA-Z0-9_-]{12,80}$/.test(v.rid))return json({error:'Invalid event'},400);
 const since=Number.isSafeInteger(v.since)&&v.since>=0?v.since:0,id=session.client_id,event=v.event,d=v.data;
 await touch(env,session);const live=await liveIDs(env,session);
 if(event==='dm-auth'){
  // Legacy clients may still request this event, but no password can promote a member.
  // The immutable campaign ownership relation alone grants the Dungeon Master role.
  const ack=session.dm?{ok:true}:{error:'Only the campaign host is the Dungeon Master'};
  const {s,version}=await readState(env,session.campaign_id);return json({ack,snapshot:snapshot(s,session,live,since,version)});
 }
 let mapId;
 if(event==='dm-world-draft-map'||event==='dm-world-atlas-map'||event==='board-update'&&['build-map','map'].includes(d?.action)){
  if(!session.dm)return json({ack:{error:'Dungeon Master permission required'}});
  mapId=await storeMap(env,session,d.image);if(mapId===undefined)return json({ack:{error:'Invalid image or map storage unavailable'}});
 }
 const result=await transact(env,session,event,d,mapId,live,v.rid);
 if(!result)return json({error:'Realm is busy, retry shortly',retryable:true},409);
 return json({ack:result.ack,snapshot:snapshot(result.s,session,live,since,result.version)});
}
async function image(req,env,session,id){
 if(req.method!=='GET')return json({error:'Method not allowed'},405);
 const {s}=await readState(env,session.campaign_id);
 if(!session.dm&&!s.board.active||s.board.mapId!==id)return new Response('Not found',{status:404,headers:noCache});
 if(!env.BUCKET)return new Response('Map storage unavailable',{status:503,headers:noCache});
 const map=await env.BUCKET.get('campaigns/'+session.campaign_id+'/maps/'+id);if(!map)return new Response('Not found',{status:404,headers:noCache});
 return new Response(map.body,{headers:{'Content-Type':map.httpMetadata?.contentType||'application/octet-stream',...noCache}});
}
// Explicitly submitted development feedback is separate from private campaign content.
const MAX_REQUEST_PDF=5*1024*1024;
const reqID=/^[a-f0-9]{32}$/;
const requestPath=(campaign,id)=>'campaigns/'+campaign+'/development-requests/'+id+'.pdf';
async function limitedForm(req,max){
 const length=Number(req.headers.get('content-length')||0);if(length>max)throw Error('oversize');
 const reader=req.body?.getReader();if(!reader)throw Error('missing-body');const chunks=[];let total=0;
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw Error('oversize')}chunks.push(value)}
 const bytes=new Uint8Array(total);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length}
 return new Response(bytes,{headers:{'Content-Type':req.headers.get('Content-Type')||''}}).formData()
}
const shortText=(value,max)=>typeof value==='string'?value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim().slice(0,max):'';
async function feedbackPage(env,session,note='',status=200){
 const rows=(await env.DB.prepare('SELECT id,title,message,pdf_name,pdf_size,created_at,status FROM dnd_development_requests WHERE campaign_id=? ORDER BY created_at DESC LIMIT 50').bind(session.campaign_id).all()).results||[];
 const list=rows.map(r=>'<div class="box"><strong>'+escapeHTML(r.title)+'</strong><small> · '+escapeHTML(r.status)+' · '+escapeHTML(new Date(r.created_at).toISOString().slice(0,10))+'</small><p>'+escapeHTML(r.message)+'</p>'+(r.pdf_name?'<a href="/api/dm-requests/'+r.id+'/pdf">Download your submitted PDF</a>':'')+'</div>').join('');
 return accessPage('Development requests','<p>Send feedback and written instructions directly to the DNDonline project owner and development assistant for review. This is not an in-campaign chat. Do not include passwords, private player information or unrelated campaign secrets.</p><form action="/dm-requests" method="post" enctype="multipart/form-data"><input type="hidden" name="realm" value="'+session.campaign_id+'"><label>Request title<input name="title" maxlength="100" required placeholder="Feature or bug"></label><label>Details / summary<textarea name="message" rows="5" maxlength="2400" placeholder="What should change?"></textarea></label><label>PDF instructions (optional, up to 5 MB)<input type="file" name="pdf" accept="application/pdf,.pdf"></label><label class="sub"><input style="width:auto" type="checkbox" name="consent" value="yes" required> Share this submission with the project owner and development assistant.</label><button type="submit">Submit request</button></form><a class="button secondary" href="/play">Return to realm</a><h2>Submitted requests</h2>'+(list||'<p>No requests submitted yet.</p>'),note,status)
}
async function dmRequests(req,env,session,url){
 if(!session.dm)return json({error:'Dungeon Master permission required.'},403);
 if(req.method==='GET')return feedbackPage(env,session,url.searchParams.get('sent')==='1'?'Request received for development review.':'');
 if(req.method!=='POST')return json({error:'Method not allowed'},405);if(!sameOrigin(req))return json({error:'Invalid request origin'},403);
 if(!await rateAllowed(req,env,'dm-development-request',4,60))return feedbackPage(env,session,'Please wait before submitting another request.',429);
 let form;try{form=await limitedForm(req,MAX_REQUEST_PDF+32768)}catch{return feedbackPage(env,session,'PDF or form is too large (maximum 5 MB).',400)}
 if(form.get('realm')&&form.get('realm')!==session.campaign_id)return feedbackPage(env,session,'Realm selection changed. Reopen this page in the intended realm.',409);
 const title=shortText(form.get('title'),100),message=shortText(form.get('message'),2400),file=form.get('pdf'),hasFile=file&&typeof file==='object'&&file.size>0;
 if(form.get('consent')!=='yes'||!title||(!message&&!hasFile))return feedbackPage(env,session,'Add a title, details or PDF, and confirm sharing.',400);
 const now=Date.now(),recent=await env.DB.prepare('SELECT count(*) AS n FROM dnd_development_requests WHERE campaign_id=? AND created_at>?').bind(session.campaign_id,now-86400000).first();
 if(recent?.n>=12)return feedbackPage(env,session,'Daily limit reached; use the existing requests or try tomorrow.',429);
 const id=rand(16);let name=null,size=null,hash=null,extracted=null,rawFallback=null;
 if(hasFile){if(file.size>MAX_REQUEST_PDF||!env.BUCKET)return feedbackPage(env,session,'PDF storage is unavailable or the file exceeds 5 MB.',400);const bytes=new Uint8Array(await file.arrayBuffer());const header=new TextDecoder().decode(bytes.slice(0,8)),eof=new TextDecoder().decode(bytes.slice(-2048));if(!header.startsWith('%PDF-')||!eof.includes('%%EOF'))return feedbackPage(env,session,'Upload a valid PDF document.',400);
  if(bytes.length<=256*1024){let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.slice(i,i+8192));rawFallback=btoa(binary)}
  name=shortText(file.name,120).replace(/[^a-zA-Z0-9._ -]/g,'_')||'instructions.pdf';if(!name.toLowerCase().endsWith('.pdf'))name+='.pdf';size=bytes.length;hash=await digest(bytes);
  extracted=await extractPDFText(bytes);if(!message&&extracted.method!=='literal-text-best-effort')return feedbackPage(env,session,'This PDF has no reliably readable text. Include a brief written summary so the development team can review it.',400);
  await env.BUCKET.put(requestPath(session.campaign_id,id),bytes,{httpMetadata:{contentType:'application/pdf'}});
 }
 await env.DB.prepare('INSERT INTO dnd_development_requests(id,campaign_id,submitted_by,title,message,pdf_name,pdf_size,pdf_hash,created_at) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,session.campaign_id,session.client_id,title,message,name,size,hash,now).run();
 if(extracted){const parts=[];for(let i=0;i<extracted.text.length;i+=650)parts.push(extracted.text.slice(i,i+650));if(parts.length)await env.DB.batch(parts.map((text,i)=>env.DB.prepare('INSERT INTO dnd_development_request_text(request_id,part,text) VALUES(?,?,?)').bind(id,i,text)))}
 if(rawFallback){const rows=[];for(let i=0;i<rawFallback.length;i+=800)rows.push(env.DB.prepare('INSERT INTO dnd_development_request_pdf_parts(request_id,part,base64) VALUES(?,?,?)').bind(id,i/800,rawFallback.slice(i,i+800)));for(let i=0;i<rows.length;i+=75)await env.DB.batch(rows.slice(i,i+75))}
 return redirect('/dm-requests?sent=1')
}
async function requestPDF(env,row){
 if(!row?.pdf_name||!env.BUCKET)return new Response('Not found',{status:404,headers:noCache});
 const item=await env.BUCKET.get(requestPath(row.campaign_id,row.id));if(!item)return new Response('Not found',{status:404,headers:noCache});
 return new Response(item.body,{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+row.pdf_name.replace(/[^a-zA-Z0-9._ -]/g,'_')+'"',...noCache,'Content-Security-Policy':"default-src 'none'; sandbox",'X-Robots-Tag':'noindex, nofollow'}});
}
async function ownerRequests(req,env,url){
 // This secret is separate from account credentials and never served to clients.
 if(!env.DND_REVIEW_TOKEN||!await secretEquals(req.headers.get('Authorization')?.replace(/^Bearer /,'')||'',env.DND_REVIEW_TOKEN))return json({error:'Unauthorized'},401);
 if(!await rateAllowed(req,env,'dnd-review',60,120))return json({error:'Try again later'},429);
 if(url.pathname==='/api/owner-requests'&&req.method==='GET'){
  const limit=25,offset=Math.min(10000,Math.max(0,Number(url.searchParams.get('offset'))||0));
  const rows=(await env.DB.prepare('SELECT id,title,message,pdf_name,pdf_size,pdf_hash,created_at,status,reviewed_at FROM dnd_development_requests ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(limit,offset).all()).results||[];
  return json({requests:rows,next:rows.length===limit?offset+limit:null})
 }
 const matched=/^\/api\/owner-requests\/([a-f0-9]{32})\/(pdf|review)$/.exec(url.pathname);if(!matched)return json({error:'Not found'},404);
 const row=await env.DB.prepare('SELECT id,campaign_id,pdf_name FROM dnd_development_requests WHERE id=?').bind(matched[1]).first();if(!row)return json({error:'Not found'},404);
 if(matched[2]==='pdf'&&req.method==='GET')return requestPDF(env,row);
 if(matched[2]==='review'&&req.method==='POST'){await env.DB.prepare("UPDATE dnd_development_requests SET status='reviewed', reviewed_at=? WHERE id=?").bind(Date.now(),row.id).run();return json({ok:true})}
 return json({error:'Method not allowed'},405)
}
const csp="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; media-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
function staticAsset(path,req){
 const a=ASSETS[path];if(!a)return new Response('Not found',{status:404,headers:noCache});
 // The caller has already verified the account and campaign for gated assets.
 // Revalidate every reuse; never cache data-bearing HTML, maps, APIs or account pages.
 const isPublic=['/favicon.svg','/social-card.jpg'].includes(path),cacheable=path!=='/index.html'&&!!a.etag;
 const headers={'Content-Type':a.type,...noCache,...(path==='/index.html'?{'Content-Security-Policy':csp}:{}),...(cacheable?{'Cache-Control':isPublic?'public, max-age=300, must-revalidate':'private, no-cache, must-revalidate',ETag:a.etag,...(!isPublic?{Vary:'Cookie'}:{})}:{})};
 if(cacheable){const tags=(req.headers.get('If-None-Match')||'').split(',').map(v=>v.trim().replace(/^W\//,''));if(tags.includes(a.etag)||tags.includes('*'))return new Response(null,{status:304,headers})}
 if(req.method==='HEAD')return new Response(null,{headers});
 return new Response(a.text===undefined?bytesFromBase64(a.base64):a.text,{headers});
}

export default {async fetch(req,env){
 try{
  const url=new URL(req.url),path=url.pathname;
  // The branded host is the only origin that serves accounts, game assets,
  // or gameplay. Old browser bookmarks can navigate there, never forward a POST.
  const canonical=env.DND_CANONICAL_HOST;
  if(canonical==='dnd.sankrillion.com'&&url.hostname!==canonical){
   if(['GET','HEAD'].includes(req.method)&&['/','/account','/campaign','/campaign/setup','/play','/enter','/index.html'].includes(path))return redirect('https://'+canonical+path+url.search);
   return json({error:'DNDonline is available at https://'+canonical+'/'},421);
  }

  if(['/favicon.svg','/social-card.jpg'].includes(path)&&['GET','HEAD'].includes(req.method))return staticAsset(path,req);
  if(!env.DB||!accountPepper(env))return path.startsWith('/api/')?json({error:'Realm not configured'},503):accountPage('login','The realm host has not configured access yet.',503);
  if(path==='/api/owner-requests'||path.startsWith('/api/owner-requests/'))return await ownerRequests(req,env,url);
  const session=await auth(req,env);
  if(path==='/enter')return redirect(landing(session));
  if(path==='/logout'&&req.method==='POST'&&sameOrigin(req)){if(session)await env.DB.prepare('DELETE FROM dnd_account_sessions WHERE token_hash=?').bind(session.token_hash).run();return redirect('/account',cookie('dnd_account_session','',0))}
  if(['/account','/account/register','/account/login'].includes(path))return await accountForm(req,env,url,session);
  if(['/campaign','/campaign/setup','/campaign/host','/campaign/join','/campaign/select'].includes(path))return await campaignForm(req,env,url,session);
  if(!session){if(path.startsWith('/api/'))return json({error:'Personal account sign-in required'},401);if(path==='/'||path==='/index.html'||path==='/play'){return redirect('/account')}return new Response('Unauthorized',{status:401,headers:noCache})}
  if(path==='/campaign/invite'&&req.method==='GET'){const realm=url.searchParams.get('realm');if(!/^[a-f0-9]{32}$/.test(realm||''))return json({error:'Realm not found'},404);const row=await env.DB.prepare('SELECT join_code FROM dnd_campaigns WHERE id=? AND host_account_id=?').bind(realm,session.client_id).first();return row?json({code:row.join_code}):json({error:'Realm not found'},404)}
  if(path==='/invite-copy.js'&&['GET','HEAD'].includes(req.method)&&(await env.DB.prepare('SELECT id FROM dnd_campaigns WHERE host_account_id=?').bind(session.client_id).first()))return new Response(req.method==='HEAD'?null:'('+setupRealmInvites.toString()+')();',{headers:{'Content-Type':'application/javascript; charset=utf-8',...noCache}});
  if(path==='/src/world-plan-ui.js'&&['GET','HEAD'].includes(req.method))return staticAsset(path,req);
  if(!session.campaign_id){if(path.startsWith('/api/'))return json({error:'Host or join a campaign first'},403);if(path==='/'||path==='/index.html'||path==='/play')return redirect('/campaign');return new Response('Campaign required',{status:403,headers:noCache})}
  if(path==='/api/world-draft/pdf'){
   if(!session.dm)return json({error:'Dungeon Master permission required'},403);
   if(req.method!=='POST'||!sameOrigin(req))return json({error:'Invalid request'},403);
   const realm=req.headers.get('X-DND-Realm');if(realm?realm!==session.campaign_id:session.campaign_id!==session.legacy_campaign_id)return json({error:'Realm selection changed'},409);
   if(!await rateAllowed(req,env,'world-pdf',6,60))return json({error:'Too many PDF attempts. Wait a minute.'},429);
   if((req.headers.get('content-type')||'').split(';')[0]!=='application/pdf'||Number(req.headers.get('content-length')||0)>5000000)return json({error:'Choose a PDF under 5 MB'},400);
   const reader=req.body?.getReader();if(!reader)return json({error:'Missing PDF'},400);const parts=[];let total=0;
   try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>5000000){await reader.cancel();return json({error:'PDF exceeds 5 MB'},413)}parts.push(value)}}catch{return json({error:'Unable to read the PDF'},400)}
   const bytes=new Uint8Array(total);let offset=0;for(const piece of parts){bytes.set(piece,offset);offset+=piece.length}
   if(total<12||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')return json({error:'Invalid PDF signature'},400);
   const parsed=await extractPDFText(bytes),outline=inferWorldOutline(parsed.text);return json({method:parsed.method,text:parsed.text,outline,source:formatOutline(outline)})
  }
  if(/^\/api\/world-draft\/map\/[a-f0-9]{64}$/.test(path)){
   if(!session.dm||req.method!=='GET')return json({error:'Dungeon Master permission required'},403);const id=path.split('/').at(-1),state=await readState(env,session.campaign_id);
   if(!(state.s.worldDraft?.zones.some(z=>z.map?.mapId===id)||state.s.worldDraft?.atlas?.mapId===id)||!env.BUCKET)return json({error:'Draft map not found'},404);
   const object=await env.BUCKET.get('campaigns/'+session.campaign_id+'/maps/'+id);if(!object)return json({error:'Draft map not found'},404);
   return new Response(object.body,{headers:{'Content-Type':object.httpMetadata?.contentType||'image/jpeg',...noCache}})
  }
  if(/^\/api\/custom-world\/map\/[a-f0-9]{64}$/.test(path)){
   if(req.method!=='GET')return json({error:'Method not allowed'},405);
   const id=path.split('/').at(-1),{s}=await readState(env,session.campaign_id);
   if(!(s.customWorld?.zones.some(z=>z.mapId===id)||s.customWorld?.atlas?.mapId===id)||!env.BUCKET)return json({error:'Published map not found'},404);
   const image=await env.BUCKET.get('campaigns/'+session.campaign_id+'/maps/'+id);if(!image)return json({error:'Published map not found'},404);
   return new Response(image.body,{headers:{'Content-Type':image.httpMetadata?.contentType||'image/jpeg',...noCache}})
  }
  if(path==='/dm-requests')return await dmRequests(req,env,session,url);
  if(/^\/api\/dm-requests\/[a-f0-9]{32}\/pdf$/.test(path)){if(!session.dm||req.method!=='GET')return json({error:'Dungeon Master permission required'},403);const id=path.split('/')[3],row=await env.DB.prepare('SELECT id,campaign_id,pdf_name FROM dnd_development_requests WHERE id=? AND campaign_id=?').bind(id,session.campaign_id).first();return await requestPDF(env,row)}
  if(path==='/')return redirect('/campaign');
  if((path==='/api/event'||path==='/api/poll')){const realm=req.headers.get('X-DND-Realm');if(realm?realm!==session.campaign_id:session.campaign_id!==session.legacy_campaign_id)return json({error:'Realm selection changed. Return to saved realms.',realmChanged:true},409)}
  if((path==='/play'||path==='/index.html')&&['GET','HEAD'].includes(req.method)){const html=ASSETS['/index.html'].text.replace('<head>','<head><meta name="dnd-realm" content="'+session.campaign_id+'">');return new Response(req.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8',...noCache,'Content-Security-Policy':csp}})}
  if(path==='/api/poll'&&req.method==='GET')return await poll(req,env,session,url);
  if(path==='/api/event')return await action(req,env,session);
  if(/^\/api\/map\/[a-f0-9]{64}$/.test(path))return await image(req,env,session,path.slice(9));
  if(path.startsWith('/api/'))return json({error:'Not found'},404);
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response('Method not allowed',{status:405,headers:noCache});
  return staticAsset(path==='/play'?'/index.html':path,req)
 }catch(e){console.error('DNDonline request failed',e?.name||'error');return json({error:'Realm temporarily unavailable. Try again.'},503)}
}};
