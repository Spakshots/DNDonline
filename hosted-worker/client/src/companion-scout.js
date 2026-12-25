// Wild companions have a small visual exploration utility. This reveals
// only already-existing, currently rendered trail objects; no new reward or
// remote interaction is granted and no hidden campaign content is disclosed.
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export function companionScoutTarget(player,animal,caches,fauna,{trail=false,blocked=false}={}){
 if(!trail||blocked||!player||player.ghost||!(player.hp>0)||animal?.data?.ownerId!==player.id||!animal?.g?.visible||!finite(player)||!finite(animal)||Math.hypot(player.x-animal.x,player.y-animal.y)>100)return null;
 const species=animal.data.species;
 if(!['fox','wolf'].includes(species))return null;
 const d=p=>Math.hypot(player.x-p.x,player.y-p.y);
 if(species==='fox'){
  const target=(caches||[]).filter(c=>!c.open&&finite(c.item)&&d(c.item)>35&&d(c.item)<=150).sort((a,b)=>d(a.item)-d(b.item))[0]?.item;
  return target?{id:target.id,x:target.x,y:target.y,kind:'cache',label:'Cache scent'}:null;
 }
 const target=(fauna||[]).filter(p=>finite(p)&&p.alpha>=.2&&(p.zone===undefined||p.zone===player.zone)).filter(p=>d(p)>52&&d(p)<=155).sort((a,b)=>d(a)-d(b))[0];
 return target?{id:target.id,x:target.x,y:target.y,kind:'wildlife',label:'Wildlife nearby'}:null;
}
export function paintCompanionScout(g,pet,target,time,reduced=false){
 if(!finite(pet)||!finite(target))return;
 const dx=target.x-pet.x,dy=target.y-pet.y,dist=Math.hypot(dx,dy);
 if(dist<1)return;
 const ux=dx/dist,uy=dy/dist,baseX=pet.x,baseY=pet.y-23,color=target.kind==='cache'?0xeed18b:0xb7e2d0;
 const radius=reduced?4.5:4.5+.55*Math.sin(time*.004),tipX=baseX+ux*radius,tipY=baseY+uy*radius;
 g.fillStyle(0x233a30,.70);g.fillEllipse(baseX,baseY,14,13);
 g.lineStyle(1.5,color,.96);
 g.lineBetween(baseX-ux*4,baseY-uy*4,tipX,tipY);
 for(const s of [-1,1]){
  const x=tipX-ux*3.5+s*uy*3,y=tipY-uy*3.5-s*ux*3;g.lineBetween(tipX,tipY,x,y)
 }
}
