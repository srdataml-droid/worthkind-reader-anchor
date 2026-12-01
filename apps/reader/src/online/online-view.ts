import type { BookRecord, ReadingProgress } from '../domain/book';
import { communityMarkup, CommunityView } from './community-view';
import { cloudConfig, ReaderCloud, selectedMetadata, type CloudBook } from './reader-cloud';

export function onlineMarkup():string{
  return `<section id="view-online" class="view" aria-labelledby="online-heading" hidden>
    <header class="workspace-header"><div><h1 id="online-heading">Your online library</h1><p>Private account and explicitly selected reading information.</p></div></header>
    <div class="view-content reader-online-content"><p id="online-status" role="status" aria-live="polite"></p>
    <form id="online-auth" class="organizer-form" hidden>
      <label>Email<input name="email" type="email" autocomplete="email" maxlength="320" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" maxlength="1024" required></label>
      <button class="button button-primary" type="submit" value="signin">Sign in</button>
      <button class="button button-secondary" type="submit" value="signup">Create account</button>
      <p>By connecting, your email and password are sent to the configured authentication service. Books remain on your device unless you explicitly choose information to sync.</p>
    </form>
    <section id="online-library" hidden>
      <div class="online-actions"><button id="online-refresh" class="button button-secondary" type="button">Refresh online library</button><button id="online-signout" class="button button-secondary" type="button">Sign out</button></div>
      <div class="online-actions"><button id="online-library-tab" type="button" class="button button-secondary">Library</button><button id="online-community-tab" type="button" class="button button-secondary">Communities</button></div>
      <section id="online-library-content"><div id="online-books" class="organizer-folders" aria-label="Private cloud records"></div>
      <form id="online-sync" class="organizer-form"><h2>Sync selected book information</h2><label>Choose a local book<select id="online-local-book" required></select></label><label class="online-check"><input id="online-progress" type="checkbox"> Include saved reading position</label><p>Only title, author, format, local identifier and optionally progress are sent. No book file, notes, or highlights are uploaded by this action. A cloud record is not a downloadable book.</p><button class="button button-primary" type="submit">Review and sync</button></form></section>
      ${communityMarkup()}
    </section></div></section>`;
}

export class OnlineView{
  private readonly client:ReaderCloud|null;
  private community?:CommunityView;private tab:'library'|'community'='library';
  private active=false;private busy=false;private generation=0;private rows:CloudBook[]=[];
  constructor(private readonly root:HTMLElement,private readonly books:()=>readonly BookRecord[],private readonly progress:()=>ReadonlyMap<string,ReadingProgress>,private readonly permitted:(work:()=>void)=>boolean){
    const config=cloudConfig(import.meta.env.VITE_READER_SUPABASE_URL,import.meta.env.VITE_READER_SUPABASE_PUBLISHABLE_KEY);
    this.client=config?new ReaderCloud(config):null;
    if(this.client)this.community=new CommunityView(this.root.querySelector<HTMLElement>('#online-community')!,this.client);
    this.root.querySelector<HTMLButtonElement>('#online-library-tab')!.onclick=()=>{this.tab='library';this.render();};
    this.root.querySelector<HTMLButtonElement>('#online-community-tab')!.onclick=()=>{this.tab='community';this.render();};
    const auth=this.root.querySelector<HTMLFormElement>('#online-auth')!;
    auth.onsubmit=e=>{e.preventDefault();const submit=(e as SubmitEvent).submitter as HTMLButtonElement|null;const data=new FormData(auth);const email=String(data.get('email')??'').trim();const password=String(data.get('password')??'');auth.reset();const work=()=>void this.run(async()=>{this.rows=[];this.community?.leave();this.tab='library';if(submit?.value==='signup'){if(password.length<12)throw Error('Use at least 12 characters for your password.');const generation=this.generation;await this.client!.signUp(email,password);if(generation===this.generation)this.status('Check your email to confirm your account, then sign in.');}else{await this.client!.signIn(email,password);await this.refresh();}});if(!this.permitted(work))work();};
    this.root.querySelector<HTMLButtonElement>('#online-refresh')!.onclick=()=>void this.run(()=>this.refresh());
    this.root.querySelector<HTMLButtonElement>('#online-signout')!.onclick=()=>void this.run(async()=>{const generation=this.generation;this.rows=[];this.community?.leave();this.tab='library';try{await this.client!.signOut();if(generation===this.generation)this.status('Signed out.');}finally{if(generation===this.generation)this.render();}});
    this.root.querySelector<HTMLFormElement>('#online-sync')!.onsubmit=e=>{e.preventDefault();void this.run(async()=>{
      const id=this.root.querySelector<HTMLSelectElement>('#online-local-book')!.value;const book=this.books().find(x=>x.id===id);if(!book)throw Error('Choose a local book.');
      const include=this.root.querySelector<HTMLInputElement>('#online-progress')!.checked;
      const metadata=selectedMetadata(book,this.progress().get(id)?.segmentIndex,include);
      const previous=this.rows.find(x=>x.source_id===id);
      if(!confirm('Sync '+book.title+' metadata'+(include?' and saved reading position':' without reading position')+' to your private cloud library?'+(previous?' This replaces the reviewed cloud record.':'')))return;
      await this.client!.save(metadata,previous);await this.refresh();this.status('Cloud metadata saved and confirmed.');
    });};
  }
  enter(){this.active=true;this.render();if(!this.client)this.status('Online services are not configured for this build. Offline reading remains available.');else this.status('Sign in to your private online library.');}
  leave(){this.active=false;this.generation++;this.client?.disconnect();this.community?.leave();this.tab='library';this.rows=[];this.busy=false;this.root.querySelector<HTMLFormElement>('#online-auth')!.reset();this.render();}
  private status(message:string){if(this.active)this.root.querySelector<HTMLElement>('#online-status')!.textContent=message;}
  private async run(work:()=>Promise<void>){
    if(!this.active||this.busy||!this.client)return;
    const generation=this.generation;this.busy=true;this.render();
    try{await work();}catch(error){if(generation===this.generation)this.status(error instanceof Error?error.message:'Online request failed.');}
    finally{if(generation===this.generation){this.busy=false;this.render();}}
  }
  private async refresh(){
    const generation=this.generation;const rows=await this.client!.list();if(generation!==this.generation||!this.active)return;
    this.rows=rows;this.status(rows.length?'Private library refreshed.':'No cloud records yet.');
  }
  private render(){
    const user=this.active?this.client?.user:undefined;
    this.root.querySelector<HTMLElement>('#online-auth')!.hidden=!this.active||!this.client||!!user;
    this.root.querySelector<HTMLElement>('#online-library')!.hidden=!user;
    this.root.querySelector<HTMLElement>('#online-library-content')!.hidden=this.tab!=='library';
    if(user&&this.tab==='community')this.community?.enter();else this.community?.leave();
    const list=this.root.querySelector<HTMLElement>('#online-books')!;list.replaceChildren();
    if(user)for(const row of this.rows.filter(row=>row.owner_id===user.id)){
      const card=document.createElement('article');card.className='organizer-folder-row';
      const title=document.createElement('strong');title.textContent=row.title;
      const detail=document.createElement('small');detail.textContent=row.format.toUpperCase()+' · metadata only'+(row.segment_index!==null?' · passage '+(row.segment_index+1):'');
      const remove=document.createElement('button');remove.type='button';remove.className='button button-secondary';remove.textContent='Remove cloud record';remove.disabled=this.busy;remove.onclick=()=>void this.run(async()=>{if(confirm('Remove this cloud record? Your local book is not deleted.')){await this.client!.remove(row);await this.refresh();this.status('Cloud record removed.');}});
      card.append(title,detail,remove);list.append(card);
    }
    const select=this.root.querySelector<HTMLSelectElement>('#online-local-book')!,previous=select.value;
    select.replaceChildren(new Option('Choose a book',''));
    if(user)for(const book of this.books())select.add(new Option(book.title,book.id));
    select.value=previous;
    this.root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement>('button,input,select').forEach(control=>{if(!control.closest('#online-community'))control.disabled=this.busy;});
  }
}
