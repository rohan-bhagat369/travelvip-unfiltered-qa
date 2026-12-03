import { search, codeOf, SERVICES } from './lib-eng943-compare.mjs';
import fs from 'fs';
const INTENT = {
  // codes
  ...Object.fromEntries(['DEL','BOM','BLR','MAA','HYD','CCU','PNQ','GOI','AMD','COK','JAI','LKO','DXB','AUH','LHR','JFK','SIN','BKK','CDG','FRA','HND','SYD','DOH','IST','LAX'].map(c=>[c,[c]])),
  'del':['DEL'],'bom':['BOM'],'Del':['DEL'],' BOM ':['BOM'],'dxb':['DXB'],'lhr':['LHR'],
  mumbai:['BOM'],delhi:['DEL'],'new delhi':['DEL'],bangalore:['BLR'],bengaluru:['BLR'],chennai:['MAA'],madras:['MAA'],kolkata:['CCU'],hyderabad:['HYD'],pune:['PNQ'],goa:['GOI','GOX'],jaipur:['JAI'],dubai:['DXB','DWC'],'abu dhabi':['AUH'],london:['LHR','LGW','STN','LTN','LCY'],paris:['CDG','ORY'],'new york':['JFK','EWR','LGA'],singapore:['SIN'],bangkok:['BKK','DMK'],tokyo:['HND','NRT'],frankfurt:['FRA'],sydney:['SYD'],istanbul:['IST','SAW'],
  heathrow:['LHR'],changi:['SIN'],kempegowda:['BLR'],chhatrapati:['BOM'],'indira gandhi':['DEL'],'dubai international':['DXB'],schiphol:['AMS'],'charles de gaulle':['CDG'],
  mumbay:['BOM'],chenai:['MAA'],bangalor:['BLR'],benglor:['BLR'],banglor:['BLR'],hyderbad:['HYD'],kolkatta:['CCU'],ahmedabd:['AMD'],dubaii:['DXB'],londn:['LHR','LGW'],singapor:['SIN'],bangkk:['BKK'],heathrw:['LHR'],frankfrt:['FRA'],delih:['DEL'],punee:['PNQ'],goaa:['GOI','GOX'],
};
async function crawl(env,partner,svc){const m=new Map();for(let p=0;p<40;p++){const r=await search(env,partner,svc,'',p,500);if(!r.hits.length)break;let f=0;for(const h of r.hits){const c=codeOf(h);if(c&&!m.has(c)){m.set(c,h);f++}}if(!f)break}return new Set(m.keys())}
const CATEGORY=(q)=>/^[A-Za-z]{3}$/.test(q.trim())&&q.trim().toUpperCase()===INTENT[q][0]?'code':(['mumbay','chenai','bangalor','benglor','banglor','hyderbad','kolkatta','ahmedabd','dubaii','londn','singapor','bangkk','heathrw','frankfrt','delih','punee','goaa'].includes(q)?'typo':(['heathrow','changi','kempegowda','chhatrapati','indira gandhi','dubai international','schiphol','charles de gaulle'].includes(q)?'name':'city'));
const rankOf=(hits,exp)=>{const i=hits.findIndex(h=>exp.includes(codeOf(h)));return i<0?null:i+1};
const rows=[];
for (const partner of ['smt','tvs']) for (const svc of Object.keys(SERVICES)) {
  const [bs,cs]=await Promise.all([crawl('beta',partner,svc),crawl('canary',partner,svc)]);
  for (const [q,exp] of Object.entries(INTENT)) {
    const [b,c]=await Promise.all([search('beta',partner,svc,q,0,20),search('canary',partner,svc,q,0,20)]);
    const bAv=exp.some(e=>bs.has(e)), cAv=exp.some(e=>cs.has(e));
    const br=rankOf(b.hits,exp), cr=rankOf(c.hits,exp);
    let v;
    if(!bAv&&!cAv) v = (c.hits.length===0? (b.hits.length? 'NOT-IN-CATALOG: canary empty, beta fuzzy noise':'NOT-IN-CATALOG: both empty') : 'NOT-IN-CATALOG: canary returns unrelated results');
    else if(bAv&&!cAv) v='REMOVED-ON-CANARY (in beta catalog only)';
    else if(!bAv&&cAv) v = cr?'CANARY-ONLY (in canary catalog, not beta)':'CANARY-ONLY-NOT-FOUND';
    else if(cr==null&&br==null) v='BOTH-MISS (in catalog, search misses)';
    else if(cr==null) v='REGRESSION: canary misses, beta finds (rank '+br+')';
    else if(br==null) v='IMPROVED: canary finds (rank '+cr+'), beta misses';
    else if(cr<=br) v= cr===br?'SAME-RANK':'IMPROVED-RANK';
    else v='REGRESSION-RANK: canary #'+cr+' vs beta #'+br;
    rows.push({partner,service:svc,query:q,cat:CATEGORY(q),expect:exp.join('/'),betaRank:br,canaryRank:cr,betaAvail:bAv,canaryAvail:cAv,verdict:v,betaTop:b.hits.slice(0,3).map(codeOf).join(','),canaryTop:c.hits.slice(0,3).map(codeOf).join(','),betaHttp:b.http,canaryHttp:c.http});
  }
  console.log(partner,svc,'done');
}
fs.writeFileSync('travel-apis/flight/reports/eng943-beta-vs-canary/intent.json',JSON.stringify(rows,null,2));
const t={};for(const r of rows){const k=r.partner+'|'+r.service;const v=r.verdict.split(':')[0].split(' (')[0];(t[k]??={})[v]=(t[k][v]||0)+1}
console.table(t);
