// Presentation only. Never rerolls or changes the authoritative game result.
export function diceEquation(dice,sides,bonus,actual,{minClamp=false}={}){
 if(!Array.isArray(dice)||dice.length<1||dice.length>40||!Number.isInteger(sides)||sides<2||sides>1000||!dice.every(v=>Number.isInteger(v)&&v>=1&&v<=sides)||!Number.isInteger(bonus)||!Number.isInteger(actual))return null;
 const sum=dice.reduce((a,b)=>a+b,0),raw=sum+bonus;
 if(actual!==raw&&!(minClamp&&actual===Math.max(0,raw)))return null;
 return {result:sum,min:dice.length,max:dice.length*sides,equation:{modifier:bonus,total:raw},actual,raw,breakdown:dice.length>1?'['+dice.join(', ')+'] · ':''}
}
export function equationText(face,modifier,total){return face+(modifier<0?' − ':' + ')+Math.abs(modifier)+' = '+total}
