import assert from 'node:assert/strict';
import {createDMRoster} from '../client/src/dm-roster.js';
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.hidden=false;this.disabled=false;this._value='';this._text='';this.parent=null;this.open=false}
 setAttribute(k,v){this.attributes[k]=v}
 set textContent(v){this._text=String(v);this.replaceChildren()}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 set value(v){this._value=String(v)}
 get value(){return this._value}
 append(...nodes){for(const n of nodes)this.insertBefore(n,null)}
 insertBefore(n,ref){n.remove();n.parent=this;const i=ref?this.children.indexOf(ref):-1;if(i===-1)this.children.push(n);else this.children.splice(i,0,n)}
 replaceChildren(...nodes){for(const n of this.children)n.parent=null;this.children=[];if(this.tagName==='SELECT')this._value='';this.append(...nodes);if(this.tagName==='SELECT'&&nodes.length)this.value=nodes[0].value}
 remove(){if(this.parent){const a=this.parent.children;a.splice(a.indexOf(this),1);this.parent=null}}
 contains(n){return !!n&&(n===this||this.children.some(c=>c.contains(n)))}
 focus(){document.activeElement=this}
}
globalThis.document={activeElement:null,createElement:t=>new Element(t)};
globalThis.Option=class extends Element {constructor(text,value){super('option');this.textContent=text;this.value=value}};
const find=(n,f)=>f(n)?n:n.children.map(c=>find(c,f)).find(Boolean);
const byAria=(n,label)=>find(n,e=>e.attributes['aria-label']===label);
const list=new Element('div'),bar=new Element('button'),status=new Element('small'),adjusts=[],opens=[],sent=[],located=[];
const ui=createDMRoster({list,bar,status,getSelf:()=> 'dm',openCharacter:p=>opens.push(p),whisper(){},watch(){},locate:p=>located.push(p),adjust:d=>adjusts.push(d),pendingSend:(evt,id,requestId,done)=>sent.push({evt,id,requestId,done}),taxed:p=>p.bigotTaxUntil>0});
let p={id:'a',name:'Traveler',className:'Fighter',classes:{Fighter:5,Rogue:2},level:7,maxLevel:8,hp:31,maxHp:42,tempHp:9,active:true,location:'Emberhaven / Smithy',locationId:'interior:emberhaven:3'};
const q={id:'b',name:'Adventurer',className:'Wizard',classes:{Wizard:1},level:1,hp:5,maxHp:6,active:false,location:'Moonfen'};
ui.render([p,q]);const row=list.children[0],temp=byAria(row,'Temporary HP for Traveler'),count=byAria(row,'HP adjustment for Traveler'),choose=byAria(row,'Class to lower for Traveler'),levelUp=byAria(row,'Raise Traveler level'),shield=find(row,n=>n.tagName==='DETAILS');
const check=byAria(row,'Lock checks for Traveler');
assert.match(row.textContent,/At Emberhaven \/ Smithy/);assert.match(list.children[1].textContent,/Last seen: Moonfen/);const mapLink=byAria(row,'Show Traveler on map');assert(mapLink);assert(!byAria(list.children[1],'Show Adventurer on map'));mapLink.onclick();assert.equal(located.at(-1).locationId,'interior:emberhaven:3');
const levelAmount=byAria(row,'Level adjustment for Traveler'),levelDown=byAria(row,'Lower Traveler level'),damage=byAria(row,'Damage Traveler'),heal=byAria(row,'Heal Traveler');assert.equal(levelAmount.value,'1');assert.equal(levelAmount.tagName,count.tagName);levelDown.onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'level-down',amount:1,className:'Fighter'});levelAmount.value='2';choose.value='Rogue';levelDown.onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'level-down',amount:2,className:'Rogue'});const beforeInvalid=adjusts.length;levelUp.onclick();assert.equal(adjusts.length,beforeInvalid);assert.match(status.textContent,/Only 1 levels remain/);levelAmount.value='1';levelUp.onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'level',amount:1});choose.value='Fighter';
assert.equal(temp.value,'9');assert.equal(choose.value,'Fighter');assert.equal(levelUp.disabled,false);shield.open=true;
count.value='13';damage.onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'health',delta:-13});heal.onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'health',delta:13});levelAmount.value='2';count.focus();choose.value='Rogue';
p={...p,hp:30,tempHp:2,level:8,location:'Cloudbreak Ropeway',locationId:'trail:11:2'};
ui.render([p,{...q,active:true}]);assert.equal(list.children[0],row);assert.match(row.textContent,/At Cloudbreak Ropeway/);assert(!row.textContent.includes('At Emberhaven / Smithy'));assert.equal(byAria(row,'Show Traveler on map'),mapLink);mapLink.onclick();assert.equal(located.at(-1).locationId,'trail:11:2');assert.equal(document.activeElement,count);assert.equal(count.value,'13');assert.equal(levelAmount.value,'2');assert.equal(temp.value,'2');assert.equal(choose.value,'Rogue');assert(shield.open);assert(levelUp.disabled);
temp.value='11';temp.oninput();temp.focus();
p={...p,tempHp:1};ui.render([p,q]);assert.equal(temp.value,'11');assert.equal(document.activeElement,temp);
find(shield,n=>n.tagName==='BUTTON'&&n.textContent==='Set').onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'temp-hp',value:11});
ui.render([p,q],true);assert(check.disabled);assert(levelUp.disabled);
p={...p,tempHp:11,checkLocked:true};ui.render([p,q],false);assert.equal(temp.value,'11');assert.equal(check.attributes['aria-checked'],'true');check.onclick();assert.deepEqual(adjusts.at(-1),{id:'a',action:'check-lock',enabled:false});
p={...p,tempHp:0,pendingCheck:{id:'abc',label:'DEX check',mode:'normal'}};ui.render([p,q]);assert.equal(temp.value,'0');assert.match(bar.textContent,/1 pending check/);
const pendingButton=find(row,n=>n.tagName==='BUTTON'&&n.textContent==='Roll for Traveler');pendingButton.onclick();assert.deepEqual(sent.map(({evt,id,requestId})=>[evt,id,requestId]),[['dm-fulfill-check','a','abc']]);
ui.render([{...p,hp:19},q]);assert.equal(find(row,n=>n.tagName==='BUTTON'&&n.textContent==='Roll for Traveler'),pendingButton);assert(pendingButton.disabled);
sent[0].done('error');assert.equal(pendingButton.disabled,false);
document.activeElement=null;ui.render([{...p,hp:12},{...q,active:true}]);assert.equal(list.children[1],row);
find(row,n=>n.className==='dm-character-link').onclick();assert.equal(opens.at(-1).hp,12);
ui.render([]);assert.equal(list.children.length,0);assert.equal(bar.textContent,'Players (0)');
console.log('PASS: live DM roster preserves focused fields, drafts, class selection, open panels and pending request identity; pristine temporary HP and configured level cap update immediately.');
