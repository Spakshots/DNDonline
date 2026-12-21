/* Socket.IO-compatible client facade for the hosted Worker HTTP transport.
 * Native game code uses on()/emit()/timeout()/connected. Commands are ordered;
 * movement is coalesced, writes have stable IDs, all auth is HttpOnly cookie-based.
 */
(function(){
 'use strict';
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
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
   this.connected=false;this.id=null;this.realm=document.querySelector?.('meta[name="dnd-realm"]')?.content||null;this.listeners=new Map();this.queue=[];this.pending=new Map();this.running=false;this.seq=0;this.version=-1;this.peers=new Map();this.profileKey='';this.boardKey='';this.locationKey='';this.mapKey=undefined;this.explorerKey='';this.failures=0;this.stopped=false;
   this.flushTimer=setInterval(()=>this.flush(),180);
   setTimeout(()=>this.poll(),0);
  }
  on(e,fn){if(typeof fn!=='function')return this;let set=this.listeners.get(e);if(!set)this.listeners.set(e,set=new Set());set.add(fn);return this}
  off(e,fn){if(fn)this.listeners.get(e)?.delete(fn);else this.listeners.delete(e);return this}
  once(e,fn){const wrap=(...a)=>{this.off(e,wrap);fn(...a)};return this.on(e,wrap)}
  fire(e,...a){for(const fn of this.listeners.get(e)||[]){try{fn(...a)}catch(err){console.error('Realm listener',e,err)}}}
  timeout(ms){return {emit:(e,d,fn)=>{if(typeof d==='function'){fn=d;d=undefined}return this.send(e,d,fn,Math.max(500,Number(ms)||5000),true)}}}
  emit(e,d,fn){if(typeof d==='function'){fn=d;d=undefined}return this.send(e,d,fn,6500,false)}
  send(event,data,fn,ms,timed){
   const cmd={event,data,rid:uuid(),fn,deadline:performance.now()+ms,timed,attempts:0};
   if(event==='move'||event==='board-walk'||event==='custom-world-walk'){this.pending.set(event,cmd);return this}
   this.flush(false);this.queue.push(cmd);this.pump();return this
  }
  flush(run=true){
   for(const cmd of this.pending.values()){
    // Replace only a trailing unsent movement of the same type; never leapfrog a door or action.
    const tail=this.queue.at(-1);if(tail?.event===cmd.event)this.queue[this.queue.length-1]=cmd;else this.queue.push(cmd)
   }
   this.pending.clear();if(run)this.pump()
  }
  callback(cmd,error,ack){if(typeof cmd.fn!=='function')return;if(cmd.timed)cmd.fn(error,ack);else if(!error)cmd.fn(ack)}
  correction(p){
   // Server-authoritative position correction on an invalid coalesced movement.
   try{const w=window.game?.scene?.getScene('world');if(w?.me?.id!==p.id||w.me.zone!==p.zone)return;
    Object.assign(w.me,{x:p.x,y:p.y,moving:false});w.avatar(w.me)?.box?.setPosition(p.x,p.y);w.lastSent=''
   }catch{}
  }
  async pump(){
   if(this.running||!this.connected||this.stopped)return;this.running=true;
   try{while(this.queue.length&&this.connected&&!this.stopped){
    const cmd=this.queue.shift(),left=cmd.deadline-performance.now();
    if(left<80){this.callback(cmd,Error('Action timed out'));continue}
    try{
     const r=await fetchJSON('/api/event',{method:'POST',headers:{'content-type':'application/json',...(this.realm?{'X-DND-Realm':this.realm}:{})},body:JSON.stringify({event:cmd.event,data:cmd.data,rid:cmd.rid,since:this.seq})},Math.min(left,5500));
     if(r.snapshot)this.apply(r.snapshot);if(r.ack?.correction)this.correction(r.ack.correction);if(r.ack?.customCorrection)this.fire('custom-world-correction',r.ack.customCorrection);
     this.callback(cmd,null,r.ack||{error:'No acknowledgement'})
    }catch(e){
     if(e.realmChanged){this.callback(cmd,e);this.disconnect();window.location?.assign('/campaign');break}if(e.status===401){this.lost();this.callback(cmd,e);break}
     const remaining=cmd.deadline-performance.now();
     if(remaining>350&&cmd.attempts++<2&&cmd.event!=='move'&&cmd.event!=='board-walk'&&cmd.event!=='custom-world-walk'&&(e.retryable||!e.status)){await wait(70+cmd.attempts*90);this.queue.unshift(cmd);continue}
     this.callback(cmd,e);
    }
   }}finally{this.running=false;if(this.queue.length&&this.connected&&!this.stopped)setTimeout(()=>this.pump(),0)}
  }
  lost(){if(this.connected){this.pendingCheckKey=null;this.connected=false;this.fire('disconnect','transport close')}else this.fire('connect_error',Error('Unable to connect'))}
  apply(s,initial=false){
   if(!s||typeof s.id!=='string')return;if(s.realmId&&this.realm&&s.realmId!==this.realm){this.disconnect();window.location?.assign('/campaign');return}if(s.realmId)this.realm=s.realmId;this.id=s.id;this.resumeProfile=s.profile||null;this.resumePeers=s.players||[];
   // Older concurrent poll responses may contain useful unseen events, but must not roll state back.
   if(Number(s.version)>=this.version){
    this.version=Number(s.version);
    const next=new Map();
    for(const p of s.players||[]){const k=JSON.stringify(p);next.set(p.id,k);if(this.peers.get(p.id)!==k)this.fire('player',p)}
    for(const id of this.peers.keys())if(!next.has(id))this.fire('left',id);this.peers=next;
    if(s.profile){const {x,y,zone,facing,moving,...rest}=s.profile,k=JSON.stringify(rest);
     if(k!==this.profileKey){this.profileKey=k;this.fire('profile',s.profile)}
    }
    const boardState={...(s.board||{}),dm:!!s.dm,...(s.campaign?{campaign:s.campaign}:{})};const board=JSON.stringify(boardState);if(board!==this.boardKey){this.boardKey=board;this.fire('board-state',boardState)}
    const pending=s.pendingCheck||null,pendingKey=JSON.stringify(pending);if(pendingKey!==this.pendingCheckKey){this.pendingCheckKey=pendingKey;this.fire('check-request-state',pending)}
    const custom=s.customWorld||null,customKey=JSON.stringify(custom);if(customKey!==this.customKey){this.customKey=customKey;this.fire('custom-world-state',custom)}
    const locations=s.locations||{},locationKey=JSON.stringify(locations);if(locationKey!==this.locationKey){this.locationKey=locationKey;this.fire('world-locations',locations)}
    const map=s.map||null;if(map!==this.mapKey){this.mapKey=map;this.fire('board-map',map)}
    const people=JSON.stringify(s.explorers||[]);if(people!==this.explorerKey){this.explorerKey=people;this.fire('board-explorers',s.explorers||[])}
   }
   if(!initial){for(const e of (s.events||[]).slice().sort((a,b)=>a.seq-b.seq)){if(e.seq>this.seq){this.fire(e.event,e.data);this.seq=e.seq}}}
   this.seq=Math.max(this.seq,Number(s.seq)||0);
  }
  async poll(){
   if(this.stopped)return;
   try{
    const s=await fetchJSON('/api/poll?since='+this.seq,{headers:this.realm?{'X-DND-Realm':this.realm}:{}});
    this.failures=0;const initial=!this.connected,first=this.version<0;this.connected=true;this.apply(s,first);
    if(initial){this.fire('connect');if(this.resumeProfile)this.fire('realm-resume',{id:this.resumeProfile.id,players:[this.resumeProfile,...this.resumePeers]});this.pump()}
   }catch(e){if(e.realmChanged){this.disconnect();window.location?.assign('/campaign');return}if(e.status===401||++this.failures>=3){this.lost();if(e.status===401){this.stopped=true;clearInterval(this.flushTimer);return}}}
   if(!this.stopped)setTimeout(()=>this.poll(),this.connected?(document.hidden?1800:280):1300)
  }
  disconnect(){this.stopped=true;clearInterval(this.flushTimer);this.connected=false;this.fire('disconnect','client disconnect');return this}
 }
 window.io=function(){return new RealmConnection()}
})();
