import {client} from '../../config/ads.ts';

export function GET(){
  if(!client || process.env.PUBLISH_ADS_TXT!=='true') return new Response(null,{status:404});
  return new Response('google.com, '+client.slice(3)+', DIRECT, f08c47fec0942fa0\n',{
    headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=3600'},
  });
}
