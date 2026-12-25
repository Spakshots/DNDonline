/* Socket.IO-compatible client facade for the hosted Worker HTTP transport.
 * Native game code uses on()/emit()/timeout()/connected. Commands are ordered;
 * movement is coalesced, writes have stable IDs, all auth is HttpOnly cookie-based.
 */
(function(){
 'use strict';
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const movement=e=>['move','board-walk','custom-world-walk'].includes(e);
 function mergeMovement(older,newer){if(!['move','custom-world-walk'].includes(newer.event)||!older||older.event!==newer.event||older.data?.zone!==newer.data?.zone||older.data?.travelRevision!==newer.data?.travelRevision||older.data?.revision!==newer.data?.revision||older.data?.teleportId!==newer.data?.teleportId||(older.data?.room||null)!==(newer.data?.room||null))return newer;const a=older.data?.path||[[older.data.x,older.data.y]],b=newer.data?.path||[[newer.data.x,newer.data.y]],path=[];for(const q of [...a,...b]){const last=path.at(-1);if(!last||last[0]!==q[0]||last[1]!==q[1])path.push(q)}return {...newer,data:{...newer.data,path:path.slice(-48)}}}
 const uuid=()=>crypto.randomUUID().replaceAll('-','');
 async function fetchJSON(path,options={},ms=5000){
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),ms);
  try{const r=await fetch(path,{...options,signal:ac.signal,credentials:'same-origin',cache:'no-store'});
   const body=await r.json().catch(()=>({error:'Invalid response'}));
   if(!r.ok){const e=Error(body.error||'Connection error');e.status=r.status;e.retryable=body.retryable===true||r.status>=500;e.realmChanged=body.realmChanged===true;throw e}
   return body
  }finally{clearTimeout(timer)}
 }
 class RealmConnection{
  constructor(){
   this.connected=false;this.id=null;this.realm=document.querySelector?.('meta[name="dnd-realm"]')?.content||null;this.listeners=new Map();this.queue=[];this.pending=new Map();this.running=false;this.seq=0;this.version=-1;this.peers=new Map();this.profileKey='';this.boardKey='';this.locationKey='';this.mapKey=undefined;this.explorerKey='';this.failures=0;this.stopped=false;this.clockOffset=null;this.clockSample=0;this.clockLast=0;
   this.flushTimer=setInterval(()=>this.flush(),180);
   setTimeout(()=>this.poll(),0);
  }
  // Gameplay timestamps originate on the realm server, not a player's wall clock.
  // Anchor them to monotonic browser time and gently refine low-latency samples.
  sampleClock(serverTime,sentAt,receivedAt=performance.now()){
   if(!Number.isFinite(serverTime)||serverTime<1||serverTime<this.clockSample||!Number.isFinite(sentAt)||!Number.isFinite(receivedAt)||receivedAt<sentAt)return;
   const rtt=receivedAt-sentAt;if(this.clockOffset!==null&&rtt>1500)return;
   const next=serverTime+Math.min(200,rtt/2)-receivedAt;
   if(this.clockOffset===null)this.clockOffset=next;
   else this.clockOffset+=Math.max(-20,Math.min(20,(next-this.clockOffset)*.1));
   this.clockSample=serverTime;
  }
  serverNow(){
   if(this.clockOffset===null)return Date.now();
   const next=this.clockOffset+performance.now();this.clockLast=Math.max(this.clockLast,next);return this.clockLast;
  }
  on(e,fn){if(typeof fn!=='function')return this;let set=this.listeners.get(e);if(!set)this.listeners.set(e,set=new Set());set.add(fn);return this}
  off(e,fn){if(fn)this.listeners.get(e)?.delete(fn);else this.listeners.delete(e);return this}
  once(e,fn){const wrap=(...a)=>{this.off(e,wrap);fn(...a)};return this.on(e,wrap)}
  fire(e,...a){for(const fn of this.listeners.get(e)||[]){try{fn(...a)}catch(err){console.error('Realm listener',e,err)}}}
  timeout(ms){return {emit:(e,d,fn)=>{if(typeof d==='function'){fn=d;d=undefined}return this.send(e,d,fn,Math.max(500,Number(ms)||5000),true)}}}
  emit(e,d,fn){if(typeof d==='function'){fn=d;d=undefined}return this.send(e,d,fn,6500,false)}
  send(event,data,fn,ms,timed){
   if(movement(event)&&!this.connected)return this;
   if(event==='move'||event==='interact')data={...data,travelRevision:this.resumeProfile?.travelRevision||0};
   const cmd={event,data,rid:uuid(),fn,deadline:performance.now()+ms,timed,attempts:0};
   if(movement(event)){this.pending.set(event,mergeMovement(this.pending.get(event),cmd));return this}
   this.flush(false);this.queue.push(cmd);this.pump();return this
  }
  flush(run=true){
   for(const cmd of this.pending.values()){
    // Replace only a trailing unsent movement of the same type; never leapfrog a door or action.
    const tail=this.queue.at(-1);if(tail?.event===cmd.event)this.queue[this.queue.length-1]=mergeMovement(tail,cmd);else this.queue.push(cmd)
   }
   this.pending.clear();if(run)this.pump()
  }
  callback(cmd,error,ack){if(typeof cmd.fn!=='function')return;if(cmd.timed)cmd.fn(error,ack);else if(!error)cmd.fn(ack)}
  movementPending(event){return this.inFlight?.event===event||this.pending.has(event)||this.queue.some(q=>q.event===event)}
  discardPrediction(cmd,correction){const e=cmd.event,zone=cmd.data?.zone,room=cmd.data?.room||null;const affected=q=>q.event===e&&q.data?.zone===zone&&q.data?.travelRevision===cmd.data?.travelRevision&&q.data?.teleportId===cmd.data?.teleportId&&(q.data?.room||null)===room;
   if(affected(this.pending.get(e)||{}))this.pending.delete(e);this.queue=this.queue.filter(q=>!affected(q));
  }
  pruneTravelCommands(revision){
   const stale=q=>['move','interact'].includes(q.event)&&(q.data?.travelRevision||0)!==revision;
   const pending=this.pending.get('move');if(pending&&stale(pending))this.pending.delete('move');
   const old=this.queue.filter(stale);this.queue=this.queue.filter(q=>!stale(q));
   for(const q of old)this.callback(q,Error('Location changed; try again.'));
  }
  correction(p){
   // Server-authoritative position correction on an invalid coalesced movement.
   try{const w=window.game?.scene?.getScene('world');if(w?.me?.id!==p.id||w.me.zone!==p.zone)return;
    Object.assign(w.me,{x:p.x,y:p.y,moving:false});w.avatar(w.me)?.box?.setPosition(p.x,p.y);w.lastSent=''
   }catch{}
  }
  async pump(){
   if(this.running||!this.connected||this.stopped)return;this.running=true;
   try{while(this.queue.length&&this.connected&&!this.stopped){
    const cmd=this.queue.shift(),left=cmd.deadline-performance.now();this.inFlight=cmd;
    if(left<80){this.callback(cmd,Error('Action timed out'));continue}
    try{
     const sentAt=performance.now();const r=await fetchJSON('/api/event',{method:'POST',headers:{'content-type':'application/json',...(this.realm?{'X-DND-Realm':this.realm}:{})},body:JSON.stringify({event:cmd.event,data:cmd.data,rid:cmd.rid,since:this.seq})},Math.min(left,5500));
     const authoritative=!r.snapshot||Number(r.snapshot.version)>=this.version;if(r.snapshot)this.apply(r.snapshot,false,sentAt);if(r.ack?.correction){this.discardPrediction(cmd,r.ack.correction);const position=authoritative?r.ack.correction:this.resumeProfile;if(position&&position.zone===r.ack.correction.zone&&(cmd.data?.travelRevision||0)===(position.travelRevision||0))this.correction(position)}if(r.ack?.customCorrection){this.discardPrediction(cmd,r.ack.customCorrection);const position=authoritative?r.ack.customCorrection:this.resumeCustom?.me;if(position&&position.zone===r.ack.customCorrection.zone&&position.room===r.ack.customCorrection.room)this.fire('custom-world-correction',position)}
     this.callback(cmd,null,r.ack||{error:'No acknowledgement'})
    }catch(e){
     if(e.realmChanged){this.callback(cmd,e);this.disconnect();window.location?.assign('/campaign');break}if(e.status===401){this.lost();this.callback(cmd,e);break}
     const remaining=cmd.deadline-performance.now();
     if(remaining>350&&cmd.attempts++<2&&cmd.event!=='move'&&cmd.event!=='board-walk'&&cmd.event!=='custom-world-walk'&&(e.retryable||!e.status)){await wait(70+cmd.attempts*90);this.queue.unshift(cmd);continue}
     this.callback(cmd,e);
    }
   }}finally{this.inFlight=null;this.running=false;if(this.queue.length&&this.connected&&!this.stopped)setTimeout(()=>this.pump(),0)}
  }
  lost(){if(this.connected){this.pendingCheckKey=null;this.pending.clear();this.queue=this.queue.filter(q=>!movement(q.event));this.connected=false;this.fire('disconnect','transport close')}else this.fire('connect_error',Error('Unable to connect'))}
  apply(s,initial=false,sentAt=performance.now(),rehydrate=false){
   if(!s||typeof s.id!=='string')return;if(s.realmId&&this.realm&&s.realmId!==this.realm){this.disconnect();window.location?.assign('/campaign');return}if(s.realmId)this.realm=s.realmId;this.id=s.id;this.sampleClock(s.serverTime,sentAt);
   // An interrupted session may have hidden role controls, injury prompts,
   // or live panels even when the server's next state is identical. Replay
   // the authoritative projections once after reconnect, never old events.
   const incoming=s;
   if(rehydrate&&Number(s.version)<this.version&&this.latestSnapshot)s=this.latestSnapshot;
   // Older concurrent poll responses may contain useful unseen events, but must not roll state back.
   // Capture unseen, already audience-filtered roll events before the HP snapshot.
   if(!initial&&!rehydrate){const combat=(incoming.events||[]).filter(e=>e.seq>this.seq&&['board-attack-result','board-damage-result'].includes(e.event));if(combat.length)this.fire('combat-presentation-pending',combat)}
   if(Number(s.version)>=this.version){
    this.latestSnapshot=s;
    const before=this.resumeProfile?.travelRevision||0,arrival=s.profile?.travelRevision||0;
    this.version=Number(s.version);this.resumeProfile=s.profile||null;if(before!==arrival)this.pruneTravelCommands(arrival);this.resumePeers=s.players||[];this.resumeCustom=s.customWorld||null;
    const next=new Map();
    for(const p of s.players||[]){const k=JSON.stringify(p);next.set(p.id,k);if(this.peers.get(p.id)!==k)this.fire('player',p)}
    for(const id of this.peers.keys())if(!next.has(id))this.fire('left',id);this.peers=next;
    if(s.profile){const {x,y,zone,facing,moving,...rest}=s.profile,k=JSON.stringify(rest);
     if(rehydrate||k!==this.profileKey){this.profileKey=k;this.fire('profile',s.profile)}
    }
    const boardState={...(s.board||{}),dm:!!s.dm,...(s.campaign?{campaign:s.campaign}:{})};const board=JSON.stringify(boardState);if(rehydrate||board!==this.boardKey){this.boardKey=board;this.fire('board-state',boardState)}
    const pending=s.pendingCheck||null,pendingKey=JSON.stringify(pending);if(rehydrate||pendingKey!==this.pendingCheckKey){this.pendingCheckKey=pendingKey;this.fire('check-request-state',pending)}
    const recipients=Array.isArray(s.giftRecipients)?s.giftRecipients:null,giftKey=JSON.stringify(recipients);if(rehydrate||giftKey!==this.giftKey){this.giftKey=giftKey;this.fire('gift-recipients',recipients)}
    const custom=s.customWorld||null,customKey=JSON.stringify(custom);if(rehydrate||customKey!==this.customKey){this.customKey=customKey;this.fire('custom-world-state',custom)}
    const locations=s.locations||{},locationKey=JSON.stringify(locations);if(locationKey!==this.locationKey){this.locationKey=locationKey;this.fire('world-locations',locations)}
    const map=s.map||null;if(map!==this.mapKey){this.mapKey=map;this.fire('board-map',map)}
    const people=JSON.stringify(s.explorers||[]);if(people!==this.explorerKey){this.explorerKey=people;this.fire('board-explorers',s.explorers||[])}
   }
   if(!initial){for(const e of (incoming.events||[]).slice().sort((a,b)=>a.seq-b.seq)){if(e.seq>this.seq){this.fire(e.event,e.data);this.seq=e.seq}}}
   this.seq=Math.max(this.seq,Number(incoming.seq)||0);
  }
  async poll(){
   if(this.stopped)return;
   try{
    const sentAt=performance.now();const s=await fetchJSON('/api/poll?since='+this.seq,{headers:this.realm?{'X-DND-Realm':this.realm}:{}});
    this.failures=0;const initial=!this.connected,first=this.version<0;this.connected=true;this.apply(s,first,sentAt,initial&&!first);
    if(initial){this.fire('connect');if(this.resumeProfile)this.fire('realm-resume',{id:this.resumeProfile.id,players:[this.resumeProfile,...this.resumePeers]});this.pump()}
   }catch(e){if(e.realmChanged){this.disconnect();window.location?.assign('/campaign');return}if(e.status===401||++this.failures>=3){this.lost();if(e.status===401){this.stopped=true;clearInterval(this.flushTimer);return}}}
   if(!this.stopped)setTimeout(()=>this.poll(),this.connected?(document.hidden?1800:280):1300)
  }
  disconnect(){this.stopped=true;clearInterval(this.flushTimer);this.connected=false;this.fire('disconnect','client disconnect');return this}
 }
 window.io=function(){return new RealmConnection()}
})();
