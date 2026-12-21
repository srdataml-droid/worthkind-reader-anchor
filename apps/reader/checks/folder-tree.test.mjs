import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleFolders, appendFolderBooks, parentOf, validateFolders, folderPath, createFolder, renameFolder, moveFolder, deleteFolder, setFolderBooks, setBookFolders, removeBookReferences } from '../src/library/folder-tree.mjs';

test("legacy root folders remain valid", () => assert.equal((()=>validateFolders([{id:'a',name:'Old',books:['book1']}]))(), true));
test("nested paths preserve parent hierarchy", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Physics','a');return folderPath(f,'b').map(x=>x.name).join('/')==='Study/Physics'&&validateFolders(f)})(), true));
test("duplicate names allowed across different parents", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Study','a');return validateFolders(f)})(), true));
test("sibling duplicate names rejected", () => assert.equal((()=>{try{createFolder([{id:'a',name:'Study',books:[]}],'b',' study ');return false}catch{return true}})(), true));
test("rename duplicate rejected", () => assert.equal((()=>{try{renameFolder([{id:'a',name:'Study',books:[]},{id:'b',name:'Other',books:[]}],'b','study');return false}catch{return true}})(), true));
test("cyclic backup rejected", () => assert.equal((()=>!validateFolders([{id:'a',name:'A',books:[],parentId:'b'},{id:'b',name:'B',books:[],parentId:'a'}]))(), true));
test("orphan parent rejected", () => assert.equal((()=>!validateFolders([{id:'a',name:'A',books:[],parentId:'missing'}]))(), true));
test("duplicate ID rejected", () => assert.equal((()=>!validateFolders([{id:'a',name:'A',books:[]},{id:'a',name:'B',books:[]}]))(), true));
test("null rows rejected", () => assert.equal((()=>!validateFolders([null]))(), true));
test("move into descendant rejected", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Physics','a');try{moveFolder(f,'a','b');return false}catch{return true}})(), true));
test("move to root preserves membership", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Physics','a');f=setFolderBooks(f,'b',['x']);f=moveFolder(f,'b',null);return folderPath(f,'b').length===1&&f[1].books[0]==='x'})(), true));
test("delete parent with subfolder rejected", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Physics','a');try{deleteFolder(f,'a');return false}catch{return true}})(), true));
test("delete folder metadata only", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Other');f=setBookFolders(f,'x',['a','b']);f=deleteFolder(f,'a');return f.length===1&&f[0].books[0]==='x'})(), true));
test("book membership is deduplicated", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=setFolderBooks(f,'a',['x','x','y']);return f[0].books.join(',')==='x,y'})(), true));
test("per-book multi-folder memberships retained", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=createFolder(f,'b','Other');f=setBookFolders(f,'x',['a','b']);f=setBookFolders(f,'x',['b']);return f[0].books.length===0&&f[1].books[0]==='x'})(), true));
test("global book removal clears references", () => assert.equal((()=>{let f=createFolder([], 'a','Study');f=setFolderBooks(f,'a',['x','y']);return removeBookReferences(f,['x'])[0].books.join(',')==='y'})(), true));
test("unknown selection target rejected", () => assert.equal((()=>{try{setFolderBooks([],'bad',['x']);return false}catch{return true}})(), true));
test("immutable previous state", () => assert.equal((()=>{const f=createFolder([], 'a','Study');const next=setFolderBooks(f,'a',['x']);return f[0].books.length===0&&next[0].books.length===1})(), true));

test('collapsed folders hide their descendants',()=>{const f=createFolder(createFolder([], 'a','Root'),'b','Child','a');assert.deepEqual(visibleFolders(f,new Set()).map(x=>x.folder.id),['a']);});
test('expanded branch preserves nesting and order',()=>{let f=createFolder(createFolder([], 'a','Root'),'b','Child','a');f=createFolder(f,'c','Grandchild','b');assert.deepEqual(visibleFolders(f,new Set(['a','b'])).map(x=>[x.folder.id,x.depth]),[['a',0],['b',1],['c',2]]);});
test('import assignment appends without replacing or duplicating membership',()=>{let f=createFolder([],'a','Root');f=setFolderBooks(f,'a',['old']);assert.deepEqual(appendFolderBooks(f,'a',['old','new'])[0].books,['old','new']);});
test('import into missing destination fails without changing original data',()=>{const f=createFolder([],'a','Root');assert.throws(()=>appendFolderBooks(f,'missing',['new']),/no longer exists/);assert.deepEqual(f[0].books,[]);});
