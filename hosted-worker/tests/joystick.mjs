import assert from 'node:assert/strict';
import {stickVector,bindJoystick} from '../client/src/joystick.js';
for(const [x,y,dirs] of [[0,0,[]],[2,3,[]],[90,0,['right']],[-90,0,['left']],[0,-90,['up']],[0,90,['down']],[90,-90,['right','up']],[-90,90,['left','down']]]){
 const p=stickVector(x,y,30);assert.deepEqual(p.dirs,dirs);assert(Math.hypot(p.x,p.y)<=30.00001);
}
assert.deepEqual(stickVector(17,-28,30,{cardinal:true}).dirs,['up']);
assert.deepEqual(stickVector(28,-17,30,{cardinal:true}).dirs,['right']);
class Mock{
 events={};hidden=false;style={setProperty:(k,v)=>this.styles[k]=v};styles={};classList={add(){},remove(){}};capture=null;knob={style:this.style};
 addEventListener(t,fn){this.events[t]=fn}
 dispatch(t,props={}){this.events[t]?.({pointerId:1,button:0,clientX:50,clientY:50,preventDefault(){},...props})}
 querySelector(){return this.knob}
 getBoundingClientRect(){return {left:0,top:0,width:100,height:100}}
 setPointerCapture(id){this.capture=id}
 hasPointerCapture(id){return this.capture===id}
 releasePointerCapture(id){this.capture=null;this.dispatch('lostpointercapture',{pointerId:id})}
 setInterval(fn){this.repeat=fn;return 1}
 clearInterval(){this.repeat=null}
}
const root=new Mock(),win=new Mock(),doc=new Mock();let dirs=[],repeats=0,allowed=true;
const stick=bindJoystick(root,{win,doc,onChange:d=>dirs=d,onRepeat:()=>repeats++,enabled:()=>allowed});
root.dispatch('pointerdown');assert.deepEqual(dirs,[]);root.dispatch('pointermove',{clientX:110,clientY:10});assert.deepEqual(dirs,['right','up']);win.repeat();assert.equal(repeats,1);
root.dispatch('pointerdown',{pointerId:2,clientX:0});root.dispatch('pointermove',{pointerId:2,clientX:0});assert.deepEqual(dirs,['right','up']);root.dispatch('pointerup',{pointerId:2});assert.deepEqual(dirs,['right','up']);
root.dispatch('pointermove',{clientX:50,clientY:50});assert.deepEqual(dirs,[]);assert.equal(win.repeat,null);
root.dispatch('pointermove',{clientX:50,clientY:90});root.dispatch('pointercancel');assert.deepEqual(dirs,[]);assert.equal(root.capture,null);assert.equal(root.styles['--stick-x'],'0px');
root.dispatch('pointerdown',{clientX:0});win.dispatch('blur');assert.deepEqual(dirs,[]);
root.dispatch('pointerdown',{clientX:0});doc.hidden=true;doc.dispatch('visibilitychange');assert.deepEqual(dirs,[]);
doc.hidden=false;root.dispatch('pointerdown',{clientX:0});allowed=false;win.repeat();assert.deepEqual(dirs,[]);
allowed=true;root.dispatch('pointerdown',{clientX:90});stick.stop();assert.deepEqual(dirs,[]);
console.log('PASS: saturated circular thumbstick, dead zone, diagonal/cardinal direction, pointer capture, release, multipointer isolation, blur and visibility, repeat cancellation');

import {mapMovement} from '../client/src/joystick.js';
assert.deepEqual(mapMovement(new Set(['w','arrowup']),new Set(['up','right'])),{dx:1,dy:-1});
assert.deepEqual(mapMovement(new Set(['a','d']),new Set(['down'])),{dx:0,dy:1});
assert.deepEqual(mapMovement(new Set(['arrowleft']),new Set(['right'])),{dx:0,dy:0});
assert.deepEqual(mapMovement(new Set(['s']),new Set()),{dx:0,dy:1});
console.log('PASS: map exploration merges keyboard and joystick inputs without multiplying speed or clearing independent keys.');

// Mobile browsers may refuse capture during a touch transition; fallback
// tracks only the original finger and always clears after an outside release.
const brokenRoot=new Mock(),brokenWin=new Mock(),brokenDoc=new Mock();brokenRoot.setPointerCapture=()=>{throw new Error('Invalid pointer state')};
let current=[],nRepeat=0;
const broken=bindJoystick(brokenRoot,{win:brokenWin,doc:brokenDoc,onChange:d=>current=d,onRepeat:()=>nRepeat++});
brokenRoot.dispatch('pointerdown',{clientX:90});assert.deepEqual(current,['right']);
brokenWin.dispatch('pointermove',{pointerId:2,clientX:0});assert.deepEqual(current,['right']);
brokenWin.dispatch('pointermove',{pointerId:1,clientX:50,clientY:0});assert.deepEqual(current,['up']);brokenWin.repeat();assert.equal(nRepeat,1);
brokenWin.dispatch('pointerup',{pointerId:2});assert.deepEqual(current,['up']);
brokenWin.dispatch('pointerup',{pointerId:1});assert.deepEqual(current,[]);assert.equal(brokenWin.repeat,null);assert.equal(brokenRoot.styles['--stick-x'],'0px');
brokenRoot.dispatch('pointerdown',{clientX:0});brokenWin.dispatch('pointercancel',{pointerId:1});assert.deepEqual(current,[]);
// A release exception is also safe after successful capture.
const releaseRoot=new Mock(),releaseWin=new Mock(),releaseDoc=new Mock();releaseRoot.releasePointerCapture=()=>{throw Error('Already released')};let pressed=[];
const release=bindJoystick(releaseRoot,{win:releaseWin,doc:releaseDoc,onChange:d=>pressed=d});releaseRoot.dispatch('pointerdown',{clientX:90});assert.deepEqual(pressed,['right']);release.stop();assert.deepEqual(pressed,[]);assert.equal(releaseRoot.styles['--stick-y'],'0px');
console.log('PASS: capture denial and release races safely fall back to the active touch pointer; outside release clears movement.');
