/** Explicit, memory-only connected library client. Local readers never call this module automatically. */
export type CloudConfig={origin:string;key:string};
export type LibraryMetadata={source_id:string;title:string;author:string|null;format:'pdf'|'epub'|'txt';segment_index:number|null};
export type CloudBook=LibraryMetadata&{owner_id:string;revision:number;updated_at:string};
type Session={access_token:string;expires_at:number;user:{id:string;email?:string}};
export function cloudConfig(origin:unknown,key:unknown):CloudConfig|null{
  if(typeof origin!=='string'||typeof key!=='string'||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return null;
  try{
    const u=new URL(origin);
    if(u.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(u.hostname)||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return null;
    return {origin:u.origin,key};
  }catch{return null;}
}
export function selectedMetadata(book:{id:string;title:string;author?:string;format:LibraryMetadata['format']},position:number|undefined,includeProgress:boolean):LibraryMetadata{
  if(!book.id||book.id.length>512||!book.title.trim()||book.title.length>1000||!['pdf','epub','txt'].includes(book.format))throw Error('Book metadata is invalid or too long.');
  return {source_id:book.id,title:book.title,author:book.author?.slice(0,1000)||null,format:book.format,segment_index:includeProgress&&Number.isSafeInteger(position)&&position!>=0?position!:null};
}
export class ReaderCloud {
  private session?:Session;
  private controller=new AbortController();
  private generation=0;
  private readonly config:CloudConfig;
  constructor(config:CloudConfig){this.config=config;}
  get user(){return this.session&&this.session.expires_at>Date.now()/1000+5?this.session.user:undefined;}
  disconnect(){this.generation++;this.controller.abort();this.controller=new AbortController();this.session=undefined;}
  private async request(path:string,method='GET',body?:unknown,token?:string,prefer?:string):Promise<unknown>{
    const headers:Record<string,string>={apikey:this.config.key,Accept:'application/json'};
    if(token)headers.Authorization='Bearer '+token;
    if(body!==undefined)headers['Content-Type']='application/json';
    if(prefer)headers.Prefer=prefer;
    const response=await fetch(this.config.origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:this.controller.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error(response.status===401?'Sign in again to continue.':response.status===409?'The cloud record changed. Refresh and review it before trying again.':response.status===429?'Too many requests. Try again later.':'The online service could not complete this request ('+response.status+').');
    if(response.status===204)return null;
    return response.json();
  }
  async signIn(email:string,password:string){
    this.disconnect();const generation=this.generation;
    const raw=await this.request('/auth/v1/token?grant_type=password','POST',{email,password}) as Partial<Session>&{expires_in?:number};
    if(generation!==this.generation)throw Error('Sign in cancelled.');
    if(typeof raw.access_token!=='string'||!raw.user?.id||typeof raw.expires_in!=='number'||raw.expires_in<=0)throw Error('The server did not establish a session.');
    this.session={access_token:raw.access_token,expires_at:Date.now()/1000+raw.expires_in,user:raw.user};
  }
  async signUp(email:string,password:string){
    this.disconnect();
    await this.request('/auth/v1/signup','POST',{email,password});
    // A signup response is never treated as proof that email is confirmed.
  }
  async signOut(){
    const token=this.session?.access_token;this.disconnect();
    if(token)await this.request('/auth/v1/logout?scope=local','POST',undefined,token);
  }
  private auth():Session{
    if(!this.session||!this.user){this.disconnect();throw Error('Sign in again to continue.');}
    return this.session;
  }
  async list():Promise<CloudBook[]>{
    const session=this.auth();
    const query=new URLSearchParams({select:'owner_id,source_id,title,author,format,segment_index,revision,updated_at',owner_id:'eq.'+session.user.id,order:'updated_at.desc',limit:'200'});
    const result=await this.request('/rest/v1/reader_private_library?'+query,'GET',undefined,session.access_token);
    if(!Array.isArray(result))throw Error('The server returned an invalid library.');
    return result as CloudBook[];
  }
  async save(metadata:LibraryMetadata,previous?:CloudBook):Promise<void>{
    const session=this.auth();
    if(previous&&(previous.owner_id!==session.user.id||previous.source_id!==metadata.source_id))throw Error('Cloud record does not match the selected book.');
    const row={...metadata,owner_id:session.user.id};
    if(!previous){
      const result=await this.request('/rest/v1/reader_private_library','POST',row,session.access_token,'return=representation');
      if(!Array.isArray(result)||result.length!==1)throw Error('The server did not confirm the new record.');
      return;
    }
    const query=new URLSearchParams({owner_id:'eq.'+session.user.id,source_id:'eq.'+metadata.source_id,revision:'eq.'+previous.revision});
    const {source_id:_id,...update}=metadata;
    const result=await this.request('/rest/v1/reader_private_library?'+query,'PATCH',update,session.access_token,'return=representation');
    if(!Array.isArray(result)||result.length!==1)throw Error('The cloud record changed. Refresh and review before trying again.');
  }
  async remove(previous:CloudBook){
    const session=this.auth();
    if(previous.owner_id!==session.user.id)throw Error('This record belongs to another account.');
    const query=new URLSearchParams({owner_id:'eq.'+session.user.id,source_id:'eq.'+previous.source_id,revision:'eq.'+previous.revision});
    const result=await this.request('/rest/v1/reader_private_library?'+query,'DELETE',undefined,session.access_token,'return=representation');
    if(!Array.isArray(result)||result.length!==1)throw Error('The cloud record changed. Refresh before deleting.');
  }
}
