const website = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();
export const analyticsReady = !!website && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(website);
const key = 'hashuneo-audience-v1';
export function permitted() {
  try {
    return analyticsReady && navigator.doNotTrack !== '1' &&
      !(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl &&
      Number(localStorage.getItem(key)) > Date.now();
  } catch { return false; }
}

export function chooseAnalytics(allow: boolean) {
  try {
    if (allow) localStorage.setItem(key,String(Date.now()+180*86400000));
    else localStorage.removeItem(key);
  } catch { return false; }
  return permitted();
}

type Event = 'simulation' | 'machine_consultee' | 'clic_affilie';
// Ni identifiant personnel, ni URL complète, ni valeur saisie dans le simulateur.
export function measure(name?: Event, data?: {machine:string;merchant?:string}) {
  if (!permitted()) return;
  const {pathname,hostname} = location;
  if (!/^\/(?:carte|materiel|outils|solo|securite|mentions-legales|sources|api-docs|pays\/[a-z]{2})?$/.test(pathname)) return;
  const url = pathname.startsWith('/pays/') ? '/pays' : pathname;
  void fetch('https://gateway.umami.is/api/send',{
    method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true,
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({type:'event',payload:{website,hostname,url,name,data}})
  }).catch(()=>{ /* Une mesure bloquée ne doit jamais interrompre le simulateur. */ });
}
