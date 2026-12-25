// Only use credited, genuine species-specific recordings from field audio.
// Preserve quiet spacing and respect the owner's companion-audio preference.
const kinds=Object.freeze({husky:['bark'],horse:['horse'],camel:['camel1','camel2'],wolf:['wolf1','wolf2'],fox:['fox1','fox2'],mule:['mule1','mule2']});
export const companionRecordingNames=species=>kinds[species]||[];
export function companionVoiceChoice(species,random=Math.random){
 const names=companionRecordingNames(species);if(!names.length)return null;
 return names[Math.min(names.length-1,Math.max(0,Math.floor(random()*names.length)))];
}
export function nearbyCompanionVoice(sprites,player,options=null){
 if(!player||!Number.isFinite(player.x)||!Number.isFinite(player.y))return null;
 const choices=[];for(const a of sprites||[]){
  const species=a?.data?.species;if(!a?.g?.visible||!companionRecordingNames(species).length)continue;
  // Town background layers already include recorded horses/camels. A
  // personal pack animal may vocalize; don't double up unowned city stock.
  if(species!=='husky'&&!a.data.ownerId)continue;
  const distance=Math.hypot(a.x-player.x,a.y-player.y);
  if(Number.isFinite(distance)&&distance<=110)choices.push({species,distance,...(a.data.id?{id:a.data.id}:{})});
 }
 choices.sort((a,b)=>a.distance-b.distance||String(a.id||a.species).localeCompare(String(b.id||b.species)));
 if(!choices.length)return null;
 if(!options)return choices[0];
 // Prevent the nearest dog from monopolizing a multi-pet party's ambience.
 // Prefer alternating callers if another is nearby; weight toward the ears
 // of the listener without making distant recordings as loud as close ones.
 const alternatives=choices.filter(a=>a.id!==options.previousId);
 const pool=alternatives.length?alternatives:choices;
 const weight=a=>1/(1+a.distance/45),total=pool.reduce((n,a)=>n+weight(a),0);
 let roll=Math.max(0,Math.min(.999999,Number((options.random||Math.random)())||0))*total;
 for(const a of pool){roll-=weight(a);if(roll<=0)return a}
 return pool.at(-1)
}
export function companionVoiceDelay(species,random=Math.random){
 return species==='husky'?25000+random()*30000:species==='wolf'?95000+random()*60000:species==='fox'?85000+random()*60000:species==='mule'?50000+random()*55000:species==='camel'?100000+random()*50000:45000+random()*45000;
}
