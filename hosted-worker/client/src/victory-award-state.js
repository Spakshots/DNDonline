// Keep award submission state independent of report renders and polls.
// Only an authoritative claimed report confirms actual rewards to players.
export function createVictoryAwardState(){
 let id=null,claimed=false,request=null,error='';
 return {
  receive(report){
   if(id!==report?.id){id=report?.id??null;request=null;error=''}
   claimed=report?.claimed===true;
   if(claimed){request=null;error=''}
  },
  begin(){
   if(!id||claimed||request)return null;
   error='';request={id,acknowledged:false};return request
  },
  complete(ticket,message){
   if(ticket!==request)return;
   if(message){request=null;error=message}
   else request.acknowledged=true
  },
  view(){
   return {busy:!!request,error,status:request?(request.acknowledged?'Rewards accepted. Updating party totals…':'Distributing rewards…'):''}
  }
 }
}
