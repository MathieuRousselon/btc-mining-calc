import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const base=process.env.TEST_PREVIEW||'http://127.0.0.1:39198';
const live=process.env.TEST_UMAMI==='1';
if(live)assert.equal(base,'https://monetisation--hashuneo.netlify.app');
const server=process.env.TEST_PREVIEW?null:spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','39198'],{stdio:'inherit',windowsHide:true});
let browser;
try{
  if(server)await new Promise(r=>setTimeout(r,2000));
  browser=await chromium.launch({channel:'chrome',headless:!live});
  for(const [width,colorScheme] of [[390,'dark'],[1366,'light']]){
    const context=await browser.newContext({viewport:{width,height:860},colorScheme,locale:'fr-FR'});
    const p=await context.newPage();
    const packets=[],feedback=[],errors=[],received=[],bad=[];
    p.setDefaultTimeout(18000);
    p.on('pageerror',err=>errors.push(err.message));
    const endpoint='https://gateway.umami.is/api/send';
    const real=live && width===1366;
    let fakeForm=false;
    p.on('response',async r=>{
      if(r.url()===endpoint && r.request().method()==='POST' && real){
        const body=await r.json().catch(()=>({}));
        received.push({status:r.status(),session:!!body.sessionId,visit:!!body.visitId,keys:Object.keys(body)});
      }
    });
    await context.route('**/*',async r=>{
      const req=r.request();
      if(req.url()===endpoint && req.method()==='POST'){
        const {payload}=req.postDataJSON();
        packets.push(payload);
        const invalid=req.headers().referer||req.headers().cookie||JSON.stringify(payload).match(/PRIVATE|12347|SECRET|COINTEST|wallet|hw=|kwh=|budget|[?#]/i);
        if(invalid){bad.push('private');return r.abort();}
        if(real&&!fakeForm)return r.continue();
        return r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*'},json:{mock:true}});
      }
      if(req.url()===base+'/api/feedback' && req.method()==='POST'){
        feedback.push(req.postDataJSON());return r.fulfill({status:204});
      }
      if(req.url().startsWith(base+'/'))return r.continue();
      if(req.url()===endpoint && req.method()==='OPTIONS')return r.continue();
      bad.push(new URL(req.url()).hostname);return r.abort();
    });
    const pause=ms=>p.waitForTimeout(ms);
    const home='/?coin=BTC&asic=antminer-s21-xp&hw=12347&kwh=0.1789&wallet=PRIVATE';
    const visit=async path=>{await p.goto(base+path,{waitUntil:'networkidle',timeout:45000});};
    const button=name=>p.getByRole('button',{name,exact:true});
    const vote=p.locator('.usefulness');
    const change=async id=>p.locator('#calcul select').filter({has:p.locator('option[value="antminer-s21"]')}).selectOption(id);
    await visit(home);
    assert.equal(await p.locator('script[src*="umami"],.offers,.sponsored-slot').count(),0);
    assert.equal(packets.length,0);
    await button('Refuser ou retirer').click();
    await visit(home);
    await vote.getByText('Non',{exact:true}).click();
    await vote.locator('textarea').fill('Tarif 12347');
    await button('Envoyer mon avis').click();
    assert.equal(feedback.length,0);
    await vote.locator('textarea').fill('Détails peu clairs');
    await button('Envoyer mon avis').click();
    await vote.locator('[role=status]').waitFor();
    assert.deepEqual(feedback,[{topic:'Simulation',useful:false,message:'Détails peu clairs'}]);
    await visit(home);
    await vote.locator('[role=status]').waitFor();
    await change('antminer-s21');
    await vote.getByText('Oui',{exact:true}).click();
    await vote.locator('[role=status]').waitFor();
    // Rétablir également le budget personnalisé, que le sélecteur de modèle réinitialise.
    await visit(home);
    await vote.locator('[role=status]').waitFor();
    assert.equal(feedback.length,2);
    assert.equal(packets.length,0);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await p.getByText(/Modifier mon choix/).click();
    await button('Accepter').click();
    await change('antminer-s21');
    await pause(1800);
    assert.equal(packets.filter(x=>x.name==='simulation'&&x.data.crypto==='BTC').length,1);
    assert.equal(packets.filter(x=>!x.name).length,1);
    await visit('/materiel?private=SECRET');
    await p.locator('article[data-machine]').first().scrollIntoViewIfNeeded();
    await pause(1700);
    assert.ok(packets.some(x=>x.name==='machine_consultee'));
    await visit('/outils?tab=chaleur&kwh=0.1789');
    await p.locator('main input').first().focus();
    await p.locator('main input').first().dispatchEvent('change');
    await pause(2000);
    assert.ok(packets.some(x=>x.name==='outil_utilise'&&x.data.outil==='chaleur'));
    if(real){
      console.log('Umami responses',received);
      assert.equal(received.length,packets.length);
      assert.ok(received.every(r=>r.status===200 && r.session && r.visit));
    }
    fakeForm=true;
    await p.locator('footer .suggest').click();
    await p.selectOption('[name=topic]','Demande de pool');
    await p.selectOption('[name=mode]','Solo');
    for(const [k,v] of [['coin','COINTEST'],['power','1.2'],['hardware','Bitaxe']])await p.fill('[name='+k+']',v);
    await p.click('dialog form button');
    await p.waitForSelector('dialog [role=status]');
    await p.click('dialog button');await pause(300);
    assert.equal(packets.filter(x=>x.name==='demande_pool'&&!x.data).length,1);
    await p.getByText(/Modifier mon choix/).click();
    await button('Refuser ou retirer').click();
    const total=packets.length;
    await visit(home);await change('antminer-s21');await pause(1300);
    assert.equal(packets.length,total);
    assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
    console.log(width,colorScheme,'consent, vote, simulation, catalogue, outil, demande simulée, retrait OK',total);
    await context.close();
  }
}finally{await browser?.close();server?.kill();}
