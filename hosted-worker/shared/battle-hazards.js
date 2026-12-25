import {applyDamageAffinity,effectiveAffinities} from './damage-affinities.js';
import {temporaryHp,absorbDamage} from './temporary-hp.js';
import {afterTokenDamage} from './death-saves.js';
import {pendingConcentration} from './concentration.js';
// Optional DM-authored arena events apply explicit fixed damage, optionally
// adjusted by the DM's own saving throw rulings; never generate dice automatically.
export const BATTLE_HAZARDS=Object.freeze({
 lava:{name:'Lava eruption',type:'Fire',damage:8,color:'#f0a05a'},
 frost:{name:'Glacial burst',type:'Cold',damage:6,color:'#a4e4ff'},
 lightning:{name:'Lightning strike',type:'Lightning',damage:8,color:'#e4c4ff'},
 venom:{name:'Poison mist',type:'Poison',damage:4,color:'#b6d981'},
 acid:{name:'Acid flood',type:'Acid',damage:6,color:'#b4c865'},
 rockfall:{name:'Falling debris',type:'Bludgeoning',damage:6,color:'#dfb294'},
 thorns:{name:'Rising thorns',type:'Piercing',damage:4,color:'#b9df9b'},
 curse:{name:'Shadow curse',type:'Necrotic',damage:6,color:'#d9b2ee'},
 surge:{name:'Arcane eruption',type:'Force',damage:6,color:'#bbcbff'}
});
const error=message=>({error:message});
export function hazardEligible(board,players={}){
 const ids=board?.encounter?.tokenIds||board?.encounter?.participants||[];
 return (board?.objects||[]).filter(o=>o.type==='token'&&ids.includes(o.id)&&!o.hidden&&o.hp>0&&!players[o.ownerId]?.ghost&&(!Array.isArray(board.hazardEligibleIds)||board.hazardEligibleIds.includes(o.id)))
}
export const HAZARD_RADII=Object.freeze([5,10,15,20,30]);
export function hazardAreaTargets(board,area,players={}){
 const grid=board?.grid||24;
 if(!Number.isInteger(grid)||grid<4||grid>80||!area||area.grid!==grid||!Number.isInteger(area.cx)||!Number.isInteger(area.cy)||area.cx<0||area.cy<0||area.cx>grid||area.cy>grid||!HAZARD_RADII.includes(area.radius))return null;
 return hazardEligible(board,players).filter(o=>Math.max(Math.abs(Math.round(o.x*grid)-area.cx),Math.abs(Math.round(o.y*grid)-area.cy))*5<=area.radius).map(o=>o.id);
}
export function hazardBlocked(board){
 if(board?.encounter?.phase!=='active'||!board.active||!board.round||board.encounter.rewarded||board.encounter.victoryReady)return 'Use hazards only during an active, unresolved encounter.';
 const ids=board.encounter.tokenIds||board.encounter.participants||[];if(!board.objects.some(o=>o.type==='token'&&!o.ownerId&&o.hp>0&&ids.includes(o.id)))return 'The enemy side is defeated; finish the encounter.';
 if(board.pendingDamage||board.pendingShove)return 'Resolve or cancel the pending attack or contest first.';
 if(pendingConcentration(board).length)return 'Resolve pending concentration saves first.';
 return '';
}
export function previewBattleHazard(board,input,players={}){
 const blocked=hazardBlocked(board);if(blocked)return error(blocked);
 const preset=Object.hasOwn(BATTLE_HAZARDS,input?.preset)?BATTLE_HAZARDS[input.preset]:null;
 if(!preset)return error('Choose an arena hazard.');
 if(!Number.isInteger(input.amount)||input.amount<1||input.amount>50)return error('Damage must be a whole number from 1 to 50.');
 const ids=input.targetIds;if(!Array.isArray(ids)||!ids.length||ids.length>40||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||id.length>70))return error('Select 1–40 unique combatants.');
 if(input.area!==undefined){const areaIds=hazardAreaTargets(board,input.area,players);if(!areaIds||areaIds.length!==ids.length||areaIds.some(id=>!ids.includes(id)))return error('The area or affected combatants changed. Review the current selection.');}
 let saves=null;
 if(input.savingThrow!==undefined){
  const q=input.savingThrow;
  if(!q||!['half','none'].includes(q.onSuccess)||!Array.isArray(q.results)||q.results.length!==ids.length)return error('Choose the damage rule and record a ruling for each affected combatant.');
  saves=new Map();
  for(const result of q.results){if(!result||!ids.includes(result.id)||saves.has(result.id)||typeof result.passed!=='boolean')return error('Record one saving throw ruling for each affected combatant.');saves.set(result.id,result.passed)}
 }
 const available=hazardEligible(board,players),rows=[];
 for(const id of ids){
  const o=available.find(q=>q.id===id);if(!o)return error('A selected combatant is no longer eligible.');
  const passed=saves?.get(id),baseDamage=passed?(input.savingThrow.onSuccess==='none'?0:Math.floor(input.amount/2)):input.amount;
  const applied=applyDamageAffinity(baseDamage,effectiveAffinities(o),preset.type),hp=o.hp,tempHp=temporaryHp(o),absorbed=Math.min(tempHp,applied.damage),hpLost=Math.min(hp,applied.damage-absorbed);
  rows.push({id:o.id,name:o.label||'Combatant',hp,tempHp,maxHp:o.maxHp,damage:applied.damage,affinity:applied.affinity,hpLost,absorbed,remaining:hp-hpLost,remainingTempHp:tempHp-absorbed,...(saves?{saveResult:passed?'passed':'failed',baseDamage}:{})})
 }
 // Validate the exact forecast rather than trusting any client damage.
 const stamp=JSON.stringify([board.encounter.id,board.turnSequence||0,input.preset,input.amount,input.area?[input.area.grid,input.area.cx,input.area.cy,input.area.radius]:null,saves?[input.savingThrow.onSuccess,ids.map(id=>saves.get(id))]:null,rows.map(({id,hp,tempHp,maxHp,affinity})=>[id,hp,tempHp,maxHp,affinity])]);
 return {name:preset.name,type:preset.type,rows,stamp}
}
export function applyBattleHazard(board,input,players={}){
 if(typeof input?.stamp!=='string'||input.stamp.length>10000||input.confirm!==true)return error('Preview and confirm the hazard first.');
 const plan=previewBattleHazard(board,input,players);if(plan.error)return plan;
 if(input.stamp!==plan.stamp)return error('Combatant health, defenses or turn changed. Review the new preview.');
 for(const row of plan.rows){
  const o=board.objects.find(t=>t.id===row.id),buffer=absorbDamage(o,row.damage);
  afterTokenDamage(o,row.hp,buffer.excess,false);
 }
 return plan
}
