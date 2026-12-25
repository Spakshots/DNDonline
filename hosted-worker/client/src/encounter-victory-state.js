// Victory is an authoritative encounter outcome, not a guess based on visible
// tokens. Hidden opponents may still be alive, and the DM may revive enemies.
export function victoryState(view) {
 if(view?.phase!=='active')return null;
 const won=view.won===true||(view.won===undefined&&(view.victoryReady===true||view.report?.claimed===true));
 if(!won)return null;
 const claimed=view.rewarded===true||view.report?.claimed===true;
 return {claimed,title:'Victory',detail:claimed?'Rewards distributed':'Rewards awaiting DM',caption:claimed?'Victory · Rewards distributed':'Victory · Awaiting rewards',roundLabel:'Victory',actionLabel:'Recovery turn'};
}
