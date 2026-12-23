import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build,split,normalize} from '../web/search.mjs';
import files from '../web/demo.json' with {type:'json'};
const index=build(files);
test('Arabic diacritics and alef normalization',()=>{
 assert.equal(normalize('إِشَارَة'),normalize('اشارة'));
 assert.equal(index.search('التبرع بفائض الطعام').results[0].line,4);
});
test('exact source and starting line',()=>{
 const result=index.search('sign language');
 assert.equal(result.results[0].name,'access.md');
 assert.equal(result.results[0].line,6);
 assert.equal(result.results[0].text,files[0].text.split('\n')[5]);
});
test('abstain with no evidence',()=>{
 for(const q of ['','؟','volcanic weather','فين مطار اسوان'])assert.equal(index.search(q).accepted,false);
});
test('bounded text and unique identifiers',()=>{
 assert.throws(()=>build([...files,...files]));
 assert.throws(()=>split('bad','\0'));
 assert.throws(()=>index.search('x'.repeat(301)));
 assert.ok(split('doc','y'.repeat(2400)).every(c=>c.text.length<=900));
});
test('index replacement has no cross-collection results',()=>{
 const own=build([{name:'mine.md',text:'## Private\nKittens'}]);
 assert.equal(own.search('bicycle').accepted,false);
});
