// Serialized as a same-origin script for the account realm list. Keep this
// function self-contained: its defaults are evaluated in the browser only.
export function setupRealmInvites(doc= document, fetchCode=fetch, clipboard=navigator.clipboard, selection=()=>getSelection(), delay=setTimeout){
 for(const box of doc.querySelectorAll('.realm-invite')){
  const button=box.querySelector('.invite-toggle'),detail=box.querySelector('.invite-details'),code=detail.querySelector('.key'),copy=detail.querySelector('.invite-copy'),status=box.querySelector('.invite-status');
  let copying=false;
  function clear(){detail.hidden=true;code.textContent='';copy.disabled=true;copy.textContent='Copy join code';button.setAttribute('aria-expanded','false')}
  clear();
  button.onclick=async()=>{
   if(button.disabled)return;
   if(!detail.hidden){clear();button.textContent='Invite';status.textContent='';return}
   clear();button.disabled=true;button.textContent='Loading invite…';status.textContent='';
   try{
    const response=await fetchCode('/campaign/invite?realm='+encodeURIComponent(box.dataset.realm),{cache:'no-store',credentials:'same-origin'});
    if(!response.ok)throw Error('Unavailable');
    const data=await response.json();
    if(typeof data?.code!=='string'||!/^[A-Z0-9]{8}$/.test(data.code))throw Error('Invalid code');
    code.textContent=data.code;detail.hidden=false;copy.disabled=false;button.setAttribute('aria-expanded','true');button.textContent='Invite';
   }catch{clear();button.textContent='Try Invite again';status.textContent='Could not load the invite. Try again.'}
   finally{button.disabled=false}
  };
  copy.onclick=async()=>{
   if(copying||detail.hidden||!code.textContent)return;
   copying=true;const current=code.textContent;
   try{
    await clipboard.writeText(current);
    if(!detail.hidden&&code.textContent===current){copy.textContent='Copied!';status.textContent='Join code copied.'}
   }catch{
    if(!detail.hidden&&code.textContent===current){const range=doc.createRange();range.selectNodeContents(code);const selected=selection();selected.removeAllRanges();selected.addRange(range);copy.textContent='Select & copy';status.textContent='Code selected. Use your device’s copy command.'}
   }finally{
    copying=false;delay(()=>{if(!detail.hidden&&code.textContent===current)copy.textContent='Copy join code'},1600)
   }
  };
 }
}
