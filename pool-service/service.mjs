import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {cycle} from './registry.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
if(process.argv.includes('--once')) await cycle();
else {
  createServer(async (req,res)=>{
    if(req.url!=='/registry.json'||req.method!=='GET') return res.writeHead(404).end();
    try {
      const data=await readFile('registry.json');
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(data);
    } catch {res.writeHead(503).end();}
  }).listen(9350,'127.0.0.1');
  for (;;) {
    try {await cycle();} catch {console.error('Cycle indisponible');}
    await delay(300000);
  }
}
