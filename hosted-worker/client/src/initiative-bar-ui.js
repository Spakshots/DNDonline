// Use only the already-authorized board projection. Do not infer hidden actors.
export function pendingTurnReason(board){
 if(board?.pendingDamage)return 'Roll or cancel damage before advancing.';
 if(board?.pendingShove)return 'Resolve the '+(board.pendingShove.effect==='grapple'?'grapple':'shove')+' save before advancing.';
 if(board?.objects?.some(o=>o.concentration?.pending))return 'Resolve concentration before advancing.';
 return '';
}
// Scroll horizontally only; a combat turn must not jump the whole page.
// Repeated board polls should not undo an intentional manual scroll.
export function activeChipScroll(left,width,scrollWidth,chipLeft,chipRight,padding=5){
 if(!(width>0)||scrollWidth<=width)return left;
 const max=Math.max(0,scrollWidth-width);
 if(chipLeft<left+padding)return Math.max(0,Math.min(max,chipLeft-padding));
 if(chipRight>left+width-padding)return Math.max(0,Math.min(max,chipRight-width+padding));
 return left;
}
export function revealActiveChip(list){
 const chip=list?.querySelector('[aria-current="step"]');if(!chip||!list.clientWidth)return;
 const r=list.getBoundingClientRect(),c=chip.getBoundingClientRect(),left=list.scrollLeft;
 const next=activeChipScroll(left,list.clientWidth,list.scrollWidth,c.left-r.left+left,c.right-r.left+left);
 if(next!==left)list.scrollLeft=next;
}
