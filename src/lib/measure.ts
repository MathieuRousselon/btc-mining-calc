import machines from '../data/asics.json' with {type:'json'};

const website = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
export const analyticsReady = !!website && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(website);
const key = 'hashuneo-audience-v2';
let blocked=false;
export function choice(): 'yes'|'no'|'ask' {
  try {
    if(!analyticsReady || blocked || navigator.doNotTrack==='1' ||
       (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl) return 'no';
    const until=Number(localStorage.getItem(key));
    if(!Number.isFinite(until) || Math.abs(until)<=Date.now())return 'ask';
    return until>0?'yes':'no';
  }catch{return 'no';}
}
export const permitted=()=>choice()==='yes';
export function chooseAnalytics(allow: boolean) {
  blocked=!allow;
  try {
    localStorage.setItem(key,String((allow?1:-1)*(Date.now()+180*86400000)));
  } catch {blocked=true;}
  if(typeof window!=='undefined') window.dispatchEvent(new Event('audience-choice'));
  return permitted();
}

// Ne jamais reprendre l'URL de provenance brute, même sans sa chaîne de requête.
const sources=['google.com','google.fr','bing.com','duckduckgo.com','search.yahoo.com',
  'reddit.com','redd.it','x.com','t.co','twitter.com','youtube.com','facebook.com',
  'instagram.com','linkedin.com','discord.com','chatgpt.com','github.com'];
export function safeSource(raw:string) {
  try{
    const url=new URL(raw);
    if(!['https:','http:'].includes(url.protocol))return;
    const match=sources.find(s=>url.hostname===s || url.hostname.endsWith('.'+s));
    if(match)return 'https://'+match+'/';
  }catch{/* Accès direct ou origine masquée */}
}
const tools=['dca','chaleur','france','avance','solo','carte','materiel','simulateur'];
type Event = 'simulation'|'machine_consultee'|'outil_utilise'|'demande_pool'|'clic_affilie';
type Detail={machine?:string;merchant?:string;outil?:string};
export function measure(name?:Event,detail?:Detail){
  if(!permitted())return;
  const {pathname,hostname}=location;
  if(!/^\/(?:carte|materiel|outils|solo|securite|mentions-legales|sources|api-docs|pays\/[a-z]{2})?$/.test(pathname))return;
  const url=pathname.startsWith('/pays/')?'/pays':pathname;
  let data:Record<string,string>|undefined;
  if(name==='outil_utilise'){
    if(!detail?.outil || !tools.includes(detail.outil))return;
    data={outil:detail.outil};
  }else if(name==='simulation'||name==='machine_consultee'||name==='clic_affilie'){
    const model=machines.find(m=>m.id===detail?.machine);
    if(!model)return;
    data={machine:model.id,crypto:model.coin};
    if(name==='clic_affilie')return; // Aucune affiliation active
  }else if(name!==undefined && name!=='demande_pool')return;
  const referrer=!name && typeof document!=='undefined'?safeSource(document.referrer):undefined;
  const tag=hostname.endsWith('--hashuneo.netlify.app')?'preview':undefined;
  const payload={website,hostname,url,referrer,name,data,tag};
  void fetch('https://gateway.umami.is/api/send',{
    method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
    headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'event',payload})
  }).catch(()=>{ /* La mesure ne bloque jamais le calcul. */ });
}
