import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright-core';
import models from '../src/data/asics.json' with {type:'json'};

const base='http://127.0.0.1:39147';
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','39147'],{windowsHide:true,stdio:'inherit'});
let browser;
try{
  await new Promise(resolve=>setTimeout(resolve,2000));
  assert.equal(server.exitCode,null);
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
  const p=await browser.newPage({locale:'fr-FR'});
  p.setDefaultTimeout(7500);
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.lastCopy=text;}}}));
  // Données fixes de test. Aucune hypothèse de disponibilité ou de cours externe.
  const values=n=>Object.fromEntries(models.map(m=>[m.coin,n]));
  const net={
    prices:values(1),difficulties:{...values(1e12),BTC:125e12},difficulty:125e12,
    blockRewards:{...values(1),BTC:3.125},blockReward:3.125,networkHashrates:{ALPH:5e15},
    dogePriceUSD:.06,dogeDifficulty:3e7,blockHeight:980000,networkHashrateEH:900,
    difficultyChangePercent:0,remainingBlocks:0,updatedAt:'test',liveStatus:values(false)
  };
  const rate=3010.75177217/3214;
  let unavailable=false;
  let price=48613;
  let requests=0;
  await p.route('**/api/network',route=>{
    requests++;
    if(unavailable)return route.fulfill({status:503});
    const stamp=Date.now();
    return route.fulfill({json:{...net,btcPriceUSD:price,btcPriceEUR:price*rate,
      prices:{...net.prices,BTC:price},quoteTimes:{...net.quoteTimes,BTC:stamp},sampledAt:stamp,
      liveStatus:{...net.liveStatus,BTC:true},btcSource:'mempool.space'}});
  });
  const posts=[];
  await p.route('**/api/feedback',r=>{posts.push(r.request().postDataJSON());return r.fulfill({status:204});});
  const l=x=>p.locator(x);
  const goto=async x=>{
    await p.goto(base+x);
    await p.waitForSelector('.switch:enabled');
    await p.waitForTimeout(100);
  };
  const clean=x=>x.replace(/\s/g,'');
  const input=async x=>clean(await l(x).inputValue());
  const byText=s=>p.getByText(s,{exact:true}).first();
  const copy=async s=>{await byText(s).click();return p.evaluate(()=>window.lastCopy);};
  const width=async w=>p.setViewportSize({width:w,height:850});
  await width(360);
  await goto('/solo');
  const years=()=>p.getByText('Temps moyen statistique').locator('..').locator('div').last().innerText();
  const odds=()=>l('main .grid-cols-2').last().innerText();
  const watts='input[type=number][min="0"][step=any]';
  for(const [index,w,c] of [[0,17,'2,66'],[1,69.5,'10,86'],[2,140,'21,89'],[3,3500,'547,14'],[0,17,'2,66']]){
    await l('main button[aria-pressed]').nth(index).click();
    assert.equal(await input(watts),String(w));
    assert.ok(clean(await p.innerText('main')).includes(c+'$'),c);
    assert.match(await years(),/^[\d\s,]+ ans?$/);
    const before=[await years(),await odds()];
    await p.click('.switch');
    assert.deepEqual([await years(),await odds()],before);
    await p.click('.switch');
  }
  await p.fill(watts,'200');
  assert.ok(await p.getByText(/Profil personnalisé/).isVisible());
  await l('main button[aria-pressed]').first().click();
  assert.equal(await input(watts),'17');
  console.log('Solo OK · profils, durée, devise, personnalisation');
  await goto('/');
  const budget='[aria-label^="Budget par"]';
  const power='[aria-label^="Prix de l"]';
  const result=()=>p.innerText('.net output');
  const original=await result();
  assert.match(await p.innerText('.net'),/Perte mensuelle estimée/);
  await p.click('.switch');
  assert.equal(await input(budget),'3010,75');
  assert.equal(await input(power),'0,20047');
  await p.focus(budget);await p.keyboard.press('Tab');
  await p.click('.switch');
  assert.equal(await input(budget),'3214,00');
  assert.equal(await input(power),'0,214');
  assert.equal(await result(),original);
  await byText('Détails du calcul').click();
  assert.match(await p.innerText('.summary'),/Année 1 après achat/);
  const saved=await copy('Copier le relevé daté');
  const record=JSON.parse(saved.slice(saved.indexOf('{')));
  assert.equal(record.network.prices.BTC,price);
  assert.equal(record.customKwhPrice,.214);
  assert.equal(record.options.customHardwarePriceUSD,3214);
  assert.equal(record.result.netProfitAfter1YearUSD,record.result.yearlyProfitUSD-3214);
  assert.match(saved,/Simulation du \d{4}-\d\d-\d\dT/);
  await p.fill(budget,'-500');assert.equal(await l('.net').count(),0);
  await p.fill(budget,'3214');
  await p.fill(power,'0,001');assert.match(await p.innerText('.net'),/Solde mensuel hors achat/);
  await p.fill(power,'0,214');
  await byText('Paramètres avancés').click();
  await p.fill('[aria-label^="Frais de pool"]','110');assert.equal(await l('.net').count(),0);
  await p.fill('[aria-label^="Frais de pool"]','1.5');
  await p.fill('[aria-label^=Quantité]','2');
  await p.keyboard.press('Tab');
  assert.ok(clean(await p.innerText('.stats')).includes('1139,62'));
  const link=new URL(await copy('Partager mes paramètres'));
  assert.equal(link.searchParams.get('qty'),'2');
  assert.equal(link.searchParams.get('hw'),'3214');
  assert.equal(link.searchParams.has('diff'),false);
  const old=await result();
  price=48246;
  await goto(link.pathname+link.search);
  assert.equal(await input('[aria-label^=Quantité]'),'2');
  assert.notEqual(await result(),old);
  const quote=await p.innerText('.quote');
  const count=requests;
  await byText('Comparer les pays').click();
  await p.waitForSelector('.ranking');
  assert.equal(await p.innerText('.quote'),quote);
  assert.equal(requests,count);
  assert.equal(await l('.ranking').count(),10);
  await byText('Voir tous les pays').click();
  assert.equal(await l('.ranking').count(),175);
  await byText('Voir les 10 premiers').click();
  for(const filter of await l('.filters input[type=checkbox]').all()){await filter.check();await filter.uncheck();}
  await p.fill('input[type=search]','france');assert.equal(await l('.ranking').count(),1);
  await p.waitForSelector('path.cursor-pointer');
  await l('path.cursor-pointer').first().dispatchEvent('mouseenter');
  await l('path.cursor-pointer').first().dispatchEvent('click');
  await l('.ranking').first().click();
  await p.waitForSelector('a[href*="#calcul"]');
  assert.match(await p.innerText('main'),/scénario résidentiel/);
  await byText('Reprendre cette simulation').click();
  await p.waitForSelector('.net');
  await p.waitForTimeout(200);
  assert.equal(await input('[aria-label^=Quantité]'),'2');
  const refresh=async()=>{
    const r=p.waitForResponse('**/api/network');
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await r;await p.waitForTimeout(160);
  };
  unavailable=true;
  const last=await result();
  await refresh();
  assert.match(await p.innerText('.quote'),/En cache.*mempool.space.*\d\d\/\d\d/);
  assert.equal(await result(),last);
  unavailable=false;price=51000;await refresh();
  assert.notEqual(await result(),last);
  assert.match(clean(await p.innerText('.quote')),/51000/);
  console.log('Accueil, carte, fiche, calcul, partage et panne réseau OK');
  await goto('/materiel');
  const filters=l('.filters input[type=number]');
  await filters.first().fill('100');assert.equal(await l('article').count(),3);
  await filters.first().fill('');
  await filters.last().fill('50');assert.ok(await l('article').count()<20);
  await filters.last().fill('');
  for(const select of await l('.filters select').all()){await select.selectOption({index:1});assert.ok(await l('article').count()<20);await select.selectOption({index:0});}
  for(let i=0;i<4;i++)await l('article input').nth(i).check();
  assert.equal(await l('table th button').count(),4);
  assert.ok(await l('article input').nth(4).isDisabled());
  await l('table th button').first().click();assert.equal(await l('table th button').count(),3);
  const hrefs=await l('article .action').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('href')));
  assert.equal(hrefs.length,20);
  await p.fill('[type=search]','gamma');assert.equal(await l('article').count(),1);
  for(const [i,m] of models.entries()){
    await goto(hrefs[i]);
    await p.waitForFunction(id=>document.querySelectorAll('main select')[2]?.value===id,m.id);
    assert.equal(await l('main select').first().inputValue(),m.coin);
    assert.equal(Number((await input(budget)).replace(',','.')),m.priceUSD);
    assert.match(await result(),/\d/);
    assert.doesNotMatch(await p.innerText('main'),/NaN|Infinity|undefined/);
  }
  console.log('20 fiches → simulateur, 9 monnaies et filtres OK');

  await width(1366);
  await goto('/outils');
  await l('[aria-label^="Durée en mois"]').fill('60');
  await p.getByLabel(/Cours BTC fin/).fill('90000');
  await l('main select').first().selectOption('30');
  await l('main input[type=checkbox]').first().uncheck();
  await p.getByRole('button',{name:/Copier le lien/}).click();
  const frozen=new URL(await p.evaluate(()=>window.lastCopy));
  assert.equal(frozen.searchParams.get('end'),'90000');
  price=47000;
  await goto(frozen.pathname+frozen.search);
  assert.equal(await input('[aria-label^="Durée en mois"]'),'60');
  assert.equal(clean(await p.getByLabel(/Cours BTC fin/).inputValue()),'90000,00');
  assert.equal(clean(await p.getByLabel(/Cours BTC départ/).inputValue()),'51000,00');
  assert.equal(await l('main select').first().inputValue(),'30');
  assert.equal(await l('main input[type=checkbox]').first().isChecked(),false);
  await goto('/outils?v=1');
  assert.match(await p.innerText('main'),/incomplet/);
  await l('.tabs a').nth(1).click();
  await p.waitForSelector('main section button');
  const modes=l('main section button');
  assert.equal(await modes.count(),4);
  for(let i=0;i<4;i++){
    await modes.nth(i).click();
    const text=await modes.nth(i).innerText();
    if(text.includes('Tempo')){
      const inputs=l('main input[type=text]');
      assert.equal(await inputs.count(),6);
      for(const field of await inputs.all())await field.fill('0,20');
    }
    const boxes=l('main input[type=checkbox]');
    if(await boxes.count()){
      await boxes.first().check();
      if(await boxes.count()>1)await boxes.nth(1).click();
      await boxes.first().uncheck();
    }
    assert.match(await p.innerText('main'),/Facture estimée/i);
    await l('main input[type=number]').first().fill('-1');
    assert.ok(await p.isVisible('main [role=alert]'));
    await l('main input[type=number]').first().fill('800');
  }
  await l('.tabs a').nth(2).click();
  await p.waitForSelector('main output');
  await p.fill('main input[type=text]','0,17');
  assert.match(clean(await p.innerText('main output')),/596,09/);
  await l('.tabs a').nth(3).click();
  await p.waitForSelector('details[open]');
  await l('.fold input[type=checkbox]').first().check();
  await p.fill('[aria-label^="Coût du chauffage"]','0,12');
  assert.match(await p.innerText('.stats'),/Chaleur valorisée/);
  await byText('Contrats EDF et surplus solaire').click();
  await byText('Appliquer ce tarif et ces horaires').click();
  assert.equal(await input('[aria-label^="Fonctionnement"]'),'8');
  await p.getByLabel('Mode de minage').selectOption('solo');
  assert.match(await p.innerText('.summary'),/Sans bloc/);
  await p.getByLabel('Mode de minage').selectOption('zero');
  await p.getByLabel('Profil électrique').selectOption('industrial');
  assert.equal(await input(power),'0,14');
  await goto('/securite');
  assert.equal(await l('main select').count(),5);
  for(const field of await l('main select').all())await field.selectOption('yes');
  assert.match(clean(await p.innerText('main')),/100\/100/);
  await byText('Réinitialiser').click();assert.match(clean(await p.innerText('main')),/Progression0\/5/);
  console.log('DCA figé, 4 contrats, chaleur, paramètres avancés et sécurité OK');
  await width(390);
  await p.click('#menu');
  await p.keyboard.press('Escape');
  assert.equal(await l('#menu').getAttribute('aria-expanded'),'false');
  for(const topic of ['Avis','Suggestion','Bug','Erreur de calcul','Demande de pool','Demande de pool']){
    await p.click('.suggest');
    await p.selectOption('[name=topic]',topic);
    if(topic==='Demande de pool'){
      await p.selectOption('[name=mode]',posts.length===4?'Solo':'Partagée');
      for(const [k,v] of [['coin','BTC'],['power','1.2'],['hardware','Bitaxe']])await p.fill('[name='+k+']',v);
    }else{
      if(topic==='Avis')await p.selectOption('[name=rating]','5');
      await p.fill('dialog textarea','Message de test local');
    }
    await p.click('dialog form button');
    await p.waitForSelector('dialog [role=status]');
    await p.click('dialog button');
  }
  assert.equal(posts.length,6);
  assert.deepEqual(posts.slice(-2).map(x=>x.mode),['Solo','Partagée']);
  console.log('Menu clavier et formulaires simulés OK');
  await goto('/mentions-legales#contact');
  assert.equal(await l('#contact').count(),1);
  assert.equal((await fetch(base+'/pools',{redirect:'manual'})).status,307);
  assert.equal((await fetch(base+'/api/pools')).status,404);
  assert.equal(await l('a[href="/pools"]').count(),0);

  await goto('/');
  await p.click('button[aria-label="Mode sombre"]');
  await p.click('.switch');
  await goto('/carte');
  assert.equal(await p.innerText('.switch'),'EUR');
  assert.equal(await p.getAttribute('html','class'),'dark');
  await l('.filters select').first().selectOption('RVN');
  assert.match(await p.innerText('.quote'),/Estimation sans cours daté/);
  await l('.filters select').first().selectOption('BTC');
  await p.click('button[aria-label="Mode clair"]');
  await p.click('.switch');
  await p.click('#menu');
  await p.click('#mainnav a[href="/"]');
  await p.waitForSelector('.net');
  await byText('Paramètres avancés').click();
  for(const id of [...new Set(models.map(m=>m.coin))]){
    await l('main select').first().selectOption(id);
    assert.match(await p.innerText('.quote'),new RegExp(id));
    assert.match(await result(),/\d/);
  }
  await l('main select').first().selectOption('BTC');
  await p.getByLabel('Mode de minage').selectOption('standard');
  await p.fill('[aria-label^="Fonctionnement"]','8');
  await byText('Détails du calcul').click();
  await p.locator('.summary a[href^="/outils"]').last().click();
  await p.waitForURL('**/outils?hw=*');
  assert.equal(Number(new URL(p.url()).searchParams.get('watts')),1215);
  console.log('Thème, devise, bascule des 9 actifs et transfert DCA OK');
  assert.deepEqual(errors,[]);
}finally{await browser?.close();server.kill();}
