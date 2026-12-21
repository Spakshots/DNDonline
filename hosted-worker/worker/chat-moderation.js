// Local, server-side high-confidence matching for targeted game-chat abuse.
// Ordinary identity words and unrelated substrings are not treated as slurs.
const leet={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s'};
const normalize=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f\u200b-\u200d\ufeff]/g,'').toLowerCase().replace(/[013457@$]/g,m=>leet[m]);
const terms=['nigger','nigga','niggar','niggas','nigguh','niggr','niger','niggrs','chink','chnk','chinks','beaner','beaners','kike','kikes','spic','spick','spics','wetback','wetbacks','gook','gooks','raghead','ragheads','faggot','fag','fags','retard','retards'];
// Do not classify country names, ordinary identity nouns or food words by substring.
const bounded=term=>new RegExp('(?:^|[^a-z])'+term.split('').map(ch=>ch+'{1,3}').join('[^a-z]{0,2}')+'(?:$|[^a-z])','i');
const abusive=terms.filter(t=>t!=='niger').map(bounded);
const contextual=/(?:^|[^a-z])(?:dirty|stupid|filthy|fucking|dumb|disgusting|hate|kill)\s+(?:(?:all|the|you|those)\s+)?(?:jews?|crackers?|coons?|niger)(?:$|[^a-z])/i;
export function abusiveChat(value){
 const s=normalize(value);
 return abusive.some(re=>re.test(s))||contextual.test(s)||/^\W*cr+a+c+k+e+r+\W*$/.test(s)||/(?:^|[^a-z])(?:you|ur|youre|you're)\s+(?:are\s+|a\s+)?cr+a+c+k+e+r+(?:$|[^a-z])/.test(s);
}
const casual=['fuck','fucking','fucker','shit','shitty','bullshit','bitch','bastard','asshole','damn','motherfucker'].map(bounded);
export function profaneChat(value){const s=normalize(value);return casual.some(re=>re.test(s))}
export const TAX_DURATION_MS=20*60*1000;
export function applyConductTax(p,now=Date.now()){const until=now+TAX_DURATION_MS;p.bigotTaxUntil=Math.max(Number(p.bigotTaxUntil)||0,until);return p.bigotTaxUntil}
