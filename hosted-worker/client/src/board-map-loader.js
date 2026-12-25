// Only the latest map URL is allowed to update the canvas. A slow download
// from an older arena or an explicitly cleared map cannot repaint a new scene.
// Keep one previously loaded map for a fast return to the authored tabletop.
export function createBoardMapLoader({makeImage=()=>new Image(),onChange=()=>{}}={}){
 let current=null,generation=0,loaded=null,cached=null;
 return {load(input){
  const url=typeof input==='string'&&input?input:null;
  if(url===current&&loaded)return;
  const ticket=++generation;current=url;
  if(!url){loaded=null;onChange(null);return}
  if(cached?.url===url){loaded=cached.image;onChange(loaded);return}
  loaded=null;onChange(null);
  const image=makeImage();
  image.onload=()=>{if(ticket!==generation||url!==current)return;loaded=image;cached={url,image};onChange(image)};
  image.onerror=()=>{if(ticket!==generation||url!==current)return;loaded=null;onChange(null)};
  image.src=url;
 }};
}
