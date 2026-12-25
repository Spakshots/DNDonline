// Presentation only. The shared server estimate continues to determine rewards.
export function difficultyPresentation(value){
 if(!Number.isInteger(value)||value<1||value>10)return {available:false,label:'Difficulty estimate unavailable',score:null,tier:'unknown',segments:Array(10).fill(false)};
 const tier=value>=8?'severe':value>=5?'challenging':'manageable',name=tier[0].toUpperCase()+tier.slice(1),icon=value>=8?'✦':value>=5?'◆':'◇';
 return {available:true,score:value,tier,label:icon+' Estimated difficulty '+value+' / 10 · '+name,segments:Array.from({length:10},(_,i)=>i<value)};
}
export function renderDifficultyMeter(meter,rating,value){
 const p=difficultyPresentation(value);
 if(rating.textContent!==p.label)rating.textContent=p.label;
 meter.hidden=!p.available;meter.dataset.tier=p.tier;
 if(!p.available){meter.removeAttribute('aria-valuenow');meter.removeAttribute('aria-valuetext');return}
 meter.setAttribute('aria-valuenow',String(p.score));meter.setAttribute('aria-valuetext',p.score+' out of 10, '+p.tier);
 p.segments.forEach((active,i)=>{meter.children[i].dataset.filled=String(active)});
}
