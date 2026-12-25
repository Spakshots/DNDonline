import assert from 'node:assert/strict';
import {bossHudPosition,battleDrawOrder} from '../client/src/boss-hud.js';
import {bossTokenLayout} from '../client/src/boss-effects.js';
import {battleLabelOffsets} from '../client/src/battle-labels.js';
const boss={id:'boss',type:'token',boss:true,x:.5,y:.5,bossScale:5},p={id:'player',type:'token',ownerId:'p',x:.5,y:.56},q={id:'other',type:'token',ownerId:'q',x:.77,y:.56},w=1000,h=700,l=bossTokenLayout(boss,w,h);
const defaultHUD=bossHudPosition(boss,[],w,h,l,140,160,40);assert(!defaultHUD.shifted);assert.equal(defaultHUD.x,500);assert.equal(defaultHUD.y,381);
const close=bossHudPosition(boss,[p,q],w,h,l,140,160,40);assert(close.shifted);assert(Math.abs(close.x-defaultHUD.x)>50||Math.abs(close.y-defaultHUD.y)>40);
const edge={...boss,x:.03,y:.92};const edgeHUD=bossHudPosition(edge,[{...p,x:.03,y:.9}],w,h,bossTokenLayout(edge,w,h),140,160,40);assert(edgeHUD.x>=80&&edgeHUD.x<=920);assert(edgeHUD.y>0&&edgeHUD.y<h);
const marker={id:'m',type:'marker'},fog={id:'f',type:'fog'};assert.deepEqual(battleDrawOrder([p,marker,q,boss,fog],o=>o.boss).map(o=>o.id),['m','boss','other','player']);
const describe=o=>({nameWidth:115,nameHeight:14,spriteHeight:52,statsWidth:130,statsHeight:29,...(o.boss?{nameBaseX:l.x,nameBaseY:l.footY-l.size*.86-6,statsBaseX:close.x,statsBaseY:close.y,statsAscent:23,statsHeight:40}:{})});
const offsets=battleLabelOffsets([boss,p,q],w,h,describe);
for(const v of offsets.values()){assert(Number.isFinite(v.nameAtX)&&Number.isFinite(v.statsAtY));assert(v.nameAtX>=0&&v.nameAtX<=w)}
const bs=offsets.get('boss'),ps=offsets.get('player');assert(Math.abs(bs.statsAtX-ps.statsAtX)>=60||Math.abs(bs.statsAtY-ps.statsAtY)>=23);
console.log('PASS: boss art paints first, nearby player shifts boss HP HUD, distant layout preserved, edge bounds and unified label lanes.');
