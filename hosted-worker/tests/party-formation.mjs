import assert from 'node:assert/strict';
import {partyFormation,enemyFormation,encounterTransition,encounterTemplate} from '../shared/encounter.js';
import {newCharacter} from '../shared/rules.js';
const near=(a,b)=>Math.abs(a-b)<1e-9,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const boss={x:.5,y:.4};
for(let count=1;count<=18;count++){
 const points=partyFormation(count,[],boss);assert.equal(points.length,count);
 for(const p of points){assert(p.x>=.08&&p.x<=.92&&p.y>=.08&&p.y<=.92);assert(dist(p,boss)>=.26);assert(points.filter(q=>q!==p).every(q=>dist(p,q)>=.068-1e-9))}
 const rows=Object.groupBy(points,p=>p.y);
 for(const r of Object.values(rows)){const xs=r.map(p=>p.x).sort((a,b)=>a-b);assert(near(xs.reduce((a,b)=>a+b,0)/xs.length,.5));for(let i=2;i<xs.length;i++)assert(near(xs[i]-xs[i-1],xs[1]-xs[0]));}
}
for(const boss of [{x:.73,y:.4},{x:.27,y:.4},{x:.5,y:.62}]){const p=partyFormation(4,[],boss);assert(p.every(x=>dist(x,boss)>=.26));if(boss.x>.6)assert(p.every(x=>x.x<.3));if(boss.x<.4)assert(p.every(x=>x.x>.7));if(boss.y>.6)assert(p.every(x=>x.y<.3));}
const wall={type:'wall',x:.4,y:.75,x2:.6,y2:.9};assert(partyFormation(4,[wall],boss).every(p=>!(p.x>=.4&&p.x<=.6&&p.y>=.75&&p.y<=.9)));
const board={objects:[{id:'old',type:'token',ownerId:'a',x:.1,y:.1,hp:8,hidden:false}],round:0,turns:[]};
const party=Object.fromEntries(['a','b','c'].map(id=>[id,{...newCharacter(),id,name:id}]));
let n=0;const draft=encounterTemplate('summit-drake'),go=(action,data)=>encounterTransition(board,party,'host',true,action,data,()=>String(++n),()=>10);
assert(go('save',draft).ok);assert(go('queue',{draftId:board.encounterDraft.id}).ok);for(const id of Object.keys(party))assert(encounterTransition(board,party,id,false,'join',{id:board.encounter.id},()=>String(++n),()=>10).ok);
assert(go('begin',{id:board.encounter.id}).ok);
const positions=board.objects.filter(t=>t.ownerId).map(({x,y})=>({x,y}));assert.equal(positions.length,3);assert(positions.every(p=>near(p.y,.83)));assert(near(positions.reduce((a,p)=>a+p.x,0)/3,.5));assert(!board.objects.some(t=>t.id==='old'));assert.equal(board.objects.find(t=>t.ownerId==='a').hp,party.a.hp);assert(go('end',{id:board.encounter.id}).ok);assert.equal(board.objects.find(t=>t.id==='old').hp,8);
console.log('PASS: balanced 1–18 player rows across top, side and bottom boss anchors; obstacles avoided and fresh token receives current character HP and prior token is restored.');
for(const template of ['summit-drake','frost-watch','crystal-cavern','road-holdout']){
 const arena={objects:[],round:0,turns:[]},draft=encounterTemplate(template);
 const go=(action,data,actor='host',dm=true)=>encounterTransition(arena,party,actor,dm,action,data,()=>String(++n),()=>10);
 assert(go('save',draft).ok);assert(go('queue',{draftId:arena.encounterDraft.id}).ok);
 for(const id of Object.keys(party))assert(go('join',{id:arena.encounter.id},id,false).ok);
 assert(go('begin',{id:arena.encounter.id}).ok);
 const enemy=arena.objects.filter(t=>!t.ownerId).sort((a,b)=>b.hp-a.hp),lead=enemy[0],players=arena.objects.filter(t=>t.ownerId);
 assert(near(lead.x,.5)&&near(lead.y,.5));assert(players.every(t=>near(t.y,.83)));
 if(enemy.length>=2)assert(near(enemy[1].x,.28)&&near(enemy[1].y,.5));
 if(enemy.length>=3)assert(near(enemy[2].x,.72)&&near(enemy[2].y,.5));
 assert(players.every(t=>dist(lead,t)>=.26));
 assert(enemy.slice(1).every(t=>dist(lead,t)>=.14));
}
for(let count=1;count<=20;count++){
 const enemies=Array.from({length:count},(_,i)=>({hp:2*i+1})),layout=enemyFormation(enemies);
 assert.equal(layout.points.length,count);assert.equal(layout.leaderIndex,count-1);
 assert(near(layout.points[count-1].x,.5)&&near(layout.points[count-1].y,.5));
 if(count>1)assert(near(layout.points[count-2].x,.28));
 if(count>2)assert(near(layout.points[count-3].x,.72));
 assert(layout.points.every(p=>layout.points.filter(q=>q!==p).every(q=>dist(p,q)>=.068-1e-9)));
}
const blocked=enemyFormation([{hp:40},{hp:10},{hp:20}],[{type:'wall',x:.44,y:.44,x2:.56,y2:.56}]);
assert(blocked.points.every(p=>!(p.x>=.44&&p.x<=.56&&p.y>=.44&&p.y<=.56)));
console.log('PASS: strongest enemy centered, next two flank symmetrically, 1–20 ranks, obstacle fallback and centered opposing parties.');
for(const [anchor,size] of [['auto',5],['left',3]]){
 const arena={objects:[],round:0,turns:[]},draft={...encounterTemplate('summit-drake'),soloAnchor:anchor,soloSize:size};draft.enemies=draft.enemies.slice(0,1);
 const go=(action,data,actor='host',dm=true)=>encounterTransition(arena,party,actor,dm,action,data,()=>String(++n),()=>10);
 assert(go('save',draft).ok);assert(go('queue',{draftId:arena.encounterDraft.id}).ok);
 for(const id of Object.keys(party))assert(go('join',{id:arena.encounter.id},id,false).ok);
 assert(go('begin',{id:arena.encounter.id}).ok);
 const b=arena.objects.find(t=>t.boss);assert.equal(b.bossScale,size);assert(near(b.x,anchor==='left'?.24:.5)&&near(b.y,.5));
 assert(arena.objects.filter(t=>t.ownerId).every(t=>dist(t,b)>=.26));
}
console.log('PASS: solo boss defaults to center and 5×, DM optional position/scale respected.');
