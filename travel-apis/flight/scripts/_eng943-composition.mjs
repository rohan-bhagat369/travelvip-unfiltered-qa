import { search, codeOf, nameOf, cityOf, countryOf, SERVICES } from './lib-eng943-compare.mjs';
import fs from 'fs';
const RAIL=/railway|railroad|rail\s+station|train\s+station|bus\s+station|bahnhof|\bhbf\b|\brail\b/i;
const CL=/\bclosed\b|\bformer(ly)?\b|abandoned|decommission|disused|defunct/i;
const HID=/^(syria|israel|lebanon)$/i;
async function crawl(env,partner,svc){const m=new Map();for(let p=0;p<40;p++){const r=await search(env,partner,svc,'',p,500);if(!r.hits.length)break;let f=0;for(const h of r.hits){const c=codeOf(h);if(c&&!m.has(c)){m.set(c,h);f++}}if(!f)break}return m}
const out={};
for(const partner of ['smt','tvs']) for(const svc of Object.keys(SERVICES)) for(const env of ['beta','canary']){
  const m=await crawl(env,partner,svc); const v=[...m.values()];
  const k=`${partner}|${svc}|${env}`;
  out[k]={total:v.length,india:v.filter(h=>/^india$/i.test(countryOf(h))).length,rail:v.filter(h=>RAIL.test(nameOf(h))).length,closed:v.filter(h=>CL.test(nameOf(h)+' '+cityOf(h))).length,hidCountries:v.filter(h=>HID.test(countryOf(h))).length,countries:new Set(v.map(countryOf)).size,
   sample_rail:v.filter(h=>RAIL.test(nameOf(h))).slice(0,3).map(h=>codeOf(h)+':'+nameOf(h)),sample_closed:v.filter(h=>CL.test(nameOf(h)+' '+cityOf(h))).slice(0,3).map(h=>codeOf(h)+':'+nameOf(h))};
  console.log(k,JSON.stringify(out[k]));
}
fs.writeFileSync('travel-apis/flight/reports/eng943-beta-vs-canary/composition.json',JSON.stringify(out,null,2));
