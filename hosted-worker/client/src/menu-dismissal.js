// Only an outside pointer, never a menu's own controls or designated movement
// surfaces, dismisses nonblocking gameplay overlays. The battle stays open.
export const MENU_KEEP_OPEN='#inventory-toggle,#sheet-toggle,#character-portrait-toggle,#board-character-info,#character-toggle,#xp-hud,#objective-hud,#realm-location-tag,#dm-menu,#dm-party-toggle,#world-dice-toggle,#board-open,#board-explore,#dm-advanced-open,#dm-encounter-open,#encounter-route,#settings-open,#atlas-open,#dm-simple-advanced,#custom-world-enter,#custom-world-return,#sound,#sound-menu,#fish-interact,#touch-controls,#combat-stick,#board-walk-stick,#combat-step,#jump,#world-dice-toasts';
export function outsideMenuPointer(target,panels){
 if(!target||target.closest?.(MENU_KEEP_OPEN))return false;
 return panels.length>0&&!panels.some(panel=>panel.contains(target));
}
export function battleMenuEscape(event,boardOpen,menuOpen){
 if(!boardOpen||!menuOpen||event.key!=='Escape'||event.repeat||event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return false;
 // Let native selectors close their own popover before closing anything else.
 return !event.target?.closest?.('select,[role=combobox]');
}
