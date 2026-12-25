// A late response belongs to the inspection that started it, not whichever
// character happens to be on screen when the server responds.
export function createInspectionGuard(){
 let generation=0;
 return {start:target=>Object.freeze({target,generation:++generation}),cancel:()=>++generation,current:(ticket,target,visible=true)=>!!ticket&&visible&&ticket.target===target&&ticket.generation===generation,epoch:()=>generation};
}
