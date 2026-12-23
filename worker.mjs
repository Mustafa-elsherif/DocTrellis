import fs from 'node:fs';
import {build} from './web/search.mjs';
const req=JSON.parse(fs.readFileSync(0,'utf8'));
const local=fs.existsSync('local-input');
let files;
if(local){
 if(!fs.lstatSync('local-input').isDirectory())throw Error('Invalid directory');
 const names=fs.readdirSync('local-input',{withFileTypes:true}).filter(e=>e.isFile()&&/\.(md|txt)$/i.test(e.name)).map(e=>e.name).sort();
 if(!names.length||names.length>80)throw Error('Choose 1 to 80 plain text files');
 let bytes=0;
 files=names.map(name=>{
  const path='local-input/'+name, stat=fs.lstatSync(path);
  bytes+=stat.size;
  if(!stat.isFile()||bytes>1800000||stat.size>600000)throw Error('Invalid file');
  return {name,text:fs.readFileSync(path,'utf8')};
 });
}else files=JSON.parse(fs.readFileSync('web/demo.json','utf8'));
const index=build(files);
const result={source:local?'local':'fictional demo',files:files.length,sections:index.count};
if(!req.summary){
 const outcome=index.search(req.question,'hybrid',req.limit);
 result.accepted=outcome.accepted;
 result.passages=outcome.accepted?outcome.results.map(({name,line,heading,text})=>({name,line,heading,text})):[];
}
console.log(JSON.stringify(result));
