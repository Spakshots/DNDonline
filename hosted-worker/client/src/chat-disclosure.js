// Presentation state only. A collapsed chat still retains all messages in
// the existing town log. Dice/system events never increment the unread badge.
export function createChatDisclosure({body,button,log,badge,initialOpen=true}){
 let unread=0;
 function renderUnread(){
  badge.hidden=unread===0;
  badge.textContent=unread>99?'99+':String(unread);
 }
 function setOpen(open){
  body.hidden=!open;
  button.setAttribute('aria-expanded',String(!!open));
  if(open){unread=0;renderUnread();log.scrollTop=log.scrollHeight}
 }
 function receive({self=false,system=false}={}){
  if(body.hidden&&!self&&!system){unread=Math.min(100,unread+1);renderUnread()}
  return unread;
 }
 setOpen(initialOpen);renderUnread();
 return {setOpen,toggle(){setOpen(body.hidden)},receive,get unread(){return unread},get open(){return !body.hidden}};
}
