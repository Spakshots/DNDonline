// Search names, original names, region/group names and exact stable IDs.
const normalize=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function filterTeleportDestinations(destinations,query=''){
 const exact=destinations.find(d=>d.id.toLowerCase()===String(query).trim().toLowerCase());if(exact)return [exact];
 const words=normalize(query).split(' ').filter(Boolean);
 return destinations.filter(d=>{const haystack=normalize([d.label,d.original,d.group,d.id].join(' '));return words.every(word=>haystack.includes(word))});
}
export function teleportDestinationSelection(destinations,query,previous){
 const matches=filterTeleportDestinations(destinations,query);
 return {matches,value:matches.some(x=>x.id===previous)?previous:matches[0]?.id||''};
}
