// D&D SRD 5.2.1 random ability generation: six groups of 4d6, drop the lowest.
// Luck metric is an exact mid-percentile of the SUM of the six independent scores,
// not a ranking of real users. BigInt avoids losing count precision at 6^24 outcomes.
export const SCORE_KEYS=Object.freeze(['STR','DEX','CON','INT','WIS','CHA']);
const counts=Array(19).fill(0n);
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)for(let d=1;d<=6;d++)counts[a+b+c+d-Math.min(a,b,c,d)]++;
let distribution=[1n];for(let n=0;n<6;n++){const next=Array(distribution.length+18).fill(0n);for(let i=0;i<distribution.length;i++)for(let score=3;score<=18;score++)next[i+score]+=distribution[i]*counts[score];distribution=next}
const outcomes=distribution.reduce((a,b)=>a+b,0n);
export const MEAN_ROLL_TOTAL=Number(distribution.reduce((a,n,k)=>a+BigInt(k)*n,0n))/Number(outcomes);
export function rollLuck(scores){
 if(!Array.isArray(scores)||scores.length!==6||!scores.every(n=>Number.isInteger(n)&&n>=3&&n<=18))return null;
 const total=scores.reduce((a,b)=>a+b,0),below=distribution.slice(0,total).reduce((a,b)=>a+b,0n),tie=distribution[total];
 const percentile=100*(Number(below)+Number(tie)/2)/Number(outcomes);
 return {total,mean:MEAN_ROLL_TOTAL,percentile,aboveAveragePercent:100*(total-MEAN_ROLL_TOTAL)/MEAN_ROLL_TOTAL};
}
export function createAbilityRoll(roll){
 const groups=Array.from({length:6},()=>{const dice=Array.from({length:4},()=>roll(6));if(!dice.every(n=>Number.isInteger(n)&&n>=1&&n<=6))throw Error('Invalid d6 source');const drop=dice.indexOf(Math.min(...dice));return {dice,drop,score:dice.reduce((sum,n,i)=>sum+(i===drop?0:n),0)}});
 return {groups,scores:groups.map(g=>g.score),luck:rollLuck(groups.map(g=>g.score))}
}
export function validateAssignment(scores,assignment){
 if(!rollLuck(scores)||!assignment||typeof assignment!=='object'||!SCORE_KEYS.every(k=>Number.isInteger(assignment[k])&&assignment[k]>=3&&assignment[k]<=18))return false;
 return SCORE_KEYS.map(k=>assignment[k]).sort((a,b)=>a-b).join(',')===[...scores].sort((a,b)=>a-b).join(',')
}
