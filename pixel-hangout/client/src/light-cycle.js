export function lightPeriod(h=new Date().getHours()){
 return h>=6&&h<9?'morning':h>=9&&h<17?'day':h>=17&&h<20?'evening':'night';
}
export function applyLightPeriod(){
 const period=lightPeriod();document.body.dataset.light=period;return period;
}
