import assert from 'node:assert/strict';
import {freshRealm,realmEvent,snapshot} from '../worker/realm.js';
import {battlePresentationScope,battleEventInScope} from '../shared/dice-presentation.js';
const s=freshRealm(),session={client_id:'host',dm:true,host_id:'host',campaign_id:'scope-test'},live=new Set(['host']);
const roll=()=>realmEvent(s,session,'board-roll',{sides:20,count:1,modifier:0},null,live,Date.now());
assert(roll().changed);assert.equal(s.events.at(-1).data.encounterId,null);
s.board.encounter={phase:'active',id:'A',name:'A',difficulty:1,tokenIds:[],members:[],enemies:[]};
assert(roll().changed);assert.equal(s.events.at(-1).data.encounterId,'A');
const old=s.events.at(-1).data;s.board.encounter={...s.board.encounter,id:'B',name:'B'};
assert(roll().changed);assert.equal(s.events.at(-1).data.encounterId,'B');assert(!battleEventInScope(old,battlePresentationScope(s.board)));
assert(battleEventInScope(s.events.at(-1).data,battlePresentationScope(s.board)));
assert(battleEventInScope({total:3},'B')); // old pre-upgrade records remain readable
assert(!battleEventInScope({encounterId:null},'B'));
console.log('PASS worker stamps table rolls with authoritative encounter ID/null and stale presentation guards match exact scope.');
