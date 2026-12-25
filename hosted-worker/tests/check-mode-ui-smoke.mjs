import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
registerHooks({resolve(s,c,next){return next(s.startsWith('/shared/')?pathToFileURL(process.cwd()+s).href:s,c)}});
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.hidden=false;this.disabled=false;this.value='20';this.textContent='';this.dataset={};this.attrs={};this.className='';this.classList={add:(...a)=>this.className+=' '+a.join(' '),remove:(...a)=>this.className=this.className.split(' ').filter(v=>!a.includes(v)).join(' ')}}
 append(...els){for(const e of els)e.parent=this;this.children.push(...els)}replaceChildren(...els){this.children=[];this.append(...els)}prepend(...els){for(const e of els)e.parent=this;this.children.unshift(...els)}setAttribute(k,v){this.attrs[k]=v}removeAttribute(k){delete this.attrs[k]}get lastChild(){return this.children.at(-1)}remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this)}insertBefore(e,ref){e.remove();e.parent=this;const i=ref?this.children.indexOf(ref):-1;if(i<0)this.children.push(e);else this.children.splice(i,0,e)}querySelectorAll(tag){return this.children.flatMap(e=>[...(e.tag===tag?[e]:[]),...(e.querySelectorAll?.(tag)||[])])}
}
const ids=Object.fromEntries(['world-dice-menu','world-dice-toggle','world-dice-sides','world-dice-roll','world-dice-toasts','world-check-options','world-check-toggle','world-dice-error','world-dice-private','world-dice-visibility','world-dice-form','world-dice-private-label','world-dice-mode-slot','dm-roll-ruling-list','board-roll-ruling-list','preview-roll-rulings','preview-roll-ruling-summary','preview-roll-ruling-list'].map(k=>[k,new Element()]));
ids['world-dice-menu'].hidden=true;ids['world-check-options'].hidden=true;
const body=new Element('body');globalThis.document={body,getElementById:id=>ids[id],createElement:t=>new Element(t),addEventListener(){}};
let selfDiceLock=false,selfCheckLock=false;globalThis.window={realmDiceLocked:()=>selfDiceLock,realmChecksLocked:()=>selfCheckLock};globalThis.localStorage={getItem:()=> 'off'};globalThis.matchMedia=()=>({matches:true});
const {setupWorldDice}=await import('../client/src/world-dice.js');
let submitted,events={},log=[],logKeys=[],holdRuling=false,rulingAck=null,rulingCalls=0;const socket={timeout(){return this},emit(event,data,cb){submitted={event,data};if(event==='dm-roll-ruling'){rulingCalls++;if(holdRuling){rulingAck=cb;return}}cb(null,{ok:true,outcome:data.outcome})},on(e,cb){events[e]=cb}};
const nativeTimeout=setTimeout;let scheduledTimers=0;globalThis.setTimeout=()=>++scheduledTimers;
try{
 const ui=setupWorldDice(socket,()=>({id:'fixture'}),(s,system,key)=>{log.push(s);logKeys.push(key)});
 ids['world-dice-sides'].value='20';selfCheckLock=true;ui.refreshLocks();
 assert.equal(ids['world-check-toggle'].disabled,true);assert.equal(ids['world-dice-roll'].disabled,false);assert.match(ids['world-dice-error'].textContent,/character checks/);
 selfDiceLock=true;ui.refreshLocks();assert.equal(ids['world-dice-roll'].disabled,true);assert.match(ids['world-dice-error'].textContent,/free rolls/);
 selfCheckLock=false;selfDiceLock=false;ui.refreshLocks();assert.equal(ids['world-check-toggle'].disabled,false);assert.equal(ids['world-dice-roll'].disabled,false);

 ids['world-dice-toggle'].onclick();ids['world-check-toggle'].onclick();
 const modes=ids['world-check-options'].children[0];modes.children[1].onclick();ids['world-check-options'].children[1].onclick();assert.equal(submitted.data.mode,'advantage');assert.equal(modes.children[0].attrs['aria-pressed'],'true');
 events['check-result']({name:'Aster',label:'STR check',mode:'advantage',rolls:[3,16],face:16,modifier:3,total:19});const card=ids['world-dice-toasts'].children[0];assert(card.className.includes('check-revealed'));assert(card.className.includes('pair-picked'));assert.equal(card.children[1].children[0].children[0].textContent,16);assert.equal(card.children[1].children[1].children[0].textContent,3);assert.equal(card.children[1].children[2].textContent,'+ 3 = 19');assert(log.at(-1).includes('Advantage'));
 events['check-result']({name:'Aster',label:'DEX check',mode:'normal',rolls:[8],face:8,modifier:2,total:10});const ordinary=ids['world-dice-toasts'].children[0];assert(!ordinary.className.includes('pair-roll'));assert.equal(ordinary.children[1].children[1].textContent,'+ 2 = 10');
 const free=ids['world-dice-mode-slot'].children[0];free.children[2].onclick();ids['world-dice-sides'].value='100';ids['world-dice-form'].onsubmit({preventDefault(){}});assert.equal(submitted.event,'world-dice');assert.equal(submitted.data.mode,'disadvantage');assert.equal(submitted.data.sides,100);assert.equal(free.children[0].attrs['aria-pressed'],'true');
 events['world-dice-result']({name:'Aster',mode:'disadvantage',rolls:[32,94],result:32,sides:100});const general=ids['world-dice-toasts'].children[0];assert(general.className.includes('pair-picked'));assert.equal(general.children[1].children[0].children[0].textContent,32);assert.equal(general.children[1].children[1].children[0].textContent,94);assert.match(general.children[2].textContent,/Disadvantage · 32 \/ 94 · Kept 32/);
 events['board-state']({dm:true,campaign:{role:'host'},rollRulings:[{rollId:100,name:'Aster',label:'d20',total:11,outcome:null}]});
 events['world-dice-result']({name:'Aster',result:11,sides:20,rollId:100});const rc=ids['world-dice-toasts'].children[0];const action=rc.children.at(-1);assert.equal(action.children[0].textContent,'Success');action.children[0].onclick();assert.equal(submitted.event,'dm-roll-ruling');assert.equal(submitted.data.rollId,100);
 events['roll-ruling-result']({rollId:100,name:'Aster',label:'d20',total:11,outcome:'success'});assert.equal(rc.children.at(-2).textContent,'DM ruling: Success');assert(log.at(-1).includes('DM ruling: Success'));assert.equal(logKeys.at(-1),'ruling:100');events['roll-ruling-result']({rollId:100,name:'Aster',label:'d20',total:11,outcome:'failure'});assert.equal(logKeys.at(-1),'ruling:100');
 // The top dice toast and both DM lists represent one roll. A second roll
 // refreshing the lists must not make an in-flight ruling appear available.
 holdRuling=true;
 const newRoll={rollId:102,name:'Aster',label:'STR check',total:17,outcome:null};
 events['board-state']({dm:true,campaign:{role:'host'},rollRulings:[newRoll]});
 events['world-dice-result']({name:'Aster',result:17,sides:20,rollId:102});
 const newToast=ids['world-dice-toasts'].children[0].children.at(-1);
 const menuRow=()=>ids['dm-roll-ruling-list'].children[0].children[2];
 const battleRow=()=>ids['board-roll-ruling-list'].children[0].children[2];
 const previewRow=()=>ids['preview-roll-ruling-list'].children[0].children[2];
 assert(!ids['preview-roll-rulings'].hidden);
 assert.equal(ids['preview-roll-ruling-summary'].textContent,'DM only · 1 pending roll');
 const beforeRulings=rulingCalls;previewRow().children[1].onclick();
 assert(newToast.children.every(b=>b.disabled));
 assert(menuRow().children.every(b=>b.disabled),'shared DM list remains disabled during toast request');
 assert(battleRow().children.every(b=>b.disabled),'combat list remains disabled during preview request');assert(previewRow().children.every(b=>b.disabled));
 const originalMenuCard=ids['dm-roll-ruling-list'].children[0];
 events['board-state']({dm:true,campaign:{role:'host'},rollRulings:[newRoll,{rollId:103,name:'Bela',label:'d20',total:4,outcome:null},{rollId:104,name:'Private DM',label:'Secret',total:20,private:true,outcome:null}]});
 assert.equal(ids['preview-roll-ruling-list'].children.length,2);assert.equal(ids['preview-roll-ruling-summary'].textContent,'DM only · 2 pending rolls');
 assert.equal(ids['dm-roll-ruling-list'].children[0],originalMenuCard,'live updates preserve DOM card identity');
 assert(menuRow().children.every(b=>b.disabled),'rebuilt list preserves pending state');
 battleRow().children[0].onclick();assert.equal(rulingCalls,beforeRulings+1);
 rulingAck(null,{ok:true,outcome:'failure'});
 assert.equal(ids['preview-roll-ruling-list'].children.length,1);assert.equal(ids['preview-roll-ruling-list'].children[0].dataset.rollHistoryId,'103');
 events['roll-ruling-result']({...newRoll,outcome:'failure'});
 for(const row of [newToast,menuRow(),battleRow()]){assert.equal(row.children[1].attrs['aria-pressed'],'true');assert(row.children[1].disabled);assert(!row.children[0].disabled);assert.equal(row.children[0].attrs['aria-pressed'],'false')}
 menuRow().children[0].onclick();assert.equal(rulingCalls,beforeRulings+2);assert(battleRow().children.every(b=>b.disabled));
 rulingAck(null,{error:'Stale request'});
 for(const row of [newToast,menuRow(),battleRow()]){assert(!row.children[0].disabled);assert(row.children[1].disabled)}
 holdRuling=false;
 events['board-state']({dm:true,campaign:{role:'host'},rollRulings:[{...newRoll,outcome:'failure'},{rollId:103,name:'Bela',label:'d20',total:4,outcome:null}]});
 assert.equal(ids['dm-roll-ruling-list'].children[0].dataset.rollHistoryId,'103','unanswered decisions appear above completed history');assert.equal(ids['dm-roll-ruling-list'].children[1],originalMenuCard);
  events['board-state']({dm:false,campaign:{role:'player'}});assert(ids['preview-roll-rulings'].hidden);assert.equal(ids['preview-roll-ruling-list'].children.length,0);events['world-dice-result']({name:'Aster',result:10,sides:20,rollId:101});assert(!ids['world-dice-toasts'].children[0].children.some(x=>x.className==='roll-ruling-actions'));
 const beforePoll=scheduledTimers;for(let i=0;i<4;i++)events['board-state']({dm:false,campaign:{role:'player'}});assert.equal(scheduledTimers,beforePoll,'player poll should not extend dice notification duration');
 events['roll-ruling-result']({rollId:101,name:'Aster',label:'d20',total:10,outcome:'failure'});assert.equal(ids['world-dice-toasts'].children[0].children.at(-1).textContent,'DM ruling: Failure');
 const prompt=body.children[0];const serverTime=Date.now()-480000;socket.serverNow=()=>serverTime;events['check-request-state']({id:'fixture-request',label:'Perception',mode:'disadvantage',expiresAt:serverTime+30000});assert(!prompt.hidden);assert(prompt.children[1].textContent.includes('Disadvantage'));prompt.children[2].children[0].onclick();assert.equal(submitted.event,'accept-check-request');assert.equal(submitted.data.id,'fixture-request');assert(prompt.hidden);events['check-request-state']({id:'expired',label:'Dexterity',mode:'normal',expiresAt:serverTime-1});assert(prompt.hidden);
 console.log('PASS: quick selector sends correct mode, resets, two dice show selected face and equation; normal toast unchanged.');
}finally{globalThis.setTimeout=nativeTimeout}
