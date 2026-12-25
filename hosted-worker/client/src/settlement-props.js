// Each permanent town has its own small-scale street furniture. The authored
// posts use existing solid prop tiles; no new blocking collision or door shifts.
const R=(c,h,x,y,w,k)=>{c.fillStyle=h;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(k))};
const profiles={
 emberhaven:{form:'dock',body:'#624735',accent:'#a98656',metal:'#798b7d',light:'#ffe3ac',glow:0xffc87b,dy:-10},
 verdant:{form:'woven',body:'#51462c',accent:'#aa9854',metal:'#7b9d52',light:'#c9f29b',glow:0xc8ed83,dy:-11},
 sunstone:{form:'brazier',body:'#764c2d',accent:'#d5a65e',metal:'#bf7845',light:'#fff0a0',glow:0xffb95d,dy:-8},
 frostfall:{form:'shielded',body:'#4d6168',accent:'#b0c9c9',metal:'#6b9baa',light:'#c6f3ff',glow:0xa4dfea,dy:-10},
 moonfen:{form:'reed',body:'#3e5542',accent:'#94a578',metal:'#6c5c81',light:'#d5c0f8',glow:0xc9a0f5,dy:-9},
 highspire:{form:'capital',body:'#4d4c42',accent:'#d1b171',metal:'#857a52',light:'#fff0c8',glow:0xffd18a,dy:-11},
 juniper:{form:'carved',body:'#543f2c',accent:'#977b52',metal:'#546e43',light:'#ffdb9c',glow:0xffca81,dy:-8},
 lanternrest:{form:'waypost',body:'#684e36',accent:'#b99764',metal:'#744b3d',light:'#ffd3a1',glow:0xffaf67,dy:-9},
 gullrock:{form:'beacon',body:'#415d60',accent:'#c0a16b',metal:'#849e93',light:'#e0f6dd',glow:0xb9ebd6,dy:-12},
 lanternterrace:{form:'cairn',body:'#58625a',accent:'#a5a693',metal:'#b17f4d',light:'#ffe3a3',glow:0xffce78,dy:-5},
 skywatch:{form:'astral',body:'#485b6a',accent:'#a6b5c1',metal:'#9e86b5',light:'#e7d5ff',glow:0xc3b4ff,dy:-10}
};
export function settlementPropProfile(region,index=0){
 const p=profiles[region];if(!p)return null;
 // Harbour stores cargo crates; waysides retain a wagon crate beside the marker.
 if(region==='emberhaven'&&index%3===1||region==='lanternrest'&&index===2)return {...p,form:'cargo',glow:null};
 return p;
}
export function settlementPropLights(zone){
 return (zone?.props||[]).flatMap(([tx,ty],i)=>{const p=settlementPropProfile(zone.id,i);return p?.glow?[{x:tx*16+8,y:ty*16+p.dy+4,color:p.glow,form:p.form,groundX:tx*16+8,groundY:ty*16+12}]:[]});
}
export function paintSettlementProp(c,region,tx,ty,index=0){
 const p=settlementPropProfile(region,index);if(!p)return false;
 const x=tx*16,y=ty*16,b=(h,a,v,w,k)=>R(c,h,x+a,y+v,w,k),{form,body,accent,metal,light}=p;
 const lamp=(a,v,w=10,h=11)=>{b(body,a-1,v-1,w+2,h+2);b(metal,a,v,w,h);b(light,a+2,v+2,w-4,h-4);b('#fff7db',a+Math.floor(w/2),v+2,1,Math.max(2,h-5));b(body,a-1,v+h,w+2,2);};
 b('#26362c77',0,12,16,4);
 if(form==='cargo'){b(body,2,1,12,14);b(accent,3,2,10,10);b('#ddbd83',4,3,2,9);b(metal,2,4,12,2);b(metal,2,11,12,2);return true}
 if(form==='brazier'){b(body,3,9,10,6);b(accent,4,7,8,3);b(body,6,1,4,8);b(metal,1,-6,14,8);b(accent,2,-8,12,3);for(const a of [3,6,9]){b('#cc622a',a,-11,3,4);b(light,a+1,-14+(a%2),2,5)}}
 else if(form==='cairn'){for(let i=0;i<3;i++){b(body,2+i,9-i*5,12-i*2,6);b(accent,3+i,8-i*5,10-i*2,2)}lamp(4,-7,8,7);b(metal,3,-8,10,2)}
 else if(form==='woven'){b(body,7,-2,3,17);b(accent,8,-1,1,15);b(body,1,-16,13,3);b(accent,3,-17,9,2);lamp(3,-13,10,11);for(let a=4;a<13;a+=3)b(accent,a,-12,1,9);b(metal,7,-19,3,3)}
 else if(form==='shielded'){b(body,5,-7,6,22);b(accent,6,0,2,14);b(accent,2,12,12,3);lamp(4,-13,8,12);b(metal,2,-16,12,3);b('#e8f1e8',4,-17,8,2);b(accent,3,-10,2,7);b(accent,11,-10,2,7)}
 else if(form==='reed'){b(body,7,-4,3,19);b(accent,8,-3,1,16);b(metal,4,-14,8,2);lamp(4,-11,8,8);b(accent,6,-15,5,1);for(const a of [2,12]){b(body,a,6,1,9);b(accent,a-1,5,3,3)}}
 else if(form==='capital'){b(body,5,-10,6,24);b(accent,6,-7,2,20);b(accent,2,11,12,4);b(metal,2,-14,12,3);b(body,0,-9,16,2);lamp(1,-11,6,9);lamp(9,-11,6,9);b(accent,7,-17,2,4)}
 else if(form==='carved'){b(body,5,-3,6,18);b(accent,6,-1,3,15);b(body,1,-11,14,3);b(accent,3,-13,10,2);lamp(4,-10,8,10);for(let a=2;a<13;a+=3)b(metal,a,-5,1,4)}
 else if(form==='waypost'){b(body,5,-7,5,22);b(accent,6,-6,2,20);b(accent,0,-13,13,5);b(body,3,-12,7,1);b(body,9,-10,7,2);lamp(9,-7,6,8);b(metal,1,11,13,3)}
 else if(form==='beacon'){b(body,5,-8,6,23);b(accent,6,-7,2,21);b(body,1,-16,14,4);b(metal,3,-18,10,3);lamp(3,-12,10,11);b(accent,3,-3,10,2);b(accent,3,11,10,3)}
 else if(form==='astral'){b(body,6,-4,4,19);b(accent,7,-3,2,17);b(metal,2,-12,12,11);b(body,4,-11,8,9);b(light,6,-9,4,5);b('#fff4eb',7,-10,2,7);b('#fff4eb',5,-8,6,2);b(accent,6,-15,4,2);b(accent,2,11,12,3)}
 else{b(body,5,-5,6,20);b(accent,6,-4,2,18);b(metal,2,-14,12,3);lamp(3,-11,10,10);b(accent,2,11,12,3)}
 return true;
}
