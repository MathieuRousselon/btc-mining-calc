import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const standalone=process.argv.includes('--standalone');
const host='127.0.0.1';
const port=standalone?'39222':'39223';
const base='http://'+host+':'+port;
const server=spawn(process.execPath,standalone?['.next/standalone/server.js']:['node_modules/next/dist/bin/next','start','-H',host,'-p',port],{
  windowsHide:true,stdio:'inherit',env:{...process.env,PORT:port,HOSTNAME:host,ENABLE_POOLS:'true',WAITLIST_WEBHOOK_URL:''}
});
try {
  for(let i=0;i<80;i++){
    try { if((await fetch(base+'/robots.txt')).ok)break; } catch {}
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  for(const [path,status,method] of [['/',200],['/api/pools',404],['/api/pools',410,'POST'],['/api/feedback',503],['/api/telemetry',410],['/api/waitlist',410],['/api/maintenance',200],['/mentions-legales',200],['/sitemap.xml',200],['/robots.txt',200],['/api/network',200],['/api/v1/rates?country=FR',200],['/api/v1/rates?country=DE',200]]){
    const res=await fetch(base+path,{method,signal:AbortSignal.timeout(25000)});
    console.log(path,res.status,res.headers.get('cache-control'));
    const body=await res.text();
    if(path==='/api/network' && res.status===503){assert.match(res.headers.get('cache-control'),/no-store/);continue;}
    assert.equal(res.status,status,path);
    if(path==='/') {
      assert.match(body,/Hashuneo/);
      if(!standalone)assert.equal(res.headers.get('x-robots-tag'),'noindex');
    }
    if(path==='/mentions-legales') {
      assert.doesNotMatch(body,/Vercel Web Analytics/);
      assert.match(body,standalone?/Test VPS/:/Netlify/);
    }
    if(path==='/sitemap.xml'){
      const origin = standalone ? 'https://docker-check.invalid' : process.env.DEPLOY_PRIME_URL;
      assert.ok(origin);
      const urls = Array.from(body.matchAll(/<loc>(.*?)<\/loc>/g), m=>new URL(m[1]));
      assert.ok(urls.length>175 && urls.every(url=>url.origin===origin));
      assert.doesNotMatch(body,/vercel\.app|\/pools|hashuneo\.com/);
    }
    if(path.includes('country=')){
      const data=JSON.parse(body);
      assert.equal(data.country.code.toUpperCase(),path.slice(-2));
      if(data.market.isLive)assert.equal(res.headers.get('netlify-vary'),'query=country');
      else assert.match(res.headers.get('cache-control'),/no-store/);
    }
    if(path==='/api/network')assert.match(res.headers.get('netlify-cdn-cache-control'),/durable, s-maxage=60/);
  }
  if(!standalone)assert.equal((await fetch(base+'/api/maintenance',{method:'POST'})).status,405);
}finally{server.kill();}
