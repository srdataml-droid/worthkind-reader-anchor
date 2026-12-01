import type { ReaderCloud } from './reader-cloud';
import type { Community,Category,Channel,Message,Membership } from './community-types';

export function communityMarkup(){return `<section id="online-community" hidden>
  <div class="online-actions"><button id="community-refresh" type="button" class="button button-secondary">Refresh communities</button><button id="community-create" type="button" class="button button-primary">Create community</button><button id="community-join" type="button" class="button button-secondary">Join by invitation</button></div>
  <p id="community-status" role="status"></p>
  <div class="community-workspace">
    <nav id="community-list" aria-label="Your communities"></nav>
    <aside id="community-channels" aria-label="Community channels"></aside>
    <section id="community-conversation" aria-label="Conversation"></section>
  </div></section>`;}

export class CommunityView {
  private active=false;private busy=false;private version=0;private timer?:number;
  private community?:Community;private channel?:Channel;private draftChannel?:string;private inviteDialog?:HTMLDialogElement;
  private communities:Community[]=[];private memberships:Membership[]=[];private categories:Category[]=[];private channels:Channel[]=[];private messages:Message[]=[];
  constructor(private readonly root:HTMLElement,private readonly client:ReaderCloud){
    this.el('#community-refresh').onclick=()=>void this.run(()=>this.refresh());
    this.el('#community-create').onclick=()=>void this.run(async()=>{const name=prompt('Community name')?.trim();if(!name)return;const created=await this.client.createCommunity(name);await this.refresh(created.id);});
    this.el('#community-join').onclick=()=>void this.run(async()=>{const code=prompt('One-time invitation code')?.trim();if(!code)return;const id=await this.client.redeem(code);await this.refresh(id);});
  }
  private el(selector:string){return this.root.querySelector<HTMLElement>(selector)!;}
  private button(label:string,work:()=>void|Promise<void>){const b=document.createElement('button');b.type='button';b.className='button button-secondary';b.textContent=label;b.disabled=this.busy;b.onclick=()=>void this.run(async()=>{await work();});return b;}
  enter(){if(this.active)return;this.active=true;this.root.hidden=false;void this.run(()=>this.refresh());this.timer=window.setInterval(()=>{if(this.active&&!this.busy&&this.channel&&document.visibilityState==='visible'&&!this.root.contains(document.activeElement))void this.run(()=>this.refreshMessages(),true);},12000);}
  leave(){this.active=false;this.version++;this.busy=false;if(this.timer!==undefined)window.clearInterval(this.timer);this.timer=undefined;this.inviteDialog?.close();this.inviteDialog=undefined;this.draftChannel=undefined;this.community=undefined;this.channel=undefined;this.communities=[];this.memberships=[];this.categories=[];this.channels=[];this.messages=[];this.root.hidden=true;this.render();}
  private status(message:string){if(this.active)this.el('#community-status').textContent=message;}
  private async run(work:()=>Promise<void>,quiet=false){
    if(!this.active||this.busy||!this.client.user)return;const version=this.version;this.busy=true;
    if(!quiet)this.status('Working…');
    try{await work();if(version===this.version&&!quiet)this.status('');}catch(e){if(version===this.version)this.status(e instanceof Error?e.message:'Community request failed.');}
    finally{if(version===this.version){this.busy=false;this.render();}}
  }
  private async refresh(selected?:string){
    const version=this.version;const [communities,memberships]=await Promise.all([this.client.communities(),this.client.memberships()]);if(version!==this.version||!this.active)return;
    this.communities=communities;this.memberships=memberships;
    const target=communities.find(c=>c.id===(selected??this.community?.id));
    this.community=undefined;this.channel=undefined;this.channels=[];this.categories=[];this.messages=[];
    if(target)await this.open(target);
  }
  private async open(community:Community){
    const version=this.version;const [categories,channels]=await Promise.all([this.client.categories(community.id),this.client.channels(community.id)]);if(version!==this.version||!this.active)return;
    this.community=community;this.categories=categories;this.channels=channels;this.channel=undefined;this.messages=[];
  }
  private async openChannel(channel:Channel){const version=this.version;const messages=await this.client.messages(channel.community_id,channel.id);if(version!==this.version||!this.active)return;this.channel=channel;this.messages=messages.reverse();}
  private async refreshMessages(){if(this.channel)await this.openChannel(this.channel);}
  private heading(parent:HTMLElement,label:string,level:'h2'|'h3'='h3'){const h=document.createElement(level);h.textContent=label;parent.append(h);}
  private invite(cid:string,channel:string|null){return this.client.invite(cid,channel).then(code=>{
    if(!this.active)return;const dialog=document.createElement('dialog');dialog.className='reader-dialog organizer-dialog';
    this.heading(dialog,'One-time invitation','h2');const description=document.createElement('p');description.textContent='Share this code privately with the intended reader. It expires in 24 hours and can be used once.';
    const input=document.createElement('input');input.value=code;input.readOnly=true;input.setAttribute('aria-label','Invitation code');
    const close=document.createElement('button');close.type='button';close.className='button button-secondary';close.textContent='Close';close.onclick=()=>dialog.close();
    this.inviteDialog=dialog;dialog.addEventListener('close',()=>{this.inviteDialog=undefined;dialog.remove();},{once:true});dialog.append(description,input,close);document.body.append(dialog);dialog.showModal();input.select();
  });}
  private render(){
    const list=this.el('#community-list'),channels=this.el('#community-channels'),chat=this.el('#community-conversation');
    const draft=this.channel?.id===this.draftChannel?chat.querySelector<HTMLTextAreaElement>('textarea')?.value??'':'';
    this.draftChannel=this.channel?.id;
    list.replaceChildren();channels.replaceChildren();chat.replaceChildren();
    if(!this.active||!this.client.user)return;
    this.heading(list,'Communities');
    for(const community of this.communities){const b=this.button(community.name,()=>this.open(community));if(this.community?.id===community.id)b.setAttribute('aria-current','location');list.append(b);}
    if(!this.community){this.heading(chat,'Choose or create a community','h2');return;}
    const c=this.community,role=this.memberships.find(m=>m.community_id===c.id)?.role,manage=role==='owner'||role==='admin';
    this.heading(channels,c.name);
    if(manage){
      channels.append(this.button('Invite member',()=>this.invite(c.id,null)),this.button('Create category',async()=>{const name=prompt('Category name')?.trim();if(name){await this.client.createCategory(c.id,name);await this.open(c);}}));
    }
    const groups=[{id:null,name:'General'},...this.categories];
    for(const category of groups){
      this.heading(channels,category.name);
      for(const channel of this.channels.filter(ch=>ch.category_id===category.id)){const b=this.button((channel.private?'Private · ':'')+channel.name,()=>this.openChannel(channel));if(this.channel?.id===channel.id)b.setAttribute('aria-current','location');channels.append(b);}
      if(manage)channels.append(this.button('Add channel',async()=>{
        const name=prompt('Channel name')?.trim();if(!name)return;
        const kind=prompt('Channel type: text, book or group','text')?.trim();if(kind!=='text'&&kind!=='book'&&kind!=='group')return;
        const privateAccess=kind==='group'||confirm('Make this channel private?');
        const title=kind==='text'?null:prompt('Book title (optional)')?.trim()||null;
        const created=await this.client.createChannel(c.id,category.id,name,kind,privateAccess,title);await this.open(c);await this.openChannel(created);
      }));
    }
    if(!this.channel){this.heading(chat,'Choose a channel','h2');return;}
    const ch=this.channel;this.heading(chat,ch.name,'h2');
    if(ch.book_title){const p=document.createElement('p');p.textContent='Reading focus: '+ch.book_title;chat.append(p);}
    const actions=document.createElement('div');actions.className='online-actions';actions.append(this.button('Refresh chat',()=>this.refreshMessages()));if(manage&&ch.private)actions.append(this.button('Invite to private channel',()=>this.invite(c.id,ch.id)));chat.append(actions);
    const feed=document.createElement('div');feed.className='community-messages';feed.setAttribute('aria-label','Latest messages');
    const user=this.client.user;if(!user)return;
    for(const m of this.messages){const entry=document.createElement('article');const meta=document.createElement('small');meta.textContent=(m.author_id===user.id?'You':'Reader '+m.author_id.slice(0,8))+' · '+new Date(m.created_at).toLocaleString();const body=document.createElement('p');body.textContent=m.body;entry.append(meta,body);if(m.author_id===user.id||manage||role==='moderator')entry.append(this.button('Remove message',async()=>{if(confirm('Remove this message from the channel?')){await this.client.deleteMessage(m.id);await this.refreshMessages();}}));feed.append(entry);}chat.append(feed);
    const form=document.createElement('form');form.className='organizer-form';const input=document.createElement('textarea');input.required=true;input.maxLength=4000;input.rows=3;input.setAttribute('aria-label','Message');input.value=draft;const send=document.createElement('button');send.type='submit';send.className='button button-primary';send.textContent='Send message';form.append(input,send);
    form.onsubmit=e=>{e.preventDefault();const message=input.value.trim();if(!message)return;void this.run(async()=>{await this.client.sendMessage(c.id,ch.id,message,crypto.randomUUID());input.value='';await this.refreshMessages();});};chat.append(form);
  }
}
