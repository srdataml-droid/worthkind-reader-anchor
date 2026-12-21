export function parentOf(folder){return folder.parentId??null}

export function validateFolders(value){
 if(!Array.isArray(value))return false;
 const ids=new Map();
 for(const f of value){
  if(!f||typeof f!=='object'||typeof f.id!=='string'||!f.id||ids.has(f.id)||typeof f.name!=='string'||!f.name.trim()||!Array.isArray(f.books)||f.books.some(b=>typeof b!=='string'||!b)||!(f.parentId===undefined||f.parentId===null||typeof f.parentId==='string'&&f.parentId.length>0))return false;
  ids.set(f.id,f);
 }
 const done=new Set();
 for(const f of value){
  let node=f;const visited=new Set();
  while(node&&!done.has(node.id)){
   if(visited.has(node.id))return false;visited.add(node.id);
   const parent=parentOf(node);if(parent!==null&&!ids.has(parent))return false;
   node=parent===null?undefined:ids.get(parent);
  }
  for(const id of visited)done.add(id);
 }
 return true;
}

export function folderPath(folders,id){
 const lookup=new Map(folders.map(f=>[f.id,f]));const path=[];const visited=new Set();
 let next=id;
 while(next!==null&&next!==''){
  const item=lookup.get(next);if(!item||visited.has(next))throw new Error('Invalid folder path.');
  visited.add(next);path.push(item);next=parentOf(item);
 }
 return path.reverse();
}

function assertParent(folders,parentId){if(parentId!==null&&!folders.some(f=>f.id===parentId))throw new Error('The destination folder no longer exists.')}

function normalizedName(folders,name,parentId,ignoreId=null){
 const clean=name.trim().normalize('NFC');if(!clean||clean.length>120)throw new Error('Enter a folder name of 1 to 120 characters.');
 if(folders.some(f=>f.id!==ignoreId&&parentOf(f)===parentId&&f.name.trim().normalize('NFC').toLowerCase()===clean.toLowerCase()))throw new Error('A folder with that name already exists here.');
 return clean;
}

export function createFolder(folders,id,name,parentId=null){
 assertParent(folders,parentId);if(!id||folders.some(f=>f.id===id))throw new Error('Duplicate folder ID.');
 return [...folders,{id,name:normalizedName(folders,name,parentId),parentId,books:[]}];
}

export function renameFolder(folders,id,name){
 const folder=folders.find(f=>f.id===id);if(!folder)throw new Error('Folder no longer exists.');
 const clean=normalizedName(folders,name,parentOf(folder),id);
 return folders.map(f=>f.id===id?{...f,name:clean}:f);
}

export function moveFolder(folders,id,parentId){
 const folder=folders.find(f=>f.id===id);if(!folder)throw new Error('Folder no longer exists.');
 assertParent(folders,parentId);
 if(parentId===id||folderPath(folders,parentId).some(f=>f.id===id))throw new Error('A folder cannot contain itself or an ancestor.');
 normalizedName(folders,folder.name,parentId,id);
 return folders.map(f=>f.id===id?{...f,parentId}:f);
}

export function deleteFolder(folders,id){
 if(!folders.some(f=>f.id===id))throw new Error('Folder no longer exists.');
 if(folders.some(f=>parentOf(f)===id))throw new Error('Move or remove its subfolders first.');
 return folders.filter(f=>f.id!==id);
}

export function setFolderBooks(folders,id,bookIds){
 if(!folders.some(f=>f.id===id))throw new Error('Folder no longer exists.');
 if(!Array.isArray(bookIds)||bookIds.some(b=>typeof b!=='string'||!b))throw new Error('Invalid book selection.');
 return folders.map(f=>f.id===id?{...f,books:[...new Set(bookIds)]}:f);
}

export function setBookFolders(folders,bookId,selectedIds){
 if(!bookId||typeof bookId!=='string')throw new Error('Invalid book.');
 const selected=new Set(selectedIds);if([...selected].some(id=>!folders.some(f=>f.id===id)))throw new Error('A selected folder no longer exists.');
 return folders.map(f=>({...f,books:selected.has(f.id)?[...new Set([...f.books,bookId])]:f.books.filter(id=>id!==bookId)}));
}

export function removeBookReferences(folders,bookIds){const removed=new Set(bookIds);return folders.map(f=>({...f,books:f.books.filter(id=>!removed.has(id))}));}

export function visibleFolders(folders,expanded){
 const children=new Map();
 for(const folder of folders){const parent=parentOf(folder);if(!children.has(parent))children.set(parent,[]);children.get(parent).push(folder);}
 const result=[],seen=new Set(),stack=(children.get(null)??[]).slice().reverse().map(folder=>({folder,depth:0}));
 while(stack.length){const item=stack.pop();if(seen.has(item.folder.id))continue;seen.add(item.folder.id);result.push({...item,hasChildren:(children.get(item.folder.id)?.length??0)>0});if(expanded.has(item.folder.id))for(const folder of (children.get(item.folder.id)??[]).slice().reverse())stack.push({folder,depth:item.depth+1});}
 return result;
}

export function appendFolderBooks(folders,id,bookIds){
 const folder=folders.find(f=>f.id===id);if(!folder)throw Error('The selected folder no longer exists.');
 return setFolderBooks(folders,id,[...folder.books,...bookIds]);
}
