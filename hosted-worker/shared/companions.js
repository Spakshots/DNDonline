import {encounterWildlife,tameableWildlife} from './wildlife.js';
import {canStand,zoneInfo,REGIONS,interactions} from './map.js';
import {ITEMS,marketPrice,activeBigotTax,characterCheck} from './rules.js';
import {gearInfo} from './equipment.js';
import {transferGift,giftItems} from './item-transfer.js';
import {effectiveCarryLimit,maimCarryUsed} from './maim.js';
export const SPECIES=Object.freeze({
 horse:{name:'Horse',price:32,capacity:16,speed:1.18,description:'18% faster travel on outdoor trails · 16 pack items'},
 mule:{name:'Mule',price:18,capacity:32,speed:1,description:'32 pack items · sure-footed pack animal'},
 camel:{name:'Camel',price:26,capacity:30,speed:1.25,description:'25% faster desert travel · 30 pack items'},
 husky:{name:'Husky sled team',price:30,capacity:24,speed:1.25,description:'25% faster snowy trails · 24 pack items'},
 wolf:{name:'Greywood wolf',price:0,capacity:12,speed:1,description:'Senses nearby trail wildlife · 12 pack items'},
 fox:{name:'Fox',price:0,capacity:6,speed:1,description:'Sniffs out nearby unclaimed trail caches · 6 pack items'}
});
// Each stable handler offers two upgrades to a character, regardless of
// companion or whether their animal stock has been sold. Capacity itself has
// no gameplay ceiling; only safe integer arithmetic bounds persisted levels.
export const PACK_UPGRADES_PER_VENDOR=2;
const PACK_EXPANSION=Object.freeze({horse:8,mule:12,camel:12,husky:10,wolf:6,fox:3});
function safePackLevel(a){const base=SPECIES[a?.species]?.capacity||0,extra=PACK_EXPANSION[a?.species]||0;return extra?Math.floor((Number.MAX_SAFE_INTEGER-base)/extra):0}
export function companionPackLevel(a){return Number.isSafeInteger(a?.packLevel)&&a.packLevel>=0?Math.min(safePackLevel(a),a.packLevel):0}
export function companionCapacity(a){const base=SPECIES[a?.species]?.capacity||0;return base+(PACK_EXPANSION[a?.species]||0)*companionPackLevel(a)}
export function packUpgradeQuote(a,multiplier=1,tax=1){const level=companionPackLevel(a),capacity=companionCapacity(a),extra=PACK_EXPANSION[a?.species]||0;if(!capacity||!extra||level>=safePackLevel(a))return null;return {level,nextLevel:level+1,capacity,nextCapacity:capacity+extra,price:marketPrice(extra*(level===0?2:3),multiplier,tax)}}
const STOCK={emberhaven:['horse'],verdant:['mule'],sunstone:['camel','camel'],frostfall:['husky'],moonfen:['mule'],highspire:['horse','mule'],juniper:['horse'],lanternrest:['mule'],lanternterrace:['mule'],skywatch:['husky']};
function vendorId(id){
 if(typeof id!=='string')return null;
 const m=/^(?:handler:)?stable:([a-z]+):(\d+)$/.exec(id);
 if(!m||!Object.hasOwn(STOCK,m[1])||String(Number(m[2]))!==m[2]||Number(m[2])>=STOCK[m[1]].length)return null;
 return 'stable:'+m[1]+':'+m[2];
}
function packVendorLedger(p){
 const ledger=Object.create(null);
 if(p?._packUpgradeVendors&&typeof p._packUpgradeVendors==='object'){
  for(const [id,count] of Object.entries(p._packUpgradeVendors)){const key=vendorId(id);if(key&&Number.isSafeInteger(count)&&count>0)ledger[key]=Math.min(PACK_UPGRADES_PER_VENDOR,(ledger[key]||0)+count)}
 }else{
  // Legacy receipts identify the vendor when available. Keep anonymous legacy
  // upgrades on the companion, without guessing which vendor sold them.
  const used=new Set();
  for(const receipt of Array.isArray(p?._packUpgradeReceipts)?p._packUpgradeReceipts:[]){
   if(!receipt||used.has(receipt.id))continue;
   try{const fingerprint=JSON.parse(receipt.fingerprint),key=Array.isArray(fingerprint)?vendorId(fingerprint[1]):null;if(!key)continue;used.add(receipt.id);ledger[key]=Math.min(PACK_UPGRADES_PER_VENDOR,(ledger[key]||0)+1)}catch{}
  }
 }
 return ledger;
}
function packVendorOffer(p,handler,multiplier,tax,ledger=packVendorLedger(p)){
 const remaining=PACK_UPGRADES_PER_VENDOR-(ledger[handler.id]||0);
 return {packUpgradeRemaining:remaining,packUpgrade:remaining>0?packUpgradeQuote(p.companion,multiplier,tax):null};
}
const hash=s=>Array.from(s).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
const stockCache=new Map();
export function stableAnimals(zone){
 if(stockCache.has(zone))return stockCache.get(zone);
 const z=REGIONS[zone];if(!z||!STOCK[zone])return [];
 const anchor=interactions(zone),used=[];const stock=STOCK[zone].flatMap((species,i)=>{
  const candidates=[];for(let y=5;y<22;y++)for(let x=4;x<36;x++){
   const px=x*16+8,py=y*16+12;
   if(!(z.legacyPaths||z.paths).some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h)||!canStand(px,py,zone)||!canStand(px-18,py,zone)||!canStand(px+12,py,zone)||anchor.some(q=>Math.hypot(q.x-px,q.y-py)<45)||used.some(q=>Math.hypot(q.x-px,q.y-py)<90))continue;
   candidates.push({x:px,y:py});
  }
  candidates.sort((a,b)=>hash(zone+':'+i+':'+a.x+':'+a.y)-hash(zone+':'+i+':'+b.x+':'+b.y));
  const p=candidates[0];if(!p)return [];used.push(p);return [{id:'stable:'+zone+':'+i,species,zone,...p}];
 });stockCache.set(zone,stock);return stock;
}
// The atlas receives only aggregate counts for towns this character knows.
// Never expose the private per-handler receipt ledger or undiscovered towns.
export function packUpgradeDirectory(p){
 const visited=new Set([...(Array.isArray(p?.visited)?p.visited:[]),...(Array.isArray(p?.seenLocations)?p.seenLocations:[]),p?.zone].filter(Boolean));
 const ledger=packVendorLedger(p),rows={};
 for(const zone of visited){
  const handlers=stableAnimals(zone);if(!handlers.length)continue;
  rows[zone]={handlers:handlers.length,remaining:handlers.reduce((n,a)=>n+PACK_UPGRADES_PER_VENDOR-(ledger[a.id]||0),0),total:handlers.length*PACK_UPGRADES_PER_VENDOR};
 }
 return rows;
}
export function companionSpeed(p,zone=p?.zone){const z=zoneInfo(zone),species=p?.companion?.species;if(!z||!String(zone).startsWith('trail:')||p?.ghost)return 1;return species==='horse'?1.18:species==='camel'&&z.biome==='desert'?1.25:species==='husky'&&z.biome==='snow'?1.25:1}
function claimed(s,id){return Object.values(s.players||{}).some(p=>p.companion?.id===id)}
export function wildTamingHolds(s,now=Date.now()){return Object.values(s?.players||{}).flatMap(p=>{const r=pendingCompanion(p,now);return r?.action==='tame'&&r.wild&&!p.companion?[{...r.wild,requesterId:p.id}]:[]})}
const blockedWild=(s,now)=>[...(s.wildlifeClaims||[]).filter(r=>r.expiresAt>now).map(r=>r.sightingId),...(s.wildlifeRequests||[]).filter(r=>r.expiresAt>now).map(r=>r.sightingId),...wildTamingHolds(s,now).map(r=>r.id)];
export function companionView(s,p,live){
 if(!p||zoneInfo(p.zone)?.storyStyle==='spiral'||s.customWorld?.explorers?.[p.id]?.active||s.board.explorers?.[p.id])return [];
 const stable=stableAnimals(p.zone),ledger=packVendorLedger(p),multiplier=s.priceMultiplier||1,tax=activeBigotTax(p);
 const stock=stable.map(a=>{
  const offers=packVendorOffer(p,a,multiplier,tax,ledger);
  // Every original handler remains after their stock is sold, retaining the
  // same vendor identity and position even when stock status changes.
  if(claimed(s,a.id))return {id:'handler:'+a.id,zone:a.zone,x:a.x-20,y:a.y+2,name:'Stable handler',handler:true,handlerOnly:true,...offers};
  return {...a,name:SPECIES[a.species].name,price:marketPrice(SPECIES[a.species].price,multiplier,tax),handler:true,...offers};
 });
 const held=wildTamingHolds(s).filter(a=>a.zone===p.zone&&!claimed(s,a.id)).map(({requesterId,...a})=>({...a,wild:true,reserved:true,mine:requesterId===p.id,name:SPECIES[a.species]?.name||a.species}));
 return stock.concat(held,Object.values(s.players).filter(q=>q.companion&&q.zone===p.zone&&(q.id===p.id||live.has(q.id)&&!q.ghost)&&!s.customWorld?.explorers?.[q.id]?.active&&!s.board.explorers?.[q.id]).map(q=>({id:q.companion.id,species:q.companion.species,name:q.companion.name,ownerId:q.id,zone:q.zone})));
}
export function pendingCompanion(p,now){const r=p?._companionRequest;return r&&(r.expiresAt>now||r.awaitingDecision===true&&r.roll)?r:null}
export function animalRequests(s,now){return Object.values(s.players).flatMap(p=>{const r=pendingCompanion(p,now);return r?[{...r,playerId:p.id,playerName:p.name}]:[]})}
// The world menu already requires an interaction with the animal. Do not run
// a second position/radius check after the menu is opened. Realm, availability
// and encounter participation remain authoritative.
function accessible(s,p,a){return p&&p.hp>0&&!p.ghost&&!p.ferryTransit&&!s.board.encounter?.members?.includes(p.id)&&!s.board.explorers?.[p.id]&&!s.customWorld?.explorers?.[p.id]?.active&&a&&p.zone===a.zone&&(!a.wild||!s.board.encounter)}
function acquire(p,a){p.companion={id:a.id,species:a.species,name:SPECIES[a.species].name,inventory:{}};delete p._companionRequest;return {message:p.companion.name+' joined your journey.'}}
export function companionAction(s,p,d,now,uuid,rollInt,dm=false,live=new Set()){
 const action=d?.action,own=p.companion,board=s.board;
 if(['dm-roll','dm-rule','dm-dismiss'].includes(action)){
  if(!dm)return {error:'Dungeon Master permission required.'};
  const target=Object.hasOwn(s.players,d.playerId)?s.players[d.playerId]:null,r=pendingCompanion(target,now),a=r&&(r.action==='tame'?r.wild:stableAnimals(r.zone).find(a=>a.id===r.animalId));
  if(!r||r.id!==d.requestId)return {error:'Request expired or already resolved.'};
  if(action==='dm-dismiss'){delete target._companionRequest;return {message:'Animal check dismissed.',noticePlayer:target.id}}
  // A verified request stays valid until the DM resolves it or it expires.
  // A negative ruling must never get stuck behind a location/ownership check.
  if(action==='dm-rule'&&r.roll&&d.outcome==='failure'){delete target._companionRequest;target._updatedAt=now;return {message:r.action==='tame'?'The animal remains wary. Try again while it is still nearby.':'The animal remains with its handler. You can try again.',noticePlayer:target.id}}
  if(!a||claimed(s,a.id)||target.companion||(r.action==='tame'&&(s.wildlifeClaims||[]).some(c=>c.expiresAt>now&&c.sightingId===a.id)))return {error:'This animal is no longer available.'};
  if(target.ghost)return {error:'Cannot approve animal interactions while the adventurer is in ghost mode.'};
  if(target.hp<=0)return {error:'The adventurer must be alive to acquire a companion.'};
  if(action==='dm-roll'){
   if(r.roll)return {error:'This request has already been rolled.'};
   const roll=characterCheck(target,{kind:'skill',skill:r.skill,mode:'normal'},()=> (rollInt(20)-.5)/20);if(!roll)return {error:'Invalid check.'};
   r.roll=roll;r.awaitingDecision=true;p._lastDice=target._lastDice=now;return {message:'Rolled '+r.skill+' for '+target.name+'.',roll,rollPlayer:target.id,rollName:'DM for '+target.name};
  }
  if(!r.roll||!['success','failure'].includes(d.outcome))return {error:'Roll the check before ruling.'};
  delete target._companionRequest;
  const result=d.outcome==='success'?acquire(target,a):{message:r.action==='tame'?'The animal slips away back into the forest.':'The animal remains with its handler.'};
  if(r.action==='tame'){s.wildlifeClaims=[...(s.wildlifeClaims||[]).filter(c=>c.expiresAt>now),{sightingId:a.id,expiresAt:now+300000}].slice(-150);target._updatedAt=now;}
  return {...result,noticePlayer:target.id};
 }
 if(action==='cancel'){if(!pendingCompanion(p,now))return {error:'No pending request.'};delete p._companionRequest;return {message:'Request cancelled.'}}
 if(p.ghost)return {error:'Cannot interact with animals while in ghost mode.'};
 if(action==='upgrade-pack'){
  if(!own||own.id!==d.id||p.hp<=0||p.ferryTransit||board.encounter?.members?.includes(p.id)||board.explorers?.[p.id]||s.customWorld?.explorers?.[p.id]?.active)return {error:'Upgrade your own companion outside combat in the original world.'};
  // At most one charge can ever be accepted for each level, regardless of
  // network retries, stale offers or concurrent submissions. Realm updates
  // are atomic; the same request ID may replay its informational receipt.
  if(typeof d.upgradeId!=='string'||!/^[-a-zA-Z0-9]{12,80}$/.test(d.upgradeId))return {error:'Invalid pack upgrade ticket.'};
  const receipt=(p._packUpgradeReceipts||[]).find(r=>r.id===d.upgradeId),fingerprint=JSON.stringify([d.id,d.handlerId,d.expectedLevel,d.price]);
  if(receipt)return receipt.fingerprint===fingerprint?{message:receipt.message,replayed:true}:{error:'Pack upgrade ticket already used.'};
  const stable=stableAnimals(p.zone),handler=stable.find(a=>a.id===d.handlerId&&!claimed(s,a.id))||stable.find(a=>'handler:'+a.id===d.handlerId&&claimed(s,a.id));
  if(!handler||!accessible(s,p,handler))return {error:'Speak to a stable handler in this town.'};
  const ledger=packVendorLedger(p),used=ledger[handler.id]||0;
  if(used>=PACK_UPGRADES_PER_VENDOR)return {error:'This stable handler has already sold you both upgrades. Visit another handler.'};
  const level=companionPackLevel(own),quote=packUpgradeQuote(own,s.priceMultiplier||1,activeBigotTax(p,now));
  if(!quote)return {error:'Storage cannot be expanded safely.'};
  if(d.expectedLevel!==level||d.price!==quote.price)return {error:'Pack storage or price changed. Review the current offer.'};
  if(!Number.isFinite(p.gold)||p.gold<quote.price)return {error:'Not enough gold.'};
  const message=own.name+' now carries '+quote.nextCapacity+' items (+'+(quote.nextCapacity-quote.capacity)+' storage).';
  ledger[handler.id]=used+1;
  p.gold-=quote.price;own.packLevel=quote.nextLevel;p._packUpgradeVendors=ledger;p._packUpgradeReceipts=[...(p._packUpgradeReceipts||[]),{id:d.upgradeId,fingerprint,message}];
  return {message};
 }
 if(action==='praise'){
  if(!own||own.id!==d.id||!accessible(s,p,{zone:p.zone}))return {error:'Pet your own companion outside combat in the realm.'};
  const message=own.name+' enjoys your attention.';
  // Keep this purely social; coalesce rapid repeated gestures without a
  // gameplay cooldown, item use, extra range check, or stateful reward.
  if(Number.isFinite(p._lastCompanionPraise)&&now-p._lastCompanionPraise<2400)return {message};
  p._lastCompanionPraise=now;
  return {message,praise:{id:own.id,ownerId:p.id,zone:p.zone,at:now,until:now+2400}};
 }
 if(['rename','deposit','withdraw'].includes(action)){
  if(!own||own.id!==d.id||p.hp<=0||board.encounter?.members?.includes(p.id)||board.explorers?.[p.id]||s.customWorld?.explorers?.[p.id]?.active)return {error:'Manage your own animal outside combat in the original world.'};
  if(action==='rename'){if(d.expectedName!==undefined&&d.expectedName!==own.name)return {error:'Companion name changed. Review the current name.'};const name=typeof d.name==='string'?d.name.trim().replace(/\s+/g,' '):'';if(!name||name.length>24||/[\x00-\x1f\x7f]/.test(name))return {error:'Choose a name of 1–24 characters.'};own.name=name;return {message:'Companion renamed to '+name+'.'}}
  const key=d.key,count=d.quantity;if(key==='gold'||!Number.isSafeInteger(count)||count<1||count>999||!Object.hasOwn(ITEMS,key)&&!gearInfo(key))return {error:'Choose a valid item and quantity.'};
  const pack={id:'pack:'+own.id,inventory:own.inventory||{},gold:0},used=Object.values(pack.inventory).reduce((a,b)=>a+b,0);
  if(action==='deposit'&&used+count>companionCapacity(own))return {error:'Not enough pack space.'};
  const limit=effectiveCarryLimit(p);if(action==='withdraw'&&limit!==null&&maimCarryUsed(p)+count>limit)return {error:'Your lingering injury limits carrying capacity.'};
  const r=action==='deposit'?transferGift(p,pack,key,count):transferGift(pack,p,key,count);if(r.error)return r;own.inventory=pack.inventory;return {message:(action==='deposit'?'Packed ':'Retrieved ')+r.label+'.'};
 }
 const wild=action==='tame'?[0,1200,5000,10000,15000,20000,25000,30000].map(dt=>encounterWildlife(p.zone,now-dt,blockedWild(s,now))).find(w=>w?.id===d?.id&&tameableWildlife(w.kind)):null;
 const a=action==='tame'?(wild?{id:wild.id,zone:wild.zone,species:wild.kind,x:wild.x,y:wild.y,wild:true}:null):stableAnimals(p.zone).find(a=>a.id===d?.id);
 if(!a||claimed(s,a.id))return {error:'This animal is no longer available.'};
 if(!accessible(s,p,a))return {error:'This animal can be acquired while you are in its location and outside your own encounter.'};
 if(own)return {error:'You already have one travelling companion.'};
 if(action==='buy'){
  const price=marketPrice(SPECIES[a.species].price,s.priceMultiplier||1,activeBigotTax(p,now));
  if(d.price!==price)return {error:'The price changed. Reopen the menu.'};if(p.gold<price)return {error:'Not enough gold.'};
  p.gold-=price;return acquire(p,a);
 }
 if(!['adopt','steal','tame'].includes(action))return {error:'Unknown companion action.'};
 if(pendingCompanion(p,now))return {error:'You already have a pending animal check.'};
 const skill=action==='steal'?'Sleight of Hand':'Animal Handling',dc=action==='tame'?(a.species==='wolf'?15:13):action==='adopt'?13:16;
 const r={id:uuid(),animalId:a.id,zone:a.zone,species:a.species,action,skill,dc,expiresAt:now+180000,roll:null,...(action==='tame'?{wild:a}:{})};
 if(!board.dmOnlyRolls&&!p.diceLocked&&!p.checkLocked){r.roll=characterCheck(p,{kind:'skill',skill,mode:'normal'},()=> (rollInt(20)-.5)/20);r.awaitingDecision=true;p._lastDice=now}
 p._companionRequest=r;
 return {message:r.roll?'Awaiting the DM’s ruling.':'Requested a DM roll. The DM can rule after you leave the animal.',...(r.roll?{roll:r.roll,rollPlayer:p.id,rollName:p.name}:{})};
}
export function packView(p){const a=p?.companion;if(!a)return null;return {id:a.id,name:a.name,species:a.species,inventory:{...a.inventory},capacity:companionCapacity(a),level:companionPackLevel(a),available:giftItems(p).filter(i=>i.key!=='gold')}}
