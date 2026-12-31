import machines from '../src/data/asics.json' with {type:'json'};

for (const {id,manufacturer,name,coin,hashrate,powerWatts} of machines) {
  console.log(JSON.stringify({id,manufacturer,name,coin,hashrate,powerWatts}));
}
