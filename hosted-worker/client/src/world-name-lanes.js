// Names stay centered above their own sprites. Nearby names may overlap;
// no crowd-dependent shifting, lifting or horizontal drift.
export function worldNameLanes(rows){
 return new Map(rows.filter(r=>Number.isFinite(r.x)&&Number.isFinite(r.y)&&r.width>0&&r.height>0).sort((a,b)=>String(a.id).localeCompare(String(b.id))).map(r=>[r.id,{dx:0,dy:0}]));
}
