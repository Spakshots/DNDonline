// A projected settlement displays slower vertical travel (0.54× the ground
// distance), so network-clock refinements and raw, near-zero steps are much
// more visible at pixels than in the normal overhead towns. Use a monotonic
// render clock, bounded clock correction, and hysteresis only in these towns.
// The shared patrol, collision and server interaction target stay unchanged.
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
export function projectedPatrolFrame(previous,serverNow,elapsed){
 const dt=clamp(Number.isFinite(elapsed)?elapsed:16,1,50);
 if(!Number.isFinite(previous)||Math.abs(serverNow-previous)>1500)return {now:serverNow,dt};
 const predicted=previous+dt,error=serverNow-predicted;
 return {now:predicted+clamp(error,-dt*.18,dt*.18),dt};
}
export function projectedNpcPose(state,projection,dx,dy,dt,facing='down'){
 const sx=dx*projection.alongScale+dy*projection.crossX,sy=dy*projection.crossY,velocity=state.screenVelocity??={x:0,y:0};
 const blend=1-Math.exp(-dt/75);velocity.x+=(sx/dt-velocity.x)*blend;velocity.y+=(sy/dt-velocity.y)*blend;
 let pose=state.heading;if(!pose){pose=state.heading={dir:['left','right'].includes(facing)?'side':facing,flip:facing==='left'};}
 const horizontal=Math.abs(velocity.x),vertical=Math.abs(velocity.y),speed=Math.hypot(horizontal,vertical);
 if(speed>.009){
  const next=horizontal>vertical*1.2?{dir:'side',flip:velocity.x<0}:vertical>horizontal*1.2?{dir:velocity.y<0?'up':'down',flip:false}:null;
  if(next&&(next.dir!==pose.dir||next.flip!==pose.flip)){
   const key=next.dir+next.flip;if(state.headingCandidate?.key!==key)state.headingCandidate={key,ms:0};
   state.headingCandidate.ms+=dt;if(state.headingCandidate.ms>=55){Object.assign(pose,next);state.headingCandidate=null}
  }else state.headingCandidate=null;
 }else state.headingCandidate=null;
 // A brief collision-yield doesn't restart the walking cycle or choose a
 // wildly different frame from the idle strip. Distance is still tracked
 // by the unchanged collision-checked logical position.
 const raw=Math.hypot(sx,sy)/dt;
 state.pauseMs=raw>.006?0:(state.pauseMs??0)+dt;
 const moving=speed>.0075||raw>.008||!!state.wasWalking&&state.pauseMs<85;
 state.wasWalking=moving;
 return {...pose,moving};
}
