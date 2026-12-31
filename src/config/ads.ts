const publisher=process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim();
const slot=(id?:string)=>id && /^\d{10}$/.test(id) ? id : null;
export const slots={
  '/':slot(process.env.NEXT_PUBLIC_ADSENSE_SIMULATOR),
  '/materiel':slot(process.env.NEXT_PUBLIC_ADSENSE_CATALOG),
};
export const client=publisher && /^ca-pub-\d{16}$/.test(publisher) ? publisher : null;
export const adsReady=!!(process.env.NEXT_PUBLIC_ADSENSE_APPROVED==='true' && client &&
  process.env.NEXT_PUBLIC_INMOBI_READY==='true' &&
  Object.values(slots).some(Boolean));

export type Consent={
  listenerId?: number; cmpStatus?: string; eventStatus?: string; tcString?: string;
  vendor?: {consents?:Record<number,boolean>;legitimateInterests?:Record<number,boolean>};
  purpose?: {consents?:Record<number,boolean>;legitimateInterests?:Record<number,boolean>};
};
export function allowGoogle(tc: Consent | undefined) {
  if(!tc || tc.cmpStatus!=='loaded' || !tc.tcString ||
    !['tcloaded','useractioncomplete'].includes(tc.eventStatus??'')) return false;
  return tc.vendor?.consents?.[755]===true &&
    [1,3,4].every(n=>tc.purpose?.consents?.[n]===true) &&
    [2,7,9,10].every(n=>tc.purpose?.consents?.[n]===true ||
      (tc.vendor?.legitimateInterests?.[755]===true && tc.purpose?.legitimateInterests?.[n]===true));
}
