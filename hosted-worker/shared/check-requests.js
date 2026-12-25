// A directed, one-use roll request is distinct from free dice. The DM
// controls mode and optional DC; only the assigned adventurer can accept.
import {checkInfo,characterCheck} from './rules.js';
export const CHECK_REQUEST_TTL=120000;
export function createCheckRequest(target,data,uuid,now=Date.now()){
 const kind=data?.kind||'ability',mode=data?.mode||'normal',dc=data?.dc??null;
 if(!['ability','save','skill'].includes(kind)||!['normal','advantage','disadvantage'].includes(mode)||dc!==null&&(!Number.isInteger(dc)||dc<1||dc>40)||data?.showDC!==undefined&&typeof data.showDC!=='boolean')return {error:'Choose a valid check, roll mode and optional DC from 1 to 40.'};
 const info=checkInfo(target,data);if(!info)return {error:'Choose a valid ability or skill.'};
 return {request:{id:uuid(),targetId:target.id,label:info.label,kind,mode,...(kind==='skill'?{skill:data.skill}:{ability:data.ability}),dc,showDC:dc!==null&&data.showDC===true,createdAt:now,expiresAt:now+CHECK_REQUEST_TTL}}
}
export function visibleCheckRequest(request,now=Date.now()){if(!request||request.expiresAt<=now)return null;const {id,label,kind,mode,expiresAt,showDC,dc}=request;return {id,label,kind,mode,expiresAt,...(showDC?{dc}:{})}}
export function resolveCheckRequest(request,target,id,random,now=Date.now(),roller=characterCheck){
 if(!request||request.targetId!==target?.id||request.id!==id||request.expiresAt<=now)return {error:'That check request expired or is no longer available.'};
 const roll=roller(target,request,random);if(!roll)return {error:'The requested check is invalid.'};const passed=roll.automatic?false:request.dc===null?null:roll.total>=request.dc;
 return {roll,publicContext:request.showDC?{dc:request.dc,passed}:{},dmOutcome:{targetName:target.name,label:request.label,total:roll.total,dc:request.dc,passed,...(roll.automatic?{automatic:true,conditionNote:roll.conditionNote}:{})}}
}

// The host needs the full request, including unrevealed DC; never include
// this projection in the non-host board or another player's pending state.
export function hostCheckRequest(request,now=Date.now()){
 const visible=visibleCheckRequest(request,now);
 return visible?{...visible,dc:request.dc,showDC:request.showDC}:null;
}
