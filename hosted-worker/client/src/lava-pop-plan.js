// Windows of actual bubble/burst passages already present in Cinderfall ambience.
// They contain no new audio; a playback plan selects and retimes old material.
const passages=Object.freeze([
 [2.78,.65],[7.48,.44],[8.04,.36],[11.68,.65],[23.08,.7],
 [31.58,.62],[35.18,.40],[35.83,.37],[36.29,.52],[48.18,.70],[54.78,.60]
]);
export function nextLavaPop(previous=null,random=Math.random){
 const unit=()=>Math.max(0,Math.min(.999999999,Number(random())||0));
 let index=Math.floor(unit()*passages.length);
 if(index===previous?.index)index=(index+1)%passages.length;
 const [offset,duration]=passages[index];
 return {index,offset,duration,gap:previous?4.5+unit()*9:2+unit()*5,rate:.84+unit()*.31,volume:1.15+unit()*.9};
}
