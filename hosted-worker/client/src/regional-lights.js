// Pools of regional lamplight belong to each real lamp, with evening/night
// brightening and a still accessible version for reduced-motion players.
const SHAPES=Object.freeze({
 dock:[34,19,13,.83],woven:[27,18,12,.73],brazier:[43,26,16,1.13],shielded:[26,18,10,.44],
 reed:[39,17,14,.71],capital:[36,23,14,.57],carved:[29,19,12,.78],waypost:[34,20,13,.8],
 beacon:[37,22,15,.49],cairn:[32,17,11,.56],astral:[37,18,13,.36],trail:[29,16,11,.78],crystal:[22,16,13,.32]
});
export function regionalLightPlan(l,time,phase='day',weather='clear',reduced=false,projected=false,indoor=false,project=(x,y)=>({x,y})){
 const [w,h,r,v]=SHAPES[l.form]||SHAPES[l.crystal?'crystal':'trail'],color=l.color??(l.crystal?0x98e7d6:0xffcc6e);
 const ground=project(l.groundX??l.x,l.groundY??l.y+17);
 // Project the real ground anchor, then offset light by its original sprite
 // height (the summit prop renderer uses exactly this same projection).
 const lamp=projected?{x:ground.x,y:ground.y+l.y-(l.groundY??l.y+17)}:project(l.x,l.y);
 const dark=indoor||l.crystal?1:phase==='night'?1:phase==='evening'?.70:phase==='morning'?.34:.12;
 const haze=['mist','snow','blizzard'].includes(weather)?1.12:1;
 const pulse=reduced?1:1+v*(.085*Math.sin(time*.0027+l.x*.31)+.045*Math.sin(time*.0061+l.y*.19));
 const power=dark*haze*pulse,out=[];
 // Layered feathered elliptical pools avoid hard circular neon outlines.
 if(!l.crystal)for(let i=0;i<4;i++){const f=1-i*.20;out.push({x:ground.x,y:ground.y+1,w:w*f,h:h*f,color,alpha:power*[.038,.044,.052,.045][i]})}
 for(let i=0;i<4;i++){const f=1-i*.21;out.push({x:lamp.x,y:lamp.y,w:r*2*f,h:r*1.7*f,color,alpha:power*[.05,.072,.09,.11][i]})}
 out.push({x:lamp.x,y:lamp.y,w:3,h:3,color:l.crystal?0xe2fbeb:0xfff0c9,alpha:Math.min(.62,power*.48)});
 return out;
}
export function paintRegionalLights(g,lights,time,phase,weather,reduced,projected,indoor,project){
 let count=0;for(const l of lights){for(const q of regionalLightPlan(l,time,phase,weather,reduced,projected,indoor,project)){g.fillStyle(q.color,q.alpha);g.fillEllipse(Math.round(q.x),Math.round(q.y),q.w,q.h);count++}}
 return count;
}
