// Adjacent ways to board the same ride share one station sign. The trail
// arrow remains visible and its interaction stays active, even when its
// caption would overlap the station's longer title (notably Frostfall).
export function transportSignLabel(gate,gates,project){
 if(!gate.transport)return null;
 if(gate.trailEnd){
  const a=project(gate.x,gate.y);
  if(gates.some(q=>q.transport&&q.destination===gate.destination&&!q.trailEnd&&(()=>{const b=project(q.x,q.y);return Math.abs(a.x-b.x)<125&&Math.abs(a.y-b.y)<22})()))return '';
  return (({sled:'Board sled',gondola:'Board gondola',sailcart:'Board camel'})[gate.transport]||'Board here')+(gate.required?' · required':'');
 }
 const names={sled:'Dog sled station',punt:'Lantern punt landing',gondola:'Cloudbreak ropeway',sailcart:'Dunewind camel crossing',minecart:'Crystal minecart station',camel:'Camel caravan station'};
 return (names[gate.transport]||'Boarding station')+(gate.required?' · required':'');
}

// The deck only needs destination names. The interactive prompt still says
// "Disembark at …"; the shorter, raised map caption stays clear of arrivals.
export function ferryDockCaption(gate,names={}){
 if(!gate?.ferry||!String(gate.id||'').startsWith('dock:'))return null;
 return names[gate.destination]||String(gate.label||'').replace(/^Disembark at\s+/i,'');
}

export function stairGateCaption(gate,destinationName){
 if(!gate?.stair)return null;
 const prefix=gate.levelDelta>0?'UP':gate.levelDelta<0?'DOWN':'STAIRS';
 return prefix+' · '+(destinationName||String(gate.label||'').replace(/^(Climb|Descend|Ascend|Return|Use stairs)\s+(to\s+)?/i,''));
}
