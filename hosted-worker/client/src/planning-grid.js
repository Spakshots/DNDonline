// The grid remains part of the DM's tabletop editing UI. The logical combat
// grid still governs movement for everyone; it is never painted for players.
export function paintPlanningGrid(ctx,width,height,grid,{dm=false,exploring=false,preview=false}={}){
 if(!dm||exploring||preview)return false;
 ctx.save();ctx.strokeStyle='#e8debc28';ctx.lineWidth=1;const n=grid||24;ctx.beginPath();
 for(let i=1;i<n;i++){ctx.moveTo(i*width/n,0);ctx.lineTo(i*width/n,height);ctx.moveTo(0,i*height/n);ctx.lineTo(width,i*height/n)}
 ctx.stroke();ctx.restore();return true;
}
