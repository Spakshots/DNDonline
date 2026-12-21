// Board token controls, separate from exploration avatars. Server passes authoritative roster/board.
export const tokenRoster=players=>players.map(p=>({id:p.id,name:p.name,race:p.race,level:p.level,className:p.className}));
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
export function preserveTokenFields(item,previous){
 if(item.type==='token'&&previous?.type==='token')for(const key of ['ownerId','race','hp','maxHp','ac','speed','condition','moveRound','moveSpent'])if(previous[key]!==undefined)item[key]=previous[key];
 return item;
}
export function assignToken(o,p,ownerId,objects){
 if(o?.type!=='token')return 'Select a token first.';
 if(ownerId===null){delete o.ownerId;delete o.race;return null}
 if(!p||p.id!==ownerId)return 'Choose a character in this campaign.';
 if(objects.some(t=>t.id!==o.id&&t.type==='token'&&t.ownerId===ownerId))return 'This character already has a token.';
 o.ownerId=p.id;o.race=p.race;o.label=p.name;
 return null;
}
export const CONDITIONS=['None','Blinded','Charmed','Deafened','Exhaustion','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious'];
export function setTokenStats(o,d){
 if(o?.type!=='token')return 'Select a token first.';
 if(!integer(d.hp,0,999)||!integer(d.maxHp,1,999)||d.hp>d.maxHp||!integer(d.ac,1,40)||!integer(d.speed??30,0,120)||(d.speed??30)%5!==0||!CONDITIONS.includes(d.condition))return 'Invalid token stats.';
 Object.assign(o,{hp:d.hp,maxHp:d.maxHp,ac:d.ac,speed:d.speed??30,condition:d.condition});return null;
}
export function moveToken(b,o,ownerId,d){
 if(!b.active||!o||o.type!=='token'||o.hidden||o.ownerId!==ownerId)return 'You can only move your own visible token.';
 if(!Number.isFinite(d.x)||!Number.isFinite(d.y)||d.x<0||d.x>1||d.y<0||d.y>1)return 'Invalid token position.';
 if(o.hp===0||['Grappled','Paralyzed','Petrified','Restrained','Stunned','Unconscious'].includes(o.condition))return 'This token cannot move.';
 if(b.round&&b.activeTurn!==o.id)return 'Wait for your turn.';
 const n=b.grid||24,x=Math.round(d.x*n)/n,y=Math.round(d.y*n)/n;
 const cells=Math.max(Math.abs(Math.round(o.x*n)-Math.round(x*n)),Math.abs(Math.round(o.y*n)-Math.round(y*n)));
 if(b.round){
  const spent=o.moveRound===b.round?(o.moveSpent||0):0,limit=Math.floor((o.speed??30)/(o.condition==='Prone'?10:5));
  if(spent+cells>limit)return 'Movement budget exceeded. Ask your DM if you Dash.';
  o.moveRound=b.round;o.moveSpent=spent+cells;
 }
 o.x=x;o.y=y;return null;
}
