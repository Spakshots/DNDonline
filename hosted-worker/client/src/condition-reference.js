import {tokenConditions} from '../../shared/conditions.js';
// This reference describes the actual automated realm behavior, not unimplemented
// tabletop rules. Narrative conditions remain available for DM adjudication.
export const CONDITION_GUIDE=Object.freeze({
 Blinded:'Your attacks have disadvantage; attacks against you have advantage. The DM adjudicates sight-dependent checks.',
 Charmed:'The Dungeon Master adjudicates the charm. No automatic attack or movement restriction.',
 Deafened:'The Dungeon Master adjudicates hearing-dependent checks. No automatic combat modifier.',
 Exhaustion:'The Dungeon Master adjudicates exhaustion. No automatic level-based penalty.',
 Frightened:'Disadvantage on attacks, ability checks and initiative. The DM adjudicates fear-related movement.',
 Grappled:'Your movement stops. A linked grapple also gives disadvantage on attacks against targets other than the grappler.',
 Incapacitated:'You cannot take combat actions; concentration ends and initiative rolls have disadvantage.',
 Invisible:'Advantage on your attacks and initiative; attacks against you have disadvantage. This does not hide your token.',
 Paralyzed:'No movement or actions; automatically fail Strength and Dexterity saves. Attacks against you have advantage and hits from within 5 ft are critical.',
 Petrified:'No movement or actions; automatically fail Strength and Dexterity saves. Attacks against you have advantage, and you gain resistance to damage.',
 Poisoned:'Disadvantage on attacks, ability checks and initiative. Petrification suppresses the check and initiative penalty.',
 Prone:'Crawling costs double movement. Stand up using half your speed. Your attacks have disadvantage; attacks against you have advantage within 5 ft and disadvantage farther away.',
 Restrained:'No movement; disadvantage on your attacks and Dexterity saves. Attacks against you have advantage.',
 Stunned:'No movement or actions; automatically fail Strength and Dexterity saves. Attacks against you have advantage.',
 Unconscious:'No movement or actions; automatically fail Strength and Dexterity saves. Attacks against you have advantage and hits from within 5 ft are critical.'
});
export function conditionHelpRows(token,round){
 return tokenConditions(token).map(name=>{
  const expiration=token?.conditionExpiries?.[name],timed=Number.isInteger(expiration)&&Number.isInteger(round)&&expiration>round;
  const duration=name==='Unconscious'&&token?.ownerId&&token.hp===0?'Until recovered or adjudicated':timed?'Until round '+expiration+' starts · '+(expiration-round)+' '+(expiration-round===1?'round':'rounds')+' left':'No scheduled expiration';
  const link=name==='Grappled'&&Number.isInteger(token?.grapple?.dc)?' Escape DC '+token.grapple.dc+'.':'';
  return {name,duration,description:(CONDITION_GUIDE[name]||'Dungeon Master adjudicated.')+link}
 })
}
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
export function setupConditionReference(anchor,{position='above',id}){
 const wrap=el('div',undefined,'battle-condition-reference'),button=el('button','Effects','condition-reference-toggle'),panel=el('section',undefined,'condition-reference-popover '+position),title=el('strong'),list=el('div',undefined,'condition-reference-list'),close=el('button','×','condition-reference-close');
 button.type=close.type='button';close.setAttribute('aria-label','Close effect reference');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',id);panel.id=id;panel.hidden=true;panel.setAttribute('aria-label','Condition effects');wrap.hidden=true;
 const header=el('header');header.append(title,close);panel.append(header,list);wrap.append(button,panel);anchor.append(wrap);
 let tokenId=null,key='';
 const hide=()=>{panel.hidden=true;button.setAttribute('aria-expanded','false')};
 const clampPanel=()=>{
  if(panel.hidden)return;
  panel.style.setProperty('--condition-shift','0px');
  const bounds=panel.getBoundingClientRect(),viewport=document.documentElement.clientWidth;
  const shift=bounds.right>viewport-8?viewport-8-bounds.right:bounds.left<8?8-bounds.left:0;
  panel.style.setProperty('--condition-shift',shift+'px')
 };
 const toggle=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));clampPanel()};
 button.onclick=toggle;close.onclick=()=>{hide();button.focus({preventScroll:true})};
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();e.preventDefault();hide();button.focus({preventScroll:true})}});
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!wrap.contains(e.target))hide()});window.addEventListener('resize',clampPanel);
 function render(token,round){
  const rows=conditionHelpRows(token,round),nextId=token?.id||null;
  if(nextId!==tokenId){hide();tokenId=nextId;key=''}
  wrap.hidden=!rows.length;if(wrap.hidden){hide();key='';return}
  const nextKey=JSON.stringify([token.label,rows]);if(key===nextKey)return;key=nextKey;
  button.textContent='Effects · '+rows.length;title.textContent=(token.label||'Token')+' · Effects';
  list.replaceChildren(...rows.map(row=>{const item=el('article',undefined,'condition-reference-row'),heading=el('div');heading.append(el('strong',row.name),el('small',row.duration));item.append(heading,el('p',row.description));return item}));clampPanel();
 }
 return {render,hide,wrap}
}
