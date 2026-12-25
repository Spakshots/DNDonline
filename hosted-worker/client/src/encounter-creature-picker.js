import {ENEMY_PRESETS,difficultyStats} from '../../shared/encounter.js';
import {searchAtlasPlaces} from './atlas-search.js';
import {BATTLE_TERRAINS,resolveBattleTerrain} from '../../shared/battle-terrain.js';
const entries=Object.entries(ENEMY_PRESETS).map(([id,v])=>({id,name:v.name,kind:id}));
export function creatureSearch(query){
 return String(query||'').trim()?searchAtlasPlaces(entries,query,id=>ENEMY_PRESETS[id]?.name,entries.length):entries.map(v=>({...v,label:v.name}));
}
// Setting suggestions are advisory. Every preset is still available, and
// selection never changes the encounter arena, authored stats or difficulty.
const habitats=Object.freeze({
 forest:['scout','brute','beast','wolf','deer','bear','bird','fox','hare','boar','bandit'],
 jungle:['scout','beast','bird','lizard','boar','serpent','spider','mystic','guardian'],
 desert:['raider','scorpion','sentinel','lizard','mystic','bandit'],
 swamp:['frog','crocodile','slime','spirit','bird','serpent','boar'],
 snow:['yeti','icewraith','frostzombie','wolf','hare','fox','bear'],
 cave:['bat','spider','crystal','guardian','slime','spirit'],
 coast:['crab','pirate','bird','lizard','bandit','spirit'],
 city:['knight','bandit','raider','brute','scout','mystic'],
 ruins:['guardian','sentinel','mystic','spirit','knight','frostzombie','spider','bat'],
 storm:['drake','yeti','icewraith','guardian','crystal','bird','bear']
});
export const creatureSetting=(choice,biome)=>Object.hasOwn(BATTLE_TERRAINS,choice)?choice:choice==='auto'&&biome?resolveBattleTerrain({choice,biome}):null;
export function creatureSuggestions(setting){return Object.hasOwn(habitats,setting)?habitats[setting].map(id=>({id,name:ENEMY_PRESETS[id].name})):[]}
export function creatureChoices(query,setting,localOnly=false){
 const results=creatureSearch(query),suggested=new Set(creatureSuggestions(setting).map(v=>v.id));
 const matches=localOnly&&suggested.size?results.filter(v=>suggested.has(v.id)):results;
 if(!String(query||'').trim()&&suggested.size)return matches.toSorted((a,b)=>Number(suggested.has(b.id))-Number(suggested.has(a.id)));
 return matches;
}
// An inline picker replaces the automatic placeholder addition. Existing
// enemy rows stay untouched until a named creature is explicitly selected.
export function bindCreaturePicker(button,{allowed,onSelect,sliders,insert,setting=()=>null}){
 const panel=document.createElement('section'),input=document.createElement('input'),status=document.createElement('small'),list=document.createElement('div'),local=document.createElement('button');
 panel.className='encounter-creature-picker';panel.hidden=true;panel.id='encounter-creature-picker';panel.setAttribute('aria-label','Add a creature');
 input.type='search';input.placeholder='Find a creature…';input.setAttribute('aria-label','Find a creature to add');input.autocomplete='off';
 status.className='dm-help';status.setAttribute('role','status');list.className='encounter-creature-results';list.setAttribute('role','group');list.setAttribute('aria-label','Creature choices');local.type='button';local.className='encounter-creature-setting';local.setAttribute('aria-pressed','false');local.hidden=true;panel.append(input,local,status,list);
 insert?.(panel);button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');
 let matches=[],lastKey="",localOnly=false;
 function render(){
  if(panel.hidden)return;
  const levels=sliders(),region=setting(),suggested=new Set(creatureSuggestions(region).map(v=>v.id));if(!suggested.size)localOnly=false;const key=JSON.stringify([input.value,levels,allowed(),region,localOnly]);if(key===lastKey)return;lastKey=key;
  local.hidden=!suggested.size;local.setAttribute('aria-pressed',String(localOnly));local.textContent=localOnly?'Suggested only · '+BATTLE_TERRAINS[region]+' (show all)':'Show '+suggested.size+' suggested for '+(BATTLE_TERRAINS[region]||'this setting');
  matches=creatureChoices(input.value,region,localOnly);
  status.textContent=matches.length?matches.length+' of '+(localOnly?suggested.size:entries.length)+' creatures · stats at current difficulty':'No creatures match. Your encounter is unchanged.';
  list.replaceChildren();list.scrollTop=0;
  for(const [index,v] of matches.entries()){
   const b=document.createElement('button'),name=document.createElement('strong'),stats=document.createElement('small');b.type='button';name.textContent=v.label;
   const stat=difficultyStats(v.id,...levels);stats.textContent=stat.hp+' HP · AC '+stat.ac+' · '+(stat.attack>=0?'+':'')+stat.attack+' hit'+(suggested.has(v.id)?' · Local fit':'');
   b.append(name,stats);b.setAttribute('aria-label','Add '+v.label);b.disabled=!allowed();
   b.onclick=()=>{if(allowed()&&onSelect(v.id)!==false){reset();button.focus?.({preventScroll:true})}};
   b.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp','Home','End','Escape'].includes(e.key))return;e.preventDefault();e.stopPropagation();
    if(e.key==='Escape'){reset();button.focus?.({preventScroll:true});return}
    if(e.key==='ArrowUp'&&!index){input.focus();return}
    list.children[e.key==='Home'?0:e.key==='End'?matches.length-1:e.key==='ArrowDown'?Math.min(index+1,matches.length-1):index-1]?.focus?.({preventScroll:true});
   };
   list.append(b);
  }
 }
 local.onclick=()=>{localOnly=!localOnly;render()};
 function reset(){panel.hidden=true;input.value='';localOnly=false;matches=[];lastKey='';list.replaceChildren();button.textContent='+ Add enemy';button.setAttribute('aria-expanded','false')}
 function refresh(){if(!allowed()){reset();button.disabled=true;return}button.disabled=false;if(!panel.hidden)render()}
 button.onclick=()=>{if(!allowed())return;if(!panel.hidden){reset();return}
  panel.hidden=false;input.value='';button.textContent='Cancel add';button.setAttribute('aria-expanded','true');render();
  if(!matchMedia('(pointer: coarse)').matches)input.focus?.({preventScroll:true});panel.scrollIntoView?.({block:'nearest'})
 };
 input.oninput=render;
 input.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();reset();button.focus?.({preventScroll:true})}else if(e.key==='ArrowDown'&&matches.length){e.preventDefault();list.children[0]?.focus?.()}else if(e.key==='Enter'&&matches.length===1){e.preventDefault();list.children[0]?.click?.()}else if(e.key==='Enter')e.preventDefault()};
 reset();
 return {panel,reset,refresh};
}
