// The displayed F action and the action invoked by F/click use the same
// priority. Ordinary doors still trigger independently on physical entry.
export function selectWorldInteraction({gate,animal,wild,population,service,camp,resource,rune,archery,vista,lens,glass,grotto,monument,naturalist,tidepool,wisp,bell,spring,activeFish=false,canFish=false}={}){
 if(gate?.direction)return {kind:'travel',value:gate,visible:true};
 if(spring)return {kind:'spring',value:spring,visible:true};
 if(bell)return {kind:'bell',value:bell,visible:true};
 if(wisp&&!activeFish)return {kind:'wisp',value:wisp,visible:true};
 if(tidepool&&!activeFish)return {kind:'tidepool',value:tidepool,visible:true};
 if(lens)return {kind:'lens',value:lens,visible:true};
 if(grotto)return {kind:'grotto',value:grotto,visible:true};
 if(glass)return {kind:'glass',value:glass,visible:true};
 if(vista)return {kind:'vista',value:vista,visible:true};
 if(archery)return {kind:'archery',value:archery,visible:true};
 if(rune)return {kind:'rune',value:rune,visible:true};
 if(animal)return {kind:'animal',value:animal,visible:true};
 if(wild)return {kind:'wild',value:wild,visible:true};
 if(population)return {kind:'population',value:population,visible:true};
 if(service)return {kind:'service',value:service,visible:true};
 if(camp)return {kind:'camp',value:camp,visible:true};
 if(resource)return {kind:'resource',value:resource,visible:true};
 if(monument&&!activeFish)return {kind:'monument',value:monument,visible:true};
 if(naturalist&&!activeFish)return {kind:'naturalist',value:naturalist,visible:true};
 if(activeFish)return {kind:'fish',visible:false};
 if(gate)return {kind:'travel',value:gate,visible:false};
 if(canFish)return {kind:'fish',visible:false};
 return null;
}
