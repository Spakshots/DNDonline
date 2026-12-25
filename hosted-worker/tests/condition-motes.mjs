import assert from 'node:assert/strict';
import {paintConditionMotes,visibleConditionMotes} from '../client/src/condition-motes.js';
function fixture(){const calls=[];let depth=0;const c={globalAlpha:1,fillStyle:'',save(){depth++},restore(){depth--},fillRect(x,y,w,h){assert([x,y,w,h].every(Number.isFinite));assert(w>0&&h>0&&w<=6&&h<=6);assert(this.globalAlpha>=0&&this.globalAlpha<=.81);calls.push([x,y,w,h,this.globalAlpha,this.fillStyle])}};return {c,calls,depth:()=>depth}}
const token={id:'actual',hp:11,conditions:['Poisoned','Frightened','Prone','Blinded']},args={x:200,y:160,size:50,t:1000,reduced:false,posture:0};
assert.deepEqual(visibleConditionMotes(token),['venom','fear','blind']);
for(const name of ['Poisoned','Frightened','Stunned','Paralyzed','Petrified','Restrained','Grappled','Invisible','Blinded','Charmed','Exhaustion','Incapacitated']){
 const a=fixture(),b=fixture(),r1=fixture(),r2=fixture(),one={...token,conditions:[name]};
 paintConditionMotes(a.c,one,args);paintConditionMotes(b.c,one,{...args,t:1700});assert(a.calls.length>0&&a.calls.length<25);assert.equal(a.depth(),0);assert.equal(b.depth(),0);
 paintConditionMotes(r1.c,one,{...args,reduced:true});paintConditionMotes(r2.c,one,{...args,t:1700,reduced:true});assert.deepEqual(r1.calls,r2.calls);
}
const multi=fixture(),again=fixture(),boss=fixture();paintConditionMotes(multi.c,token,args);paintConditionMotes(again.c,token,{...args,t:1700});assert.notDeepEqual(multi.calls,again.calls);assert(multi.calls.length<40);paintConditionMotes(boss.c,token,{...args,size:280,x:550,y:350});assert.equal(boss.depth(),0);
for(const t of [{...token,hidden:true},{...token,hp:0},{...token,conditions:['Prone']},{...token,conditions:['Unconscious']},{...token,conditions:[]},null]){const f=fixture();paintConditionMotes(f.c,t,args);assert.equal(f.calls.length,0)}
console.log('PASS condition motifs are bounded, distinct, deterministic under reduced motion, visible-token only and sized for colossal enemies.');
