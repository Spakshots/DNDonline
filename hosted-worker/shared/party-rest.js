import {effectiveMaxHp} from './maim.js';
// 2024/5.2.1-inspired Hit Point Dice, with narrative time adjudicated by the DM.
// 1h/8h in-world rests are resolved immediately; no real-hours timer.
import {CLASSES,modifier,ITEMS} from './rules.js';
export const REST_WINDOW_MS=15*60*1000;
const bad=error=>({error}),validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{12,80}$/.test(id);
export function hitDiceFor(p){
 return Object.entries(p?.classes||{[p?.className]:p?.level||1}).filter(([c,n])=>Object.hasOwn(CLASSES,c)&&Number.isInteger(n)&&n>0).map(([className,total])=>({className,die:CLASSES[className].die,total,remaining:Math.max(0,total-Math.max(0,Math.min(total,Number(p.hitDiceSpent?.[className])||0)))}))
}
export function restView(rest,p,now=Date.now()){
 return {open:!!p&&rest?.kind==='short'&&rest.expiresAt>now&&rest.recipients.includes(p.id),restId:p&&rest?.recipients?.includes(p.id)?rest.id:null,dice:hitDiceFor(p),hp:p?.hp||0,maxHp:p?effectiveMaxHp(p):0}
}
export function dmRestTransition(state,players,req,now=Date.now()){
 if(!['short','long','close'].includes(req?.action)||!validId(req.requestId))return bad('Choose a rest action.');
 const recipients=Array.isArray(req.recipients)?req.recipients:[],fingerprint=JSON.stringify([req.action,[...recipients].sort(),req.consumeRation===true]),prev=state.receipts?.find(q=>q.id===req.requestId);
 if(prev)return prev.fingerprint===fingerprint?{...prev.result,replay:true}:bad('Rest identifier already used.');
 if(req.confirm!=='REST')return bad('Review and confirm the narrative rest.');
 if(req.action==='close'){if(!state.current)return bad('No open short rest.');const targets=state.current.recipients.slice();state.current=null;return remember(state,req,fingerprint,{message:'Short rest closed.',targets,kind:'close'})}
 if(!recipients.length||recipients.length>30||new Set(recipients).size!==recipients.length||recipients.some(id=>typeof id!=='string'||!Object.hasOwn(players,id)))return bad('Select existing campaign characters.');
 const targets=recipients.map(id=>players[id]);if(targets.some(p=>p.ghost||p.hp<1))return bad('Selected characters must be conscious and not in ghost mode.');
 if(req.action==='short'){
  if(state.current&&state.current.expiresAt>now)return bad('Close the existing short rest first.');
  state.current={id:req.requestId,kind:'short',recipients:recipients.slice(),openedAt:now,expiresAt:now+REST_WINDOW_MS};return remember(state,req,fingerprint,{message:'Short rest opened. Players can spend Hit Dice on their character sheets.',targets:recipients,kind:'short'});
 }
 // A long rest restores all HP and spent dice. Optional ration consumption
 // applies only to campaigns that enable hunger and validates all targets first.
 if(state.current&&state.current.expiresAt>now)return bad('Close the existing short rest first.');
 if(req.consumeRation===true&&targets.some(p=>p.rules?.hunger!==false&&!(p.inventory?.ration>0)))return bad('At least one selected adventurer has no travel ration. Unselect them or waive the ration requirement.');
 for(const p of targets){p.hp=effectiveMaxHp(p);p.tempHp=0;p.hitDiceSpent={};p.speciesTalentUsed=[];if(req.consumeRation===true&&p.rules?.hunger!==false){p.inventory.ration--;if(!p.inventory.ration)delete p.inventory.ration;p.hunger=Math.min(p.maxHunger,p.hunger+ITEMS.ration.food)}}
 state.current=null;return remember(state,req,fingerprint,{message:'Long rest completed. HP, Hit Dice and species talents restored.',targets:recipients,kind:'long'});
}
function remember(state,req,fingerprint,result){state.receipts??=[];state.receipts.push({id:req.requestId,fingerprint,result});if(state.receipts.length>50)state.receipts.splice(0,state.receipts.length-50);return result}
export function spendHitDie(p,state,req,roll,now=Date.now()){
 if(!validId(req?.requestId))return bad('Invalid roll identifier.');
 const prior=p.restRolls?.find(r=>r.id===req.requestId);if(prior)return prior.className===req.className?{...prior.result,replay:true}:bad('Roll identifier already used.');
 if(!restView(state.current,p,now).open||req.restId!==state.current.id)return bad('The DM must open a short rest first.');
 if(p.ghost||p.hp<1||p.hp>=effectiveMaxHp(p))return bad('You must be conscious and below full health.');
 const die=hitDiceFor(p).find(d=>d.className===req.className);if(!die||die.remaining<1)return bad('No Hit Dice of that class remain.');
 const natural=roll(die.die);if(!Number.isInteger(natural)||natural<1||natural>die.die)return bad('Invalid dice roll.');
 const bonus=modifier(p.abilities?.CON||10),total=Math.max(1,natural+bonus),healed=Math.min(effectiveMaxHp(p)-p.hp,total);
 p.hitDiceSpent??={};p.hitDiceSpent[die.className]=(p.hitDiceSpent[die.className]||0)+1;p.hp+=healed;
 const result={natural,bonus,total,healed,die:die.die,message:'Hit Die: '+natural+(bonus>=0?' + ':' − ')+Math.abs(bonus)+' = '+total+' · restored '+healed+' HP'};
 p.restRolls??=[];p.restRolls.push({id:req.requestId,className:req.className,result});if(p.restRolls.length>50)p.restRolls.splice(0,p.restRolls.length-50);return result
}
