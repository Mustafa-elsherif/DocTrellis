import {build} from './web/search.mjs';
import demo from './web/demo.json' with {type:'json'};
import questions from './questions.json' with {type:'json'};
import fs from 'node:fs';
const index=build(demo),metrics=[];
for(const lang of ['en','ar'])for(const mode of ['bm25','trigram','hybrid']){
 let hits=0,rr=0,acceptedCorrect=0,refused=0,known=0,unknown=0;
 for(const [l,q,file,line] of questions){
  if(lang!==l)continue;
  const r=index.search(q,mode,3);
  if(!file){unknown++;refused+=Number(!r.accepted);continue}
  known++;
  const rank=r.results.findIndex(d=>d.name===file&&d.line===line)+1;
  if(rank){hits++;rr+=1/rank}
  if(rank===1&&r.accepted)acceptedCorrect++;
 }
 metrics.push({lang,mode,known,unknown,recall3:hits/known,mrr3:rr/known,acceptedCorrect,refused});
}
console.table(metrics);fs.writeFileSync('web/metrics.json',JSON.stringify(metrics,null,2));
