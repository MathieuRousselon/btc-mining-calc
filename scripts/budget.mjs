import {estimate} from './credits.mjs';
console.table([1000,5000,10000,15000,20000].map(visites=>({
  visites, standard:estimate(visites), lourd:estimate(visites,{megabytes:1.5, requests:100, gbSeconds:2})
})));
