// The combat bar can change height without resizing the browser (damage,
// condition, grapple or DM toolbar). Fit the entire map to the real viewport.
export function fitBattleCanvas(width,height,viewportWidth,viewportHeight,zoom=1){
 const w=Math.max(1,Number(width)||1000),h=Math.max(1,Number(height)||700),vw=Math.max(1,Number(viewportWidth)||800),vh=Math.max(1,Number(viewportHeight)||500),scale=Math.min(vw/w,vh/h)*Math.max(.1,Number(zoom)||1);
 return {width:Math.max(1,Math.floor(w*scale)),height:Math.max(1,Math.floor(h*scale))}
}
