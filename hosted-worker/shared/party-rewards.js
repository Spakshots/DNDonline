// Authoritative, atomic DM inventory and reward adjustments. No client-trusted
// values, no ability to remove equipped gear inadvertently, and no mythic
// reward for ordinary travel. Use explicit narrative victory/major encounter.
import {ITEMS,awardXP} from './rules.js';
import {gearInfo,equipmentFor,BASE_GEAR,RARITIES,gearKey} from './equipment.js';
export function rewardCatalog(){
 return [...Object.entries(ITEMS).map(([key,v])=>({key,name:v.name,rarity:v.rarity,kind:'Supplies'})),...Object.keys(RARITIES).flatMap(rarity=>Object.keys(BASE_GEAR).map(base=>{const key=gearKey(base,rarity),g=gearInfo(key);return {key,name:g.name,rarity,kind:'Equipment'}}))]
}
const err=error=>({error});
export function previewPartyReward(players,req){
 if(!req||!['grant','revoke'].includes(req.mode)||!Array.isArray(req.recipients)||req.recipients.length<1||req.recipients.length>30||new Set(req.recipients).size!==req.recipients.length)return err('Choose distinct campaign characters.');
 const targets=req.recipients.map(id=>typeof id==='string'&&Object.hasOwn(players,id)?players[id]:null);if(targets.some(p=>!p))return err('A selected character is no longer available.');
 const gold=req.gold,xp=req.xp,items=req.items,mode=req.mode,reason=typeof req.reason==='string'?req.reason.replace(/[\u0000-\u001f\u007f]/g,' ').trim():'';
 if(!Number.isInteger(gold)||gold<0||gold>9999||!Number.isInteger(xp)||xp<0||xp>20000||mode==='revoke'&&xp!==0||reason.length>120||!Array.isArray(items)||items.length>6)return err('Enter valid bounded gold, XP, and item quantities.');
 const seen=new Set();let mythic=false;
 for(const item of items){if(!item||typeof item.key!=='string'||seen.has(item.key)||!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>100)return err('Choose unique items with quantities from 1 to 100.');seen.add(item.key);const gear=gearInfo(item.key);if(!gear&&!Object.hasOwn(ITEMS,item.key))return err('Unknown item.');if(gear?.rarity==='mythic')mythic=true}
 if(!gold&&!xp&&!items.length)return err('Choose gold, XP, or at least one item.');
 if(mode==='grant'&&mythic&&(req.majorEncounter!==true||reason.length<3))return err('Legendary gear requires an explicitly marked major encounter and a reason.');
 const sign=mode==='grant'?1:-1;
 for(const p of targets){
  if(!Number.isFinite(p.gold)||p.gold+gold*sign<0||p.gold+gold*sign>999999)return err(p.name+' does not have room for that gold adjustment.');
  if(xp&&p.xp+xp>355000)return err(p.name+' would exceed the XP cap.');
  for(const {key,quantity} of items){const count=p.inventory?.[key]||0,next=count+quantity*sign;if(next<0||next>999)return err(p.name+' has an incompatible quantity of '+(gearInfo(key)?.name||ITEMS[key].name)+'.');if(mode==='revoke'&&next===0&&Object.values(equipmentFor(p)).includes(key))return err(p.name+' must unequip '+(gearInfo(key)?.name||key)+' first.')}
 }
 const parts=[...(gold?[gold+' GP']:[]),...(xp?[xp+' XP']:[]),...items.map(({key,quantity})=>quantity+' × '+(gearInfo(key)?.name||ITEMS[key].name))];
 const fingerprint=JSON.stringify([mode,[...req.recipients].sort(),gold,xp,items.slice().sort((a,b)=>a.key.localeCompare(b.key)),reason,req.majorEncounter===true]);
 return {targets,mode,gold,xp,items,reason,parts,sign,fingerprint}
}
const cleanResult=r=>({message:r.message,recipients:r.recipients,mode:r.mode,parts:r.parts,reason:r.reason,rewards:r.rewards});
export function applyPartyReward(players,receipts,req){
 if(typeof req?.requestId!=='string'||!/^[-a-zA-Z0-9]{12,80}$/.test(req.requestId))return err('Invalid request identifier.');
 // Check replay against the original request before evaluating current inventory;
 // the second invocation must not reapply or fail merely because values changed.
 const previous=receipts.find(r=>r.id===req.requestId);
 if(previous){const f=JSON.stringify([req.mode,[...(Array.isArray(req.recipients)?req.recipients:[])].sort(),req.gold,req.xp,Array.isArray(req.items)?req.items.slice().sort((a,b)=>String(a?.key).localeCompare(String(b?.key))):[],typeof req.reason==='string'?req.reason.replace(/[\u0000-\u001f\u007f]/g,' ').trim():'',req.majorEncounter===true]);return f===previous.fingerprint?{...previous.result,replay:true}:err('Reward identifier already used.')}
 const r=previewPartyReward(players,req);if(r.error)return r;
 for(const p of r.targets){p.gold+=r.gold*r.sign;if(r.xp)awardXP(p,r.xp);for(const {key,quantity} of r.items){p.inventory??={};const n=(p.inventory[key]||0)+quantity*r.sign;if(n)p.inventory[key]=n;else delete p.inventory[key]}}
 const result={mode:r.mode,recipients:r.targets.map(p=>p.id),parts:r.parts,reason:r.reason,rewards:{...(r.gold?{gold:r.gold}:{}),...(r.xp?{xp:r.xp}:{}),...Object.fromEntries(r.items.map(i=>[i.key,i.quantity]))},message:(r.mode==='grant'?'Granted ':'Removed ')+r.parts.join(' · ')+' '+(r.mode==='grant'?'to ':'from ')+r.targets.length+' character'+(r.targets.length===1?'':'s')+'.'};
 receipts.push({id:req.requestId,fingerprint:r.fingerprint,result:cleanResult(result)});if(receipts.length>100)receipts.splice(0,receipts.length-100);return result
}
