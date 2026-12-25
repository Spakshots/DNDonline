// D&D 2024 Basic Rules: temporary HP is a separate, non-stacking buffer.
// https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game
export const temporaryHp=o=>Number.isInteger(o?.tempHp)?Math.max(0,Math.min(999,o.tempHp)):0;
export const validTemporaryHp=n=>Number.isInteger(n)&&n>=0&&n<=999;
export function replaceTemporaryHp(o,n){
 if(!validTemporaryHp(n))return 'Choose 0–999 temporary HP.';
 o.tempHp=n;return null;
}
export function absorbDamage(o,damage){
 const amount=Math.max(0,Math.trunc(damage)),prior=temporaryHp(o),absorbed=Math.min(prior,amount);
 if(absorbed)o.tempHp=prior-absorbed;
 const excess=amount-absorbed,previous=o.hp??10;
 o.hp=Math.max(0,previous-excess);
 return {absorbed,excess,hpLost:previous-o.hp,remainingTempHp:temporaryHp(o)};
}
