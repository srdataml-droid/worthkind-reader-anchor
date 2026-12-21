import { createFolder, renameFolder, moveFolder, deleteFolder, folderPath, parentOf, validateFolders, setFolderBooks, setBookFolders, removeBookReferences, visibleFolders, appendFolderBooks, type Folder } from './folder-tree.mjs';
import type { BookRecord } from '../domain/book';
import { resolveAnchor, validAnchor, type PassageAnchor } from './note-anchor';

type Note = { id: string; book: string; position: number; quote: string; lesson: string; anchor?: PassageAnchor };
type Saved = { folders: Folder[]; notes: Note[] };
export const ORGANIZER_KEY = 'worthkind-reader-organizer-v1';
const KEY = ORGANIZER_KEY;
export function emptyOrganizerData(): Saved { return { folders: [], notes: [] }; }
export function validateOrganizerBackup(data: unknown): data is Saved {
  if (!data || typeof data !== 'object') return false;
  const s = data as Saved;
  return validateFolders(s.folders) && Array.isArray(s.notes) && s.notes.every(n => !!n && typeof n === 'object' && typeof n.id === 'string' && typeof n.book === 'string' && Number.isInteger(n.position) && n.position >= 0 && typeof n.quote === 'string' && typeof n.lesson === 'string' && (n.anchor === undefined || validAnchor(n.anchor,n.quote)));
}
export class Organizer {
  private data: Saved = emptyOrganizerData();
  private selected = '';
  private expanded = new Set<string>();
  private raw: string | null = null;
  private readable = true;
  private bar?: HTMLElement;
  constructor(private changed: () => void, private current: () => {id:string; position:number} | undefined, private jump: (position:number) => void, private books: () => readonly BookRecord[] = () => [], private busy: () => boolean = () => false, private passage: (position:number) => string | undefined = () => undefined) {
    this.reload();
  }
  reload(): void {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed: unknown = raw === null ? emptyOrganizerData() : JSON.parse(raw);
      if (!validateOrganizerBackup(parsed)) throw new Error('Invalid organizer data.');
      this.raw = raw; this.data = parsed; this.readable = true;
      if (!this.data.folders.some(f => f.id === this.selected)) this.selected = '';
    } catch {
      this.readable = false;
      this.selected = '';
    }
    this.renderFolders();
  }
  private save(next: Saved, allowBusy = false): void {
    if (!this.readable) throw new Error('Saved folder data could not be read. Restore a valid backup before editing folders or notes.');
    if (this.busy() && !allowBusy) throw new Error('Wait for the library update to finish.');
    if (localStorage.getItem(KEY) !== this.raw) {
      this.reload();
      throw new Error('Your folder data changed. Try again with the latest library.');
    }
    if (!validateOrganizerBackup(next)) throw new Error('Invalid organizer data.');
    const raw = JSON.stringify(next);
    localStorage.setItem(KEY, raw);
    this.raw = raw; this.data = next;
  }
  get inFolder(): boolean { return this.selected !== ''; }
  get selectedFolderId(): string | null { return this.selected || null; }
  attachImportedBooks(folderId: string, ids: readonly string[]): void {
    if (!ids.length) return;
    this.save({...this.data,folders:appendFolderBooks(this.data.folders,folderId,ids)},true);
    this.renderFolders();
  }
  includes(id:string):boolean { return !this.selected || !!this.data.folders.find(f=>f.id===this.selected)?.books.includes(id); }
  private button(label:string,run:()=>void):HTMLButtonElement {
    const b=document.createElement('button');b.type='button';b.className='button button-secondary';b.textContent=label;
    b.onclick=()=>{try{run();}catch(e){alert(e instanceof Error?e.message:String(e));}};return b;
  }
  private navigate(id: string): void {
    if(this.busy()) throw new Error('Wait for the library update to finish.');
    this.selected = id;
    if(id) for(const f of folderPath(this.data.folders,id)) this.expanded.add(f.id);
    this.renderFolders(); this.changed();
  }
  private updateFolders(folders: Folder[]): void { this.save({...this.data,folders}); this.renderFolders(); this.changed(); }
  refresh(): void { this.renderFolders(); }
  pruneBooks(ids: readonly string[]): void {
    // Called only after storage has deleted the books, even while the operation is marked busy.
    if (!this.readable) return;
    if (localStorage.getItem(KEY) !== this.raw) this.reload();
    if (!this.readable) return;
    const next = {...this.data,folders:removeBookReferences(this.data.folders,ids)};
    const raw = JSON.stringify(next);
    localStorage.setItem(KEY,raw);
    this.raw=raw;this.data=next;this.renderFolders();
  }
  private openDialog(title: string): HTMLDialogElement {
    const dialog=document.createElement('dialog');dialog.className='reader-dialog organizer-dialog';
    const heading=document.createElement('h2');heading.textContent=title;dialog.append(heading);
    dialog.setAttribute('aria-label',title);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    document.body.append(dialog);return dialog;
  }
  private renderFolders(): void {
    const bar=this.bar;if(!bar)return;
    bar.replaceChildren();
    const controls=document.createElement('div');controls.className='organizer-controls';
    const all=this.button('All Books',()=>this.navigate(''));all.setAttribute('aria-pressed',String(!this.selected));controls.append(all);
    if (!this.readable) {
      const warning=document.createElement('p');warning.setAttribute('role','alert');warning.textContent='Folder and note data could not be read. Existing storage has not been overwritten. Restore a valid backup to edit.';bar.append(controls,warning);return;
    }
    const folder=this.data.folders.find(f=>f.id===this.selected);
    const create=this.button(folder?'Create subfolder':'Create folder',()=>{
      this.folderNameDialog(folder?'Create subfolder':'Create folder','',name=>{
        const id=crypto.randomUUID();this.updateFolders(createFolder(this.data.folders,id,name,folder?.id??null));this.navigate(id);
      });
    });controls.append(create);
    if(folder) {
      controls.append(this.button('Add existing books',()=>this.chooseBooks(folder.id)),this.button('Rename',()=>{
        this.folderNameDialog('Rename folder',folder.name,name=>this.updateFolders(renameFolder(this.data.folders,folder.id,name)));
      }),this.button('Move folder',()=>this.chooseParent(folder.id)),this.button('Remove folder',()=>{
        if(!confirm('Remove this folder? Its books will stay in All Books and any other folders.'))return;
        const next=deleteFolder(this.data.folders,folder.id);this.save({...this.data,folders:next});this.navigate(parentOf(folder)??'');
      }));
    }
    bar.append(controls);
    const crumbs=document.createElement('nav');crumbs.className='organizer-crumbs';crumbs.setAttribute('aria-label','Folder path');
    crumbs.append(this.button('Library',()=>this.navigate('')));
    if(folder)for(const f of folderPath(this.data.folders,folder.id)){const b=this.button(f.name,()=>this.navigate(f.id));if(f.id===folder.id)b.setAttribute('aria-current','location');crumbs.append(b);}
    bar.append(crumbs);
    const rows=visibleFolders(this.data.folders,this.expanded);
    const grid=document.createElement('div');grid.className='organizer-tree';
    const ids=new Set(this.books().map(b=>b.id));
    for(const {folder:f,depth,hasChildren} of rows){
      const line=document.createElement('div');line.className='organizer-tree-line';line.style.setProperty('--folder-depth',String(Math.min(depth,8)));
      const row=this.button('',()=>this.navigate(f.id));row.className='organizer-folder-row';
      if(f.id===this.selected)row.setAttribute('aria-current','location');
      const title=document.createElement('strong');title.textContent=f.name;
      const detail=document.createElement('small');const count=new Set(f.books.filter(id=>ids.has(id))).size;
      const childCount=this.data.folders.filter(x=>parentOf(x)===f.id).length;
      detail.textContent=count+' book'+(count===1?'':'s')+(childCount?' · '+childCount+' subfolder'+(childCount===1?'':'s'):'');
      row.append(title,detail);
      if(hasChildren){
        const expand=this.button(this.expanded.has(f.id)?'▾':'›',()=>{
          if(this.expanded.has(f.id))this.expanded.delete(f.id);else this.expanded.add(f.id);
          this.renderFolders();
          this.bar?.querySelector<HTMLButtonElement>('[data-folder-toggle="'+CSS.escape(f.id)+'"]')?.focus();
        });
        expand.className='button button-secondary organizer-expand';expand.dataset.folderToggle=f.id;
        expand.setAttribute('aria-label',(this.expanded.has(f.id)?'Collapse ':'Expand ')+f.name);expand.setAttribute('aria-expanded',String(this.expanded.has(f.id)));line.append(expand);
      }
      line.append(row);grid.append(line);
    }
    if(rows.length)bar.append(grid);
  }
  private folderNameDialog(title:string,initial:string,save:(name:string)=>void):void {
    const dialog=this.openDialog(title);
    const form=document.createElement('form');form.className='organizer-form';
    const label=document.createElement('label');label.textContent='Folder name';
    const input=document.createElement('input');input.type='text';input.required=true;input.maxLength=120;input.value=initial;label.append(input);
    const error=document.createElement('p');error.setAttribute('role','alert');
    const submit=document.createElement('button');submit.type='submit';submit.className='button button-primary';submit.textContent='Save folder';
    form.append(label,error,submit,this.button('Cancel',()=>dialog.close()));
    form.onsubmit=e=>{e.preventDefault();try{save(input.value);dialog.close();}catch(err){error.textContent=err instanceof Error?err.message:String(err);}};
    dialog.append(form);dialog.showModal();input.focus();
  }
  private chooseBooks(folderId:string): void {
    const folder=this.data.folders.find(f=>f.id===folderId);if(!folder)throw new Error('Folder no longer exists.');
    const dialog=this.openDialog('Choose books for '+folder.name);
    const search=document.createElement('input');search.type='search';search.placeholder='Search your imported books';search.setAttribute('aria-label','Search imported books');dialog.append(search);
    const list=document.createElement('div');list.className='organizer-choices';dialog.append(list);
    const chosen=new Set(folder.books);
    const render=()=>{list.replaceChildren();const query=search.value.trim().toLowerCase();
      for(const book of this.books().filter(b=>(b.title+' '+(b.author??'')).toLowerCase().includes(query))){
        const label=document.createElement('label');const check=document.createElement('input');check.type='checkbox';check.checked=chosen.has(book.id);
        check.onchange=()=>{if(check.checked)chosen.add(book.id);else chosen.delete(book.id);};
        label.append(check,document.createTextNode(book.title+' · '+book.format.toUpperCase()));list.append(label);
      }
      if(!list.childElementCount){const p=document.createElement('p');p.textContent='No matching imported books.';list.append(p);}
    };search.oninput=render;render();
    dialog.append(this.button('Save selected books',()=>{const available=new Set(this.books().map(b=>b.id));this.updateFolders(setFolderBooks(this.data.folders,folderId,[...chosen].filter(id=>available.has(id))));dialog.close();}),this.button('Cancel',()=>dialog.close()));dialog.showModal();
  }
  private chooseParent(folderId:string): void {
    const dialog=this.openDialog('Move folder');const select=document.createElement('select');select.setAttribute('aria-label','Destination folder');select.add(new Option('Library root',''));
    for(const f of this.data.folders){const path=folderPath(this.data.folders,f.id);if(!path.some(p=>p.id===folderId))select.add(new Option(path.map(p=>p.name).join(' / '),f.id));}
    const folder=this.data.folders.find(f=>f.id===folderId);select.value=folder?parentOf(folder)??'':'';
    dialog.append(select,this.button('Move folder',()=>{this.updateFolders(moveFolder(this.data.folders,folderId,select.value||null));dialog.close();}),this.button('Cancel',()=>dialog.close()));dialog.showModal();
  }
  mount():void {
    const bar=document.createElement('section');bar.className='organizer-bar';bar.setAttribute('aria-label','Book folders');this.bar=bar;
    document.querySelector('#library-list')!.before(bar);this.renderFolders();
    type SelectionNote = {book:string;position:number;quote:string;anchor?:PassageAnchor};
    let selection:SelectionNote|undefined;
    const capture=()=>{
      const s=getSelection(),root=document.querySelector('#book-text'),current=this.current();
      if(!s||s.isCollapsed||!s.rangeCount||!root||!current)return;
      const range=s.getRangeAt(0);
      if(!root.contains(range.startContainer)||!root.contains(range.endContainer))return;
      const first=(range.startContainer.nodeType===Node.ELEMENT_NODE?range.startContainer as Element:range.startContainer.parentElement)?.closest<HTMLElement>('.reading-segment[data-index]');
      const last=(range.endContainer.nodeType===Node.ELEMENT_NODE?range.endContainer as Element:range.endContainer.parentElement)?.closest<HTMLElement>('.reading-segment[data-index]');
      selection=undefined;
      if(!first||first!==last)return;
      const position=Number(first.dataset.index);
      if(!Number.isSafeInteger(position)||position<0)return;
      const prefix=document.createRange();prefix.selectNodeContents(first);prefix.setEnd(range.startContainer,range.startOffset);
      const quote=range.toString();const start=prefix.toString().length;
      if(quote.trim())selection={book:current.id,position,quote,anchor:{start,end:start+quote.length}};
    };
    document.addEventListener('selectionchange',capture);
    const add=this.button('Highlight & note',()=>{
      capture();
      const current=this.current();if(!current)return;
      const chosen=selection?.book===current.id?selection:undefined;
      // PDF canvas has no selectable text layer; allow a note on the current extracted passage instead.
      const fallback=this.passage(current.position);
      const selected=chosen??(fallback?{book:current.id,position:current.position,quote:fallback}:undefined);
      if(!selected)return alert('Select text within one passage first. Image-only pages need a text layer for passage notes.');
      if(!chosen&&!confirm('Add a note to the current passage instead of selected text?'))return;
      const dialog=this.openDialog('Highlight and learning note');
      const quote=document.createElement('blockquote');quote.textContent=selected.quote;
      const label=document.createElement('label');label.textContent='What did you learn?';
      const input=document.createElement('textarea');input.rows=5;input.maxLength=20000;label.append(input);
      dialog.append(quote,label,this.button('Save note',()=>{
        if(this.current()?.id!==selected.book)throw Error('The open book has changed.');
        this.save({...this.data,notes:[...this.data.notes,{id:crypto.randomUUID(),...selected,lesson:input.value}]});
        selection=undefined;getSelection()?.removeAllRanges();dialog.close();this.restoreHighlights();
      }),this.button('Cancel',()=>dialog.close()));dialog.showModal();input.focus();
    });
    add.onpointerdown=()=>capture();
    document.querySelector('.reader-actions')!.append(add,this.button('Notes & highlights',()=>this.showNotes()));
  }
  bookControl(card:HTMLElement,id:string):void {
    card.append(this.button('Folders',()=>{
      if(!this.readable)throw new Error('Restore a valid organizer backup before editing.');
      if(!this.books().some(b=>b.id===id))throw new Error('Book no longer exists.');
      const dialog=this.openDialog('Choose book folders');
      const choices=this.data.folders.map(f=>{const label=document.createElement('label');label.className='organizer-choice';const check=document.createElement('input');check.type='checkbox';check.checked=f.books.includes(id);label.append(check,document.createTextNode(' '+folderPath(this.data.folders,f.id).map(x=>x.name).join(' / ')));dialog.append(label);return {id:f.id,check};});
      if(!choices.length){const message=document.createElement('p');message.textContent='Create a folder in your library first.';dialog.append(message);}
      dialog.append(this.button('Save',()=>{if(!this.books().some(b=>b.id===id))throw new Error('Book no longer exists.');this.updateFolders(setBookFolders(this.data.folders,id,choices.filter(c=>c.check.checked).map(c=>c.id)));dialog.close();}),this.button('Cancel',()=>dialog.close()));dialog.showModal();
    }));
  }
  restoreHighlights():void {
    const current=this.current(),root=document.querySelector('#book-text');
    const api=CSS as unknown as {highlights?:Map<string,unknown>};
    const Highlight=(window as unknown as {Highlight?:new (...ranges:Range[])=>unknown}).Highlight;
    if(!root||!current||!Highlight||!api.highlights)return;
    const ranges:Range[]=[];
    const notes=this.data.notes.filter(n=>n.book===current.id);
    root.querySelectorAll<HTMLElement>('.reading-segment[data-index]').forEach(segment=>{
      const position=Number(segment.dataset.index);
      const relevant=notes.filter(n=>n.position===position);
      if(!relevant.length)return;
      const walker=document.createTreeWalker(segment,NodeFilter.SHOW_TEXT),nodes:Text[]=[];let value='',next:Node|null;
      while((next=walker.nextNode())){nodes.push(next as Text);value+=next.textContent??'';}
      for(const note of relevant){
        const anchor=resolveAnchor(value,note.quote,note.anchor);if(!anchor)continue;
        let offset=0;const range=document.createRange();let started=false;
        for(const node of nodes){
          const end=offset+node.length;
          if(anchor.start>=offset&&anchor.start<end){range.setStart(node,anchor.start-offset);started=true;}
          if(started&&anchor.end>offset&&anchor.end<=end){range.setEnd(node,anchor.end-offset);ranges.push(range);break;}
          offset=end;
        }
      }
    });
    api.highlights.set('learning-notes',new Highlight(...ranges));
  }
  private showNotes():void {
    const current=this.current();if(!current)return;const dialog=document.createElement('dialog');dialog.className='reader-dialog';const title=document.createElement('h2');title.textContent='Notes & highlights';dialog.append(title);
    const notes=this.data.notes.filter(n=>n.book===current.id);if(!notes.length)dialog.append(document.createTextNode('Select text in your book, then choose Highlight & note.'));
    for(const n of notes){const row=document.createElement('section'),quote=document.createElement('blockquote'),lesson=document.createElement('p');quote.textContent=n.quote;lesson.textContent=n.lesson;row.append(quote,lesson,this.button('Return to passage',()=>{dialog.close();dialog.remove();this.jump(n.position);setTimeout(()=>this.restoreHighlights(),500);}),this.button('Edit',()=>{const value=prompt('What did you learn?',n.lesson);if(value!==null){this.save({...this.data,notes:this.data.notes.map(x=>x.id===n.id?{...x,lesson:value}:x)});lesson.textContent=value;n.lesson=value;}}),this.button('Delete',()=>{if(confirm('Delete this highlight and note?')){this.save({...this.data,notes:this.data.notes.filter(x=>x.id!==n.id)});row.remove();this.restoreHighlights();}}));dialog.append(row);}
    dialog.append(this.button('Export notes',()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(this.data.notes.filter(n=>n.book===current.id),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='reading-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}),this.button('Close',()=>{dialog.close();dialog.remove();}));document.body.append(dialog);dialog.showModal();
  }
}
