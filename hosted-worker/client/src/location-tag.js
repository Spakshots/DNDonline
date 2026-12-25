// Always reflect the current location, including renamed destinations and
// interiors; the login screen keeps its original branding.
export function setRealmLocationTag(name,doc=globalThis.document){
 const tag=doc?.getElementById?.('realm-location-tag'),label=doc?.getElementById?.('realm-location-label');
 if(!tag||!label)return false;
 const value=typeof name==='string'&&name.trim()?name.trim():'Exploring';
 if(label.textContent!==value)label.textContent=value;
 tag.title=value+' · Open map';tag.setAttribute?.('aria-label','Current location: '+value+'. Open map');return true
}
