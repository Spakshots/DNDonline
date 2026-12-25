// Keep fill aligned with the center of the native slider thumb at both ends.
export function rangePercent(value,min,max){
 const n=Number(value),lo=Number(min),hi=Number(max);
 return Number.isFinite(n)&&Number.isFinite(lo)&&Number.isFinite(hi)&&hi>lo?Math.max(0,Math.min(100,(n-lo)/(hi-lo)*100)):0
}
export function syncRangeFill(input,property='--range-fill'){
 const p=rangePercent(input.value,input.min,input.max);input.style.setProperty(property,p+'%');return p
}
