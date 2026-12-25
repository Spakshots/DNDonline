// The world HUD is its own stacking context, below the full-screen battle.
// Move universal overlays to body's battle layer rather than duplicating them.
export function syncBattlePanelParents(boardOpen,body,panels,dismissOnReturn=false){
 for(const {panel,home} of panels){
  const destination=boardOpen?body:home;
  if(panel.parentElement===destination)continue;
  if(!boardOpen&&dismissOnReturn)panel.hidden=true;
  destination.append(panel)
 }
}

// Move, rather than duplicate, the live battle stick above phone mini panels.
// Stop an active pointer before reparenting to avoid a stuck movement gesture.
export function syncMiniBattleStick(stick,home,body,floating,stop=()=>{}){
 const target=floating?body:home;
 if(stick.parentElement!==target){stop();target.append(stick)}
 stick.classList.toggle('mini-battle-stick',floating);
}

// A fullscreen board covers the realm HUD visually. Keep the covered controls
// out of pointer, keyboard and assistive-technology navigation as well. Shared
// character and inventory panels have already moved out of the world HUD.
export function syncBattleBackground(boardOpen,worldLayers){
 for(const layer of worldLayers)if(layer)layer.inert=!!boardOpen;
}
