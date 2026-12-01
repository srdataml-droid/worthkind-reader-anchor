import test from 'node:test';
import assert from 'node:assert/strict';
import {cloudConfig,selectedMetadata} from '../src/online/reader-cloud.ts';
test('missing config and secret API keys fail closed',()=>{assert.equal(cloudConfig(undefined,undefined),null);assert.equal(cloudConfig('https://test.supabase.co','sb_secret_abc'),null)});
test('only HTTPS Supabase origin and publishable key accepted',()=>{assert.deepEqual(cloudConfig('https://abc.supabase.co/','sb_publishable_abc'),{origin:'https://abc.supabase.co',key:'sb_publishable_abc'});for(const url of ['http://abc.supabase.co','https://abc.supabase.co.evil.test','https://abc.supabase.co/path','https://abc.supabase.co?x=1','https://x@abc.supabase.co'])assert.equal(cloudConfig(url,'sb_publishable_abc'),null)});
const book={id:'id1',title:'My Book',format:'pdf',file:new Blob(['private']),notes:['secret'],author:'Author'};
test('metadata allowlist excludes files and notes and does not send progress by default',()=>assert.deepEqual(selectedMetadata(book,42,false),{source_id:'id1',title:'My Book',author:'Author',format:'pdf',segment_index:null}));
test('progress sent only when opted in and valid',()=>{assert.equal(selectedMetadata(book,42,true).segment_index,42);assert.equal(selectedMetadata(book,-1,true).segment_index,null);assert.equal(selectedMetadata(book,NaN,true).segment_index,null)});
test('invalid formats and titles rejected',()=>{assert.throws(()=>selectedMetadata({...book,format:'exe'},0,true));assert.throws(()=>selectedMetadata({...book,title:' '},0,true))});
