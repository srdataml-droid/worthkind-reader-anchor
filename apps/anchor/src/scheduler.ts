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
export function collides(a:Entry,b:Entry,day:string):boolean{
 if(a.id===b.id||!occurs(a,day)||!occurs(b,day))return false;
 return stamp(day,a.start)<end(b,day)&&stamp(day,b.start)<end(a,day);
}
export function conflict(candidate:Entry,entries:Entry[],date=candidate.date):Entry[]{
 return entries.filter(e=>occurs(e,date)&&collides(candidate,e,date));
}
export function validate(e:Entry):void{
 if(!e.title.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(e.start)||!Number.isInteger(e.minutes)||e.minutes<5||e.minutes>1440)throw Error('Enter a title, valid date and time, and a duration of 5–1440 minutes.');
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
