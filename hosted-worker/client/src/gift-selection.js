// An async inventory/options read must never repaint the shared item list after
// the gift panel is closed or after a newer request starts.
export function createGiftReadGuard(){
 let generation=0;
 return {start:()=>++generation,cancel:()=>++generation,current:(id,open)=>open&&id===generation};
}
export function reconcileGiftSelection(items,people,previous,target){
 const quantities=new Map();
 for(const item of items){
  const available=Math.max(0,Math.trunc(Number(item.count)||0));
  const amount=Math.min(available,Math.max(0,Math.trunc(Number(previous.get(item.key))||0)));
  if(amount)quantities.set(item.key,amount);
 }
 return {quantities,target:people.some(p=>p.id===target)?target:''};
}
