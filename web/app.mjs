import {build} from './search.mjs';
const $=id=>document.getElementById(id);
const [demo,metrics]=await Promise.all(['demo','metrics'].map(name=>fetch(name+'.json').then(r=>r.json())));
let index=build(demo),local=false;
const ui={
 headline:'Search the service handbook',
 pilot:'Request a pilot',go:'Search',
 shelf:'Collection',pick:'Open TXT or MD files',reset:'Restore demo',
 method:'Ranking method',privacy:'Local processing only. Choose up to 80 files totaling 600,000 characters.',
 benchmark:'Evaluation and limitations',
 limits:'56 authored demo questions. Retrieval is measured before the evidence threshold. The tool does not translate or verify document accuracy.'
};
function add(parent,tag,text){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
function search(){
 const q=$('q').value.trim();
 $('results').replaceChildren();
 if(!q){$('status').textContent='';return}
 const r=index.search(q,$('mode').value,3);
 $('status').textContent=r.accepted?'Closest source passages':'Not enough evidence. Try words from the document.';
 if(!r.accepted)return;
 for(const d of r.results){
  if(!d.hits.length&&d.trigram<.12)continue;
  const card=add($('results'),'article','');
  add(card,'small',d.name+' · '+'line '+d.line).dir='auto';
  const arabic=/\p{Script=Arabic}/u.test(q)
  const heading=local?d.heading:d.heading?.split(' · ')[arabic?1:0]
  add(card,'h3',heading||d.name).dir='auto';
  for(const sentence of d.text.split(/\n|(?<=\.)\s+(?=[\u0600-\u06ff])/u))if(local||/\p{Script=Arabic}/u.test(sentence)===arabic)add(card,'p',sentence).dir='auto';
  add(card,'small','Matched terms: '+(d.hits.join(' · ')||'—'));
 }
}
function draw(reset=false){
 for(const [id,pair] of Object.entries(ui))$(id).textContent=pair;
 $('demo').textContent=local?'Searching your local files only.':'Fictional community center. All services and times are illustrative.';
 $('source').textContent=index.count+' searchable passages';
 $('q').placeholder='Ask a question';$('q').setAttribute('aria-label',$('q').placeholder);
 const samples=document.querySelector('.samples');samples.replaceChildren();
 const examples=['Wheelchair ramp','Borrow a laptop','Food basket pickup','Volunteer registration'];
 if(!local)for(const q of examples)add(samples,'button',q).onclick=()=>{$('q').value=q;search()};
 if(reset)$('q').value=local?'':examples[0];
 search();
}
$('reset').onclick=()=>{index=build(demo);local=false;$('feedback').textContent='';draw(true)};
$('mode').onchange=search;
document.querySelector('form').onsubmit=e=>{e.preventDefault();search()};
$('upload').onchange=async e=>{
 const files=Array.from(e.target.files);if(!files.length)return;
 try{
  if(files.length>80||files.reduce((n,f)=>n+f.size,0)>1800000||files.some(f=>!/[.](md|txt)$/i.test(f.name)))throw Error();
  const parsed=await Promise.all(files.map(async f=>({name:f.name,text:await f.text()})));
  index=build(parsed);local=true;$('feedback').textContent='';draw(true);
 }catch{$('feedback').textContent='Import failed. Check extensions, sizes and unique filenames.'}
 e.target.value='';
};
for(const m of metrics){
 const row=add(document.querySelector('tbody'),'tr','');
 for(const v of [m.lang,m.mode,m.recall3.toFixed(3),m.mrr3.toFixed(3),m.refused])add(row,'td',v);
}
draw(true);
