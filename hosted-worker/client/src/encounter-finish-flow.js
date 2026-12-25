// Keep one locally observed battle's presentation state; no historical loot
// popups on an ordinary fresh login, and never read loot from other players.
export function createEncounterFinishFlow({load=()=>null,save=()=>{},now=Date.now,knownItem=()=>true}={}){
 let identity='',record=null,receipt=null;
 function persist(){if(identity)save(identity,record)}
 function observe({realmId,playerId,encounter,completed}={}){
  if(!realmId||!playerId)return null;
  const key=JSON.stringify([realmId,playerId]);
  if(identity!==key){identity=key;record=load(key);receipt=null}
  if(['joining','active'].includes(encounter?.phase)&&encounter.id){
   // A new muster supersedes any previous victory, even if cancelled before
   // combat starts or the client has not joined it yet.
   if(record?.id!==encounter.id){
    record=encounter.phase==='active'&&encounter.joined?{id:encounter.id,announced:false,index:0,finished:false}:null;
    receipt=null;persist();
   }
   return null;
  }
  if(!record||record.finished||completed?.id!==record.id||completed.playerId!==playerId||completed.report?.id!==record.id)return null;
  // A stored tab may resume a recently ended battle, but an old receipt cannot
  // interrupt a new login hours later. The server receipt is the only gear source.
  const age=now()-completed.at;if(!Number.isFinite(age)||age>30*60*1000||age< -60*1000){record.finished=true;persist();return null}
  receipt={...completed,gear:(Array.isArray(completed.gear)?completed.gear:[]).filter(knownItem).slice(0,20)};
  return view();
 }
 function view(){
  if(!receipt||!record||record.finished||receipt.id!==record.id||receipt.report?.id!==record.id)return null;
  if(!record.announced)return {kind:'announce',id:record.id,name:receipt.report.name,terrain:receipt.terrain};
  if(record.index<receipt.gear.length)return {kind:'loot',id:record.id,item:receipt.gear[record.index],index:record.index,count:receipt.gear.length};
  return {kind:'stats',id:record.id,report:receipt.report};
 }
 function announcement(encounter){
  if(record?.id===encounter?.id&&!record.announced&&!record.finished&&encounter?.phase==='active'&&encounter.joined&&encounter.won)return {kind:'announce',id:record.id,name:encounter.name,terrain:encounter.terrain};
  return null;
 }
 function dismiss(id){
  if(record?.id!==id)return null;
  if(!record.finished){record.announced=true;persist()}return view();
 }
 function advance(id,index){
  if(record?.id!==id)return null;
  if(record.index===index&&view()?.kind==='loot'){record.index++;persist()}return view();
 }
 function finish(id){if(record?.id===id){record.finished=true;receipt=null;persist()}}
 return {observe,view,announcement,dismiss,advance,finish};
}

// The restored planning table is not a new encounter. Returning from an active
// or cancelled queued encounter closes it, whereas an explicitly opened idle
// planning table stays open. A victory receipt holds it behind the presentation.
export function shouldReturnFromEncounter({open,previousPhase,nextPhase,presentation}={}){
 return !!open&&!presentation&&['active','joining'].includes(previousPhase)&&nextPhase==='idle';
}

// Only an explicit host confirmation, for the same currently won encounter,
// may award and finish from the announcement. Escape/review never awards.
export function victoryAnnouncementChoice(choice,{host=false,encounterId=null,id=null,ready=false,active=false,receipt=false}={}){
 if(receipt)return 'continue';
 if(choice==='review')return 'review';
 if(choice==='award'&&host&&active&&ready&&id&&id===encounterId)return 'award';
 if(!host&&active&&id&&id===encounterId)return 'wait';
 return 'review';
}
