import assert from 'node:assert/strict';import {registerHooks} from 'node:module';import {pathToFileURL} from 'node:url';import {writeFileSync} from 'node:fs';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
import {REGIONS,interactions,canStand} from '../shared/map.js';import {localClimate,climateParticles,DEFAULT_ENVIRONMENT} from '../shared/environment.js';
const {paintZone,paintMountainVista,VISTA_MARGIN,hasMountainVista}=await import('../client/src/art.js');
for(const z of Object.values(REGIONS)){
 let out=[],points=[],count=0;
 const ctx={fillStyle:'',fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));count++;out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+this.fillStyle+'"/>')},beginPath(){points=[]},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},closePath(){},fill(){assert(points.flat().every(Number.isFinite));out.push('<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+this.fillStyle+'"/>');count++}};
 const margin=hasMountainVista(z)?VISTA_MARGIN:0;
 if(margin){paintMountainVista(ctx,z);out.push('<g transform="translate('+margin+' '+margin+')">')}
 paintZone(ctx,z.id);assert(count>1000);for(const q of interactions(z.id))assert(canStand(q.x,q.y,z.id));
 for(const p of climateParticles(localClimate(DEFAULT_ENVIRONMENT,z,Date.UTC(2026,11,21,21)),2000))out.push('<rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" fill="#'+p.color.toString(16)+'" opacity="'+p.alpha+'"/>');
 if(margin)out.push('</g>');
 if(process.env.ART_QA)writeFileSync(process.env.ART_QA+'/'+z.id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+(640+2*margin)+' '+(480+2*margin)+'">'+out.join('')+'</svg>');
 console.log(z.id,count,'finite drawing operations; doors accessible');
}
