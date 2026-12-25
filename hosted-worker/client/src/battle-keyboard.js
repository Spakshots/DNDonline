// Tactical movement is discrete: one tile per key press, never a browser-repeat
// cascade. All movement is still validated by the normal token controls/server.
const MOVEMENT_KEYS=Object.freeze({w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight',arrowup:'ArrowUp',arrowleft:'ArrowLeft',arrowdown:'ArrowDown',arrowright:'ArrowRight'});
export function movementKey(key){const k=String(key||'').toLowerCase();return Object.hasOwn(MOVEMENT_KEYS,k)?MOVEMENT_KEYS[k]:null}
export function allowsMovementKey(event){
 return !!event&&!event.defaultPrevented&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.isComposing&&
  !event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox],[role=slider],[role=spinbutton],#board-roll-log');
}
export function battleKeyboardStep(event,{open=false,exploring=false,preview=false,modal=false,controlsVisible=false}={}){
 if(!open||exploring||preview||modal||!controlsVisible||!allowsMovementKey(event)||event.repeat)return null;
 return movementKey(event.key);
}
export function blocksBattleMovement(panel){
 return !!panel&& !panel.hidden && panel.id!=='inventory-panel' && panel.id!=='sheet-panel' && (typeof panel.getClientRects!=='function'||panel.getClientRects().length>0);
}

// Ability selection uses the same modal/read-only guards as tactical steps.
export function battleAbilityShortcut(event,{open=false,exploring=false,preview=false,modal=false,controlsVisible=false,index=null}={}){
 return open&&!exploring&&!preview&&!modal&&controlsVisible&&allowsMovementKey(event)&&!event.repeat&&(index===0||index===1)?index:null;
}
