// The wallet and pack are independent of the stat sheet's other controls.
// Leave those controls mounted during live money/item refreshes, except when
// equipment or a real character stat (including a finite carry cap) changes.
export function sheetStaticKey(p,derived,dm,globalLock){
 const {gold,inventory,x,y,zone,facing,moving,travelRevision,restStatus,creatureJournal,battleChronicle,vistaJournal,monumentJournal,naturalistJournal,...staticProfile}=p;
 if(staticProfile.maim&&staticProfile.maim.carryLimit==null){
  const {carryUsed,...maim}=staticProfile.maim;staticProfile.maim=maim;
 }
 return JSON.stringify([dm,!!globalLock,staticProfile,derived]);
}
export const sheetPackKey=p=>JSON.stringify([p.gold||0,p.inventory||{}]);
