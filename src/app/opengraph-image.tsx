import { ImageResponse } from 'next/og';
import { SITE_CONFIG } from '@/config/brand';

export const alt = SITE_CONFIG.name + ' · Simulateur de rentabilité du minage';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Preview(){
  return new ImageResponse(
    <div style={{display:'flex',flexDirection:'column',width:'100%',height:'100%',background:'#101a30',color:'#ffffff',padding:76,justifyContent:'space-between'}}>
      <div style={{display:'flex',color:'#ffbe39',fontSize:46,fontWeight:700}}>{SITE_CONFIG.shortName}</div>
      <div style={{display:'flex',fontSize:84,fontWeight:700,letterSpacing:-3,lineHeight:1.08}}>Combien coûte vraiment le minage de Bitcoin ?</div>
      <div style={{display:'flex',fontSize:32,color:'#d0d9e8'}}>Électricité · Matériel · Frais de pool · Minage solo</div>
    </div>, size);
}
