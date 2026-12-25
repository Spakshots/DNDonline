import assert from 'node:assert/strict';import {setupObjectiveHud} from '../client/src/objective-hud.js';
const handlers={},pending=[],socket={on(k,f){handlers[k]=f},timeout(){return this},emit(k,d,cb){assert.equal(k,'quest-journal');pending.push(cb)}};
let visible=false,opened=0;const hud={classList:{toggle(k,v){assert.equal(k,'objective-visible');visible=v}}},button={hidden:true,setAttribute(k,v){this[k]=v}},title={},progress={};
const h=setupObjectiveHud(socket,{hud,button,title,progress,openJournal:()=>opened++});
h.refresh();pending.shift()(null,{quests:[{title:'Private NPC quest',status:'accepted'}]});assert(button.hidden&&!visible);
handlers['campaign-objective-notice']();pending.shift()(null,{quests:[{objective:true,status:'accepted',title:'Reach Skywatch',progress:1,total:3,acceptedAt:3},{objective:true,status:'accepted',title:'Find the cave',progress:0,total:1,acceptedAt:1}]});assert(visible&&!button.hidden);assert.equal(title.textContent,'Reach Skywatch');assert.equal(progress.textContent,'1/3 · +1');button.onclick();assert.equal(opened,1);
h.refresh();h.refresh();pending.shift()(null,{quests:[{objective:true,status:'accepted',title:'Stale',progress:0,total:1}]});assert.equal(title.textContent,'Reach Skywatch');pending.shift()(null,{quests:[{objective:true,status:'complete',title:'Finished'}]});assert(button.hidden&&!visible);handlers.disconnect();assert(button.hidden);
console.log('PASS: assigned active objective shown above vitals; most recent, progress, stale result handling, journal click, finished/other quests hidden.');
