// Null means the DM must explicitly decide; ordinary player/battle results
// retain their previous short lifetimes.
export function rulingNotificationPolicy(raw={}){
 const value=raw?.seconds;
 const seconds=typeof value==='number'||(typeof value==='string'&&value.trim())?Number(value):NaN;
 return {timed:raw?.timed===true,seconds:Number.isFinite(seconds)?Math.max(1,Math.min(60,Math.round(seconds))):10};
}
export function notificationLifetime({hasRuling=false,dm=false,outcome=null,settings,ordinary=3200}={}){
 if(outcome)return 4200;
 if(!hasRuling||!dm)return ordinary;
 const policy=rulingNotificationPolicy(settings);
 return policy.timed?1000*policy.seconds:null;
}
