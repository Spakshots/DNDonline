// Keep a single visible record for a game event that can be revised.
// Player messages and independent rolls still append as separate entries.
export function appendTownLog(container,text,system=false,key=null,doc=document){
 if(!container)return null;
 const following=container.scrollHeight-container.clientHeight-container.scrollTop<=24;
 const id=typeof key==='string'&&key.length>0?key:null;
 let row=id?[...container.children].find(el=>el.dataset.logKey===id):null;
 if(!row){row=doc.createElement('div');if(id)row.dataset.logKey=id;container.append(row)}
 row.textContent=text;row.className=system?'system':'';
 while(container.children.length>50)container.firstChild.remove();
 // Do not drag the log away from someone reading an older message.
 if(following)container.scrollTop=container.scrollHeight;
 return row;
}
