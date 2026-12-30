// Barème Netlify Free consulté le 29 décembre 2026. Go décimaux.
export function estimate(visits, {deploys=2, requests=40, megabytes=0.65, gbSeconds=0.4}={}) {
  const credits = 15*deploys + visits*(requests*2/10000 + megabytes*20/1000 + gbSeconds*10/3600);
  return Math.round(credits*100)/100;
}
