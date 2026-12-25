// Optional house rule at 0 HP. A completed injury roll can revive a downed adventurer.
export const maimProtected=o=>!!o?.ownerId&&o.hp>0&&Number.isSafeInteger(o.maimProtection)&&o.maimProtection>=0;
export const maimBlocksTarget=(a,t)=>a?.id!==t?.id&&maimProtected(t);
const rows20=[
 ['Grave wound','health',20],['Broken stride','speed',15],['Weakened grip','carry',30],['Shaken focus','attack',2],
 ['Fractured guard','defense',2],['Deep bruising','health',15],['Wary footing','speed',15],['Strained shoulder','carry',25],
 ['Lingering ache','health',10],['Slow stride','speed',15],['Burden of survival','carry',20],['Uneasy aim','attack',1],
 ['Tender ribs','health',10],['Unsteady guard','defense',1],['Heavy steps','speed',10],['Tender shoulder','carry',15],
 ['Lucky break','none',0],['Narrow escape','none',0],['Stroke of fortune','none',0],['Unmarked','none',0]
].map(([name,kind,value])=>({name,kind,value}));
export const MAIM_KINDS=Object.freeze({health:'Max HP',speed:'Movement speed',carry:'Carrying capacity',attack:'Attack rolls',defense:'Armor class',none:'No lasting penalty'});
export const MAIM_LIMITS=Object.freeze({health:50,speed:50,carry:60,attack:5,defense:5,none:0});
const isInt=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const cap=(n,min,max)=>Math.max(min,Math.min(max,n));
const err=error=>({error});
const clean=s=>typeof s==='string'?s.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,64):'';
export function defaultMaimTable(sides=20){
 if(!isInt(sides,2,100))sides=20;
 return {enabled:true,sides,rows:Array.from({length:sides},(_,i)=>({...rows20[Math.round(i*19/(sides-1))]}))}
}
export function validateMaimTable(v){
 if(!v||typeof v!=='object'||typeof v.enabled!=='boolean'||!isInt(v.sides,2,100))return err('Choose d2 to d100 and whether the Maim Table is enabled.');
 const rows=v.rows===undefined?defaultMaimTable(v.sides).rows:v.rows;
 if(!Array.isArray(rows)||rows.length!==v.sides)return err('Enter one outcome for every face.');
 const table={enabled:v.enabled,sides:v.sides,rows:[]};
 for(let i=0;i<rows.length;i++){const r=rows[i],name=clean(r?.name),kind=r?.kind,value=r?.value;
  if(!name||!Object.hasOwn(MAIM_LIMITS,kind)||!isInt(value,kind==='none'?0:1,MAIM_LIMITS[kind]))return err('Invalid outcome on face '+(i+1)+'.');
  table.rows.push({name,kind,value})
 }
 return {table}
}
export function maimTable(raw){return validateMaimTable(raw).table||defaultMaimTable()}
export function describeMaim(e){if(!e||!Object.hasOwn(MAIM_KINDS,e.kind))return '';if(e.kind==='none')return 'No lasting penalty';return '−'+e.value+(['health','speed','carry'].includes(e.kind)?'%':'')+' '+MAIM_KINDS[e.kind]}
const valid=id=>typeof id==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(id);
export function markMaimDrop(p,deathId,table){
 if(!p||!valid(deathId)||!maimTable(table).enabled)return false;
 const s=p.maim??={effects:[]};if(s.lastDeath===deathId||s.effects.some(e=>e.id===deathId)||(s.seen||[]).includes(deathId))return false;
 if(valid(s.pendingId)){s.pendingMore??=[];if(s.pendingMore.length>=100)return false;s.pendingMore.push(deathId)}else s.pendingId=deathId;
 s.lastDeath=deathId;s.seen=[...(s.seen||[]),deathId].slice(-100);return true
}
export function pendingMaim(p,table){return maimTable(table).enabled&&valid(p?.maim?.pendingId)}
export function skipMaim(p){if(!valid(p?.maim?.pendingId))return false;const m=p.maim,next=m.pendingMore?.shift();if(valid(next))m.pendingId=next;else delete m.pendingId;if(!m.pendingMore?.length)delete m.pendingMore;return true}
export function rollMaim(p,raw,roll,now=Date.now()){
 const table=maimTable(raw);if(!pendingMaim(p,table))return err('No unresolved Maim Table roll.');
 const face=roll(table.sides);if(!isInt(face,1,table.sides))return err('Invalid die roll.');
 const s=p.maim,effect={id:s.pendingId,...table.rows[face-1],at:now};skipMaim(p);
 if(effect.kind!=='none'){if(s.effects.length>=100)s.effects.shift();s.effects.push(effect)}
 s.lastResult={face,sides:table.sides,effect:{...effect}};
 return {face,sides:table.sides,effect:{...effect,description:describeMaim(effect)}}
}
export function removeMaim(p,id){const effects=p?.maim?.effects;if(!Array.isArray(effects))return false;const next=effects.filter(e=>e.id!==id);if(next.length===effects.length)return false;p.maim.effects=next;return true}
export function maimModifiers(p){
 const sums={health:0,speed:0,carry:0,attack:0,defense:0};
 for(const e of p?.maim?.effects||[])if(e&&Object.hasOwn(sums,e.kind)&&isInt(e.value,1,MAIM_LIMITS[e.kind]))sums[e.kind]+=e.value;
 return {healthFactor:1-cap(sums.health,0,50)/100,speedFactor:1-cap(sums.speed,0,50)/100,carryFactor:1-cap(sums.carry,0,60)/100,attackPenalty:cap(sums.attack,0,5),defensePenalty:cap(sums.defense,0,5)}
}
export function effectiveMaxHp(p,base=p?.maxHp||1){return Math.max(1,Math.floor(base*maimModifiers(p).healthFactor+1e-8))}
export function effectiveSpeed(p,base){return Math.max(0,base*maimModifiers(p).speedFactor)}
export function effectiveCarryLimit(p){const factor=maimModifiers(p).carryFactor;return factor===1?null:Math.max(1,Math.floor(60*factor))}
export function maimCarryUsed(p){return Object.values(p?.inventory||{}).reduce((n,v)=>n+(isInt(v,0,999)?v:0),0)}
export function maimStatus(p,table){const pending=pendingMaim(p,table);return {pending,pendingId:pending?p.maim.pendingId:null,sides:maimTable(table).sides,effects:(p?.maim?.effects||[]).map(e=>({...e,description:describeMaim(e)})),modifiers:maimModifiers(p),carryUsed:maimCarryUsed(p),carryLimit:effectiveCarryLimit(p)}}
