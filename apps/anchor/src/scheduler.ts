export type Entry={id:string;title:string;date:string;start:string;minutes:number;kind:'task'|'event'|'routine';fixed:boolean;done:boolean;repeat:number[];goal?:string;created:number;updated:number};
export type Goal={id:string;title:string;target:string;done:boolean};
export type State={version:1;entries:Entry[];goals:Goal[]};
export const EMPTY=():State=>({version:1,entries:[],goals:[]});
export const dayKey=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const minutes=(t:string)=>{const [h,m]=t.split(':').map(Number);return h*60+m};
export const stamp=(d:string,t:string)=>new Date(d+'T'+t+':00').getTime();
export const end=(e:Entry,d=e.date)=>stamp(d,e.start)+e.minutes*60000;
export function occurs(e:Entry,day:string):boolean{
 if(!e.repeat.length)return e.date===day;
 const current=new Date(day+'T12:00:00'),origin=new Date(e.date+'T12:00:00');
 return current>=origin&&e.repeat.includes(current.getDay());
}
// A maximum 24-hour entry can overlap an occurrence beginning on the
// preceding, same or following calendar day. Calculate adjacent dates at
// local noon so DST changes do not move us to the wrong calendar day.
function adjacentDay(day:string,offset:number):string{
 const value=new Date(day+'T12:00:00');
 value.setDate(value.getDate()+offset);
 return dayKey(value);
}
export function collides(a:Entry,b:Entry,day:string):boolean{
 if(a.id===b.id||!occurs(a,day))return false;
 const startA=stamp(day,a.start),endA=end(a,day);
 return [-1,0,1].some(offset=>{
  const otherDay=adjacentDay(day,offset);
  return occurs(b,otherDay)&&startA<end(b,otherDay)&&stamp(otherDay,b.start)<endA;
 });
}
export function conflict(candidate:Entry,entries:Entry[],date=candidate.date):Entry[]{
 return entries.filter(e=>collides(candidate,e,date));
}
export function validate(e:Entry):void{
 if(typeof e.title!=='string'||!e.title.trim()||e.title.length>150||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!Number.isFinite(new Date(e.date+'T12:00:00').getTime())||dayKey(new Date(e.date+'T12:00:00'))!==e.date||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.start)||!Number.isInteger(e.minutes)||e.minutes<5||e.minutes>1440||!['task','event','routine'].includes(e.kind)||!Array.isArray(e.repeat)||new Set(e.repeat).size!==e.repeat.length||e.repeat.some(day=>!Number.isInteger(day)||day<0||day>6))throw Error('Enter a title, valid date and time, and a duration of 5–1440 minutes.');
}
export function placeFlexible(entry:Entry,existing:Entry[],open=7*60,close=22*60):Entry|null{
 if(entry.fixed||entry.done)return null;
 for(let start=open;start+entry.minutes<=close;start+=5){
 const proposed={...entry,start:String(Math.floor(start/60)).padStart(2,'0')+':'+String(start%60).padStart(2,'0')};
 if(!conflict(proposed,existing).length)return proposed;
 }
 return null;
}
export function conflictsAcrossRepeats(candidate:Entry,entries:Entry[]):Entry[]{
 const days=new Set<string>();
 const origin=new Date(candidate.date+'T12:00:00');
 for(let n=0;n<35;n++){const day=new Date(origin);day.setDate(day.getDate()+n);const d=dayKey(day);if(occurs(candidate,d))days.add(d)}
 const found=new Map<string,Entry>();
 for(const day of days)for(const e of conflict(candidate,entries,day))found.set(e.id,e);
 return [...found.values()];
}
