import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const mock=process.argv.includes('--mock');
const base=process.env.TEST_PREVIEW || 'http://127.0.0.1:39199';
if(mock && process.env.TEST_PREVIEW) throw Error('Simulation réservée au serveur local');
const server=process.env.TEST_PREVIEW?null:spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','39199'],{windowsHide:true,stdio:'inherit'});
let browser;
try {
  if(server) await new Promise(r=>setTimeout(r,2000));
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
  for(const [width,colorScheme] of [[390,'dark'],[1366,'light']]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme});
    const p=await context.newPage();
    const errors=[],events=[],external=[];
    p.on('pageerror',err=>errors.push(err.message));
    await context.route('**/*',async r=>{
      const req=r.request(),url=new URL(req.url());
      if(mock && url.origin===base && url.pathname==='/inmobi-cmp.js')return r.fulfill({contentType:'application/javascript',body:
        "window.__tcfapi=(cmd,v,cb)=>{if(cmd==='addEventListener')window.consentCallback=cb;if(cmd==='displayConsentUi')window.renewed=true};"});
      if(url.origin===base) return req.method()==='GET'?r.continue():r.abort();
      external.push(url.hostname);
      if(!mock)return r.abort();
      if(url.hostname==='pagead2.googlesyndication.com')return r.fulfill({contentType:'application/javascript',body:'window.adsbygoogle=[];'});
      if(url.hostname==='gateway.umami.is'){
        if(req.method()==='POST') events.push(req.postDataJSON().payload);
        return r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type'},body:'{}'});
      }
      return r.abort();
    });
    p.setDefaultTimeout(16000);
    const get=path=>p.goto(base+path,{waitUntil:'networkidle',timeout:45000});
    const ads=await context.request.get(base+'/ads.txt');
    assert.equal(ads.status(),mock?200:404);
    if(mock)assert.equal((await ads.text()).trim(),'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0');
    await get('/materiel?private=hidden');
    assert.equal(await p.locator('.catalog article').count(),20);
    assert.equal(await p.locator('.sponsored-slot').count(),0);
    assert.equal(await p.locator('.offers a').count(),mock?2:0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await p.evaluate(()=>document.documentElement.classList.contains('dark')),colorScheme==='dark');
    if(mock){
      await p.waitForFunction(()=>window.consentCallback);
      assert.equal(events.length,0);
      assert.ok(!external.includes('pagead2.googlesyndication.com'));
      assert.deepEqual(await p.locator('.offers a').allTextContents(),['Voir l’offre · Happy Mining ↗','Voir l’offre · Mineshop ↗']);
      assert.equal(await p.locator('.offers a').first().getAttribute('rel'),'sponsored noopener noreferrer');
      if(await p.getByText(/Modifier mon choix/).count())await p.getByText(/Modifier mon choix/).click();
      await p.getByRole('button',{name:'Accepter',exact:true}).click();
      await p.evaluate(()=>{
        window.consentCallback({cmpStatus:'loaded',eventStatus:'useractioncomplete',tcString:'test',vendor:{consents:{755:true}},purpose:{consents:{1:true,2:true,3:true,4:true,7:true,9:true,10:true}}},true);
      });
      await p.waitForSelector('ins[data-requested]',{state:'attached'});
      await p.locator('.catalog article').first().scrollIntoViewIfNeeded();
      await p.waitForTimeout(1400);
      await p.locator('.offers a').first().evaluate(a=>{a.addEventListener('click',e=>e.preventDefault(),{once:true});a.click();});
      await p.waitForTimeout(400);
      assert.ok(events.some(e=>e.name==='machine_consultee'));
      assert.ok(!events.some(e=>e.name==='clic_affilie'));
      assert.ok(events.some(e=>!e.name&&e.url==='/materiel'));
      assert.doesNotMatch(JSON.stringify(events),/hidden|private|invalid|price|kwh/);
      await p.getByText('Gérer mes consentements').click();
      assert.equal(await p.evaluate(()=>window.renewed),true);
      await Promise.all([p.waitForNavigation(),p.evaluate(()=>window.consentCallback({cmpStatus:'loaded',eventStatus:'useractioncomplete'},true))]);
      assert.equal(await p.locator('.sponsored-slot').count(),0);
    }
    await get('/?coin=BTC&asic=antminer-s21-xp');
    await p.waitForSelector('#calcul select');
    assert.equal(await p.locator('#calcul .offers a').count(),mock?2:0);
    if(mock){
      if(await p.getByText(/Modifier mon choix/).count())await p.getByText(/Modifier mon choix/).click();
      await p.getByRole('button',{name:'Accepter',exact:true}).click();
      await p.locator('#calcul select').filter({has:p.locator('option[value="antminer-s21"]')}).selectOption('antminer-s21');
      await p.waitForTimeout(1400);
      assert.equal(await p.locator('#calcul .offers').count(),0);
      assert.equal(events.filter(e=>e.name==='simulation'&&e.data.machine==='antminer-s21').length,1);
    }else{
      assert.equal(await p.locator('.offers,.sponsored-slot').count(),0);
      assert.deepEqual(external.filter(h=>/umami|inmobi|googlesyndication|doubleclick/.test(h)),[]);
    }
    assert.deepEqual(errors,[]);
    console.log(width,colorScheme,'OK',mock?'simulated':'off');
    await context.close();
  }
}finally{await browser?.close();server?.kill();}
