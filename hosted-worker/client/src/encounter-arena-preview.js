import {battleTerrainName} from '../../shared/battle-terrain.js';
import {makeBossEffects} from './boss-effects.js';
import {createBattleTerrain} from './battle-terrain-art.js';
import {paintEnemy} from './enemy-art.js';
import {drawCharacter} from './art.js';
import {RACES} from '../../shared/races.js';
export function createArenaPreview(canvas,caption){
 let paint=null,last=null;const bossFx=makeBossEffects({reduced:()=>true,sound:()=>{},active:()=>false,cinematicIntro:true});
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 function render(model,seed){
  const key=JSON.stringify([seed,model]);if(key===last)return;
  const name=model?battleTerrainName(model.terrain):'Arena preview';
  canvas.hidden=!model||model.uploaded||model.unavailable;
  if(!model||model.unavailable){caption.textContent='Not enough open space to preview this formation.';last=key;return}
  if(model.uploaded){caption.textContent='Uploaded battle map · existing artwork and token positions will be used.';last=key;return}
  caption.textContent=name+' · '+model.enemies.length+' '+(model.enemies.length===1?'enemy':'enemies')+' · '+model.party.length+' '+(model.party.length===1?'adventurer':'adventurers')+(model.boss>=0?' · '+model.enemies[model.boss].label+' in the lead':'')+'. Fresh arena · positions are generated for this encounter.';
  if(!ctx)return;ctx.setTransform(1,0,0,1,0,0);try{paint??=createBattleTerrain();paint(ctx,w,h,model.terrain,seed,0,true);
  ctx.strokeStyle='#efe1ad24';ctx.beginPath();for(let i=1;i<24;i++){ctx.moveTo(i*w/24,0);ctx.lineTo(i*w/24,h);ctx.moveTo(0,i*h/24);ctx.lineTo(w,i*h/24)}ctx.stroke();
  const size=Math.min(w,h)*.075;
  for(const o of [...model.enemies].sort((a,b)=>Number(b.boss)-Number(a.boss)||a.y-b.y)){
   if(o.boss){bossFx.drawToken(ctx,o,w,h,0,0,false);continue}
   ctx.save();try{ctx.translate(o.x*w-size/2,o.y*h-size);ctx.scale(size/32,size/36);paintEnemy(ctx,o.enemyPreset,0)}finally{ctx.restore()}
  }
  for(const [i,p] of model.party.entries()){
   ctx.save();try{ctx.translate(p.x*w-size/2,p.y*h-size);ctx.scale(size/32,size/36);drawCharacter(ctx,RACES[p.race]||RACES[i%8]||RACES[0],'down',0,0,true)}finally{ctx.restore()}
   ctx.strokeStyle='#e3d1a074';ctx.beginPath();ctx.ellipse(p.x*w,p.y*h,Math.max(3,size*.39),Math.max(2,size*.15),0,0,Math.PI*2);ctx.stroke();
  }
  last=key;
  }catch{canvas.hidden=true;caption.textContent=name+' · Visual preview unavailable; your encounter settings are unchanged.';}
 }
 return {render};
}
