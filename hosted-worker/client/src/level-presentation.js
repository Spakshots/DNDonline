// Celebrate actual increases only; reductions are immediate and quiet.
export function levelPresentation(from,to,name=''){
 if(!Number.isInteger(from)||!Number.isInteger(to)||to<=from||from<1||to>20)return null;
 const delta=to-from,earned=delta>1?'+'+delta+' levels earned':'';
 return {number:String(to),title:'Level up!',detail:[name,earned].filter(Boolean).join(' · '),sound:'level-up'};
}
