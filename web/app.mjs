import {build} from './search.mjs';
const $=id=>document.getElementById(id);
const [demo,metrics]=await Promise.all(['demo','metrics'].map(name=>fetch(name+'.json').then(r=>r.json())));
let index=build(demo),local=false,ar=true;
const tr=(a,b)=>ar?a:b;
const ui={
 headline:['ابحث في دليل الخدمات','Search the service handbook'],
 pilot:['اطلب نسخة لجهتك','Request a pilot'],go:['ابحث','Search'],lang:['English','عربي'],
 shelf:['المستندات','Collection'],pick:['اختار ملفات TXT أو MD','Open TXT or MD files'],reset:['ارجع للدليل التجريبي','Restore demo'],
 method:['طريقة البحث','Ranking method'],privacy:['الملفات بتتقرأ على جهازك فقط. اختار حتى ٨٠ ملف، بإجمالي ٦٠٠ ألف حرف.','Local processing only. Choose up to 80 files totaling 600,000 characters.'],
 benchmark:['نتائج الاختبار وحدوده','Evaluation and limitations'],
 limits:['٥٦ سؤالا تجريبيا من إعداد المشروع. الاسترجاع بيقيس ترتيب المصدر قبل تطبيق شرط كفاية الدليل. الأداة لا تترجم ولا تتحقق من صحة المستندات.','56 authored demo questions. Retrieval is measured before the evidence threshold. The tool does not translate or verify document accuracy.']
};
function add(parent,tag,text){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
function search(){
 const q=$('q').value.trim();
 $('results').replaceChildren();
 if(!q){$('status').textContent='';return}
 const r=index.search(q,$('mode').value,3);
 $('status').textContent=r.accepted?tr('المقاطع الأقرب لسؤالك','Closest source passages'):tr('الأدلة غير كافية. جرّب كلمات من المستند.','Not enough evidence. Try words from the document.');
 if(!r.accepted)return;
 for(const d of r.results){
  if(!d.hits.length&&d.trigram<.12)continue;
  const card=add($('results'),'article','');
  add(card,'small',d.name+' · '+tr('سطر ','line ')+d.line).dir='auto';
  add(card,'h3',d.heading||d.name).dir='auto';
  for(const sentence of d.text.split(/\n|(?<=\.)\s+(?=[\u0600-\u06ff])/u))add(card,'p',sentence).dir='auto';
  add(card,'small',tr('كلمات متطابقة: ','Matched terms: ')+(d.hits.join(' · ')||'—'));
 }
}
function draw(reset=false){
 document.documentElement.lang=ar?'ar':'en';document.documentElement.dir=ar?'rtl':'ltr';
 for(const [id,pair] of Object.entries(ui))$(id).textContent=tr(...pair);
 $('demo').textContent=local?tr('البحث في ملفاتك المحلية فقط.','Searching your local files only.'):tr('مثال خيالي لمركز مجتمعي. المواعيد والخدمات للتجربة فقط.','Fictional community center. All services and times are illustrative.');
 $('source').textContent=index.count+tr(' مقطع قابل للبحث',' searchable passages');
 $('q').placeholder=tr('اكتب سؤالك هنا','Ask a question');$('q').setAttribute('aria-label',$('q').placeholder);
 const samples=document.querySelector('.samples');samples.replaceChildren();
 const examples=tr(['فين منحدر الكراسي المتحركة؟','استعارة لابتوب','سلة الطعام','تسجيل المتطوعين'],['Wheelchair ramp','Borrow a laptop','Food basket pickup','Volunteer registration']);
 if(!local)for(const q of examples)add(samples,'button',q).onclick=()=>{$('q').value=q;search()};
 if(reset)$('q').value=local?'':examples[0];
 search();
}
$('lang').onclick=()=>{ar=!ar;draw(!local)};
$('reset').onclick=()=>{index=build(demo);local=false;$('feedback').textContent='';draw(true)};
$('mode').onchange=search;
document.querySelector('form').onsubmit=e=>{e.preventDefault();search()};
$('upload').onchange=async e=>{
 const files=Array.from(e.target.files);if(!files.length)return;
 try{
  if(files.length>80||files.reduce((n,f)=>n+f.size,0)>1800000||files.some(f=>!/[.](md|txt)$/i.test(f.name)))throw Error();
  const parsed=await Promise.all(files.map(async f=>({name:f.name,text:await f.text()})));
  index=build(parsed);local=true;$('feedback').textContent='';draw(true);
 }catch{$('feedback').textContent=tr('تعذر قراءة المجموعة. تأكد من نوع وحجم الملفات واختلاف أسمائها.','Import failed. Check extensions, sizes and unique filenames.')}
 e.target.value='';
};
for(const m of metrics){
 const row=add(document.querySelector('tbody'),'tr','');
 for(const v of [m.lang,m.mode,m.recall3.toFixed(3),m.mrr3.toFixed(3),m.refused])add(row,'td',v);
}
draw(true);
