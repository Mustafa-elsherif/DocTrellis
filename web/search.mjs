// An offline, extractive retriever. All inputs are plain text.
const stop=new Set('a an at as and or is was the this that can could i to how with in for from of where what are do does you my me get find هل متي اين في من علي الي هو ما عن امتي ايه ازاي كيف انا فين محتاج عايز عند مين ممكن لو و ان'.split(' '));
export const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670ـ]/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
export function tokens(s){
 return (normalize(s).match(/[\p{L}\p{N}]+/gu)||[]).map(w=>w.replace(/^ال(?=[\u0621-\u064a]{3})/u,'')).filter(w=>!stop.has(w)&&w.length>1).map(w=>w.slice(0,64));
}
function grams(words){
 return words.flatMap(w=>{
  const s=' '+w+' ';
  return Array.from({length:w.length},(_,i)=>s.slice(i,i+3));
 });
}
function counts(words){
 const bag=new Map();
 for(const w of words)bag.set(w,(bag.get(w)||0)+1);
 return bag;
}
export function split(name,text){
 if(!name||name.length>180||typeof text!=='string'||text.includes('\0')||text.length>200000)throw Error('Invalid file or file exceeds 200,000 characters');
 let heading='',body=[],total=0,line=0,sections=[];
 function flush(){
  const value=body.join('\n').trim();
  if(value)sections.push({name,heading,line,text:value});
  total=0;body=[];
 }
 const lines=text.split(/\r?\n/);
 lines.forEach((s,i)=>{
  const match=s.match(/^#{1,6}\s+(.+)/);
  if(match){flush();heading=match[1].slice(0,180);return}
  if(!s.trim())return;
  for(let j=0;j<s.length;j+=900){
   const part=s.slice(j,j+900);
   if(total+part.length>900)flush();
   if(!body.length)line=i+1;
   body.push(part);total+=part.length+1;
  }
 });
 flush();return sections;
}
function vector(bag,idf){
 const v=new Map();let norm=0;
 for(const [w,n] of bag){
  const a=(1+Math.log(n))*(idf.get(w)??1);
  norm+=a*a;v.set(w,a);
 }
 return {v,norm:Math.sqrt(norm)||1};
}
function cosine(a,b){
 let sum=0;
 for(const [w,t] of a.v)sum+=t*(b.v.get(w)||0);
 return sum/(a.norm*b.norm);
}
export function build(files){
 if(!files.length||files.length>80||files.reduce((n,f)=>n+f.text.length,0)>600000)
   throw Error('Choose 1–80 files totaling at most 600,000 characters.');
 if(new Set(files.map(f=>f.name)).size!==files.length)throw Error('Filenames must be unique.');
 const docs=files.flatMap(f=>split(f.name,f.text));
 if(!docs.length||docs.length>1200)throw Error('Use 1–1,200 sections with non-empty text.');
 const df=new Map(),gf=new Map();
 let avg=0;
 for(const d of docs){
  const words=tokens(d.heading+' '+d.text);
  d.terms=counts(words);d.size=words.length;avg+=d.size/docs.length;
  d.tri=counts(grams(words));
  for(const key of d.terms.keys())df.set(key,(df.get(key)||0)+1);
  for(const key of d.tri.keys())gf.set(key,(gf.get(key)||0)+1);
 }
 for(const [k,v] of gf)gf.set(k,1+Math.log((1+docs.length)/(1+v)));
 for(const d of docs)d.tri=vector(d.tri,gf);
 function search(question,mode='hybrid',limit=5){
  if(typeof question!=='string'||question.length>300||!['bm25','trigram','hybrid'].includes(mode)||!Number.isInteger(limit)||limit<1||limit>10)throw Error('Invalid search settings');
  const q=[...new Set(tokens(question))],v=vector(counts(grams(q)),gf);
  const scored=docs.map(({terms,size,tri,name,line,heading,text})=>{
   let bm25=0;const hits=[];
   for(const w of q){
    const n=terms.get(w);
    if(!n)continue;
    hits.push(w);
    const weight=Math.log(1+(docs.length-df.get(w)+.5)/(df.get(w)+.5));
    bm25+=weight*n*2.2/(n+1.2*(.25+.75*size/(avg||1)));
   }
   return {name,line,heading,text,hits,bm25,trigram:cosine(v,tri),hybrid:0};
  });
  for(const key of ['bm25','trigram']){
   const sorted=scored.filter(r=>r[key]>0).sort((a,b)=>b[key]-a[key]);
   sorted.forEach((d,i)=>d.hybrid+=1/(20+i+1));
  }
  const matches=scored.filter(r=>r[mode]>0).sort((a,b)=>b[mode]-a[mode]||b.bm25-a.bm25);
  const top=matches[0];
  const accepted=!!top&&(top.hits.length>=Math.max(1,Math.ceil(q.length*.4))||top.trigram>=.32);
  return {accepted,terms:q,results:matches.slice(0,limit)};
 }
 return {search,count:docs.length};
}
