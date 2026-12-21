// Deterministic local-scene movement for imported-map residents.
// They roam along checked, short paths around their authored home marker.
export function boardNpcPosition(npc,objects,time=Date.now()){
 let seed=0;for(const c of npc.id||'npc')seed=(seed*31+c.charCodeAt(0))>>>0;
 const theta=(time/2200+seed*.013)%(Math.PI*2),rx=.021+(seed%8)*.002,ry=.016+(seed%5)*.002;
 const x=Math.max(.03,Math.min(.97,npc.x+Math.sin(theta)*rx)),y=Math.max(.03,Math.min(.97,npc.y+Math.cos(theta)*ry));
 if(objects.some(o=>['building','wall'].includes(o.type)&&!o.hidden&&x>=Math.min(o.x,o.x2)&&x<=Math.max(o.x,o.x2)&&y>=Math.min(o.y,o.y2)&&y<=Math.max(o.y,o.y2)))return {...npc,moving:false,facing:'down'};
 return {...npc,x,y,moving:true,facing:Math.cos(theta)>0?'right':'left'};
}
