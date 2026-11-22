import test from 'node:test';
import assert from 'node:assert/strict';
import {collides,conflict,conflictsAcrossRepeats,placeFlexible,validate,occurs} from '../src/scheduler.ts';

function entry(id,date,start,minutes,repeat=[]){
 return {id,title:id,date,start,minutes,kind:'task',fixed:false,done:false,repeat,created:0,updated:0};
}
test('a next-day task detects an overnight event beginning yesterday',()=>{
 const overnight=entry('late','2026-11-22','23:30',120);
 const next=entry('early','2026-11-23','00:15',30);
 assert.equal(collides(next,overnight,next.date),true);
 assert.deepEqual(conflict(next,[overnight]).map(e=>e.id),['late']);
 assert.deepEqual(conflictsAcrossRepeats(next,[overnight]).map(e=>e.id),['late']);
 assert.equal(occurs(overnight,next.date),false);
});
test('an overnight candidate also detects tomorrow morning events',()=>{
 const late=entry('late','2026-11-22','23:45',90);
 const early=entry('early','2026-11-23','01:00',60);
 assert.equal(collides(late,early,late.date),true);
 assert.deepEqual(conflictsAcrossRepeats(late,[early]).map(e=>e.id),['early']);
});
test('a weekly Saturday overnight routine blocks an early Sunday routine',()=>{
 const saturday=entry('weekly-sat','2026-11-21','23:30',120,[6]);
 const sunday=entry('weekly-sun','2026-11-22','00:15',45,[0]);
 assert.equal(collides(sunday,saturday,'2026-11-22'),true);
 assert.equal(collides(saturday,sunday,'2026-11-28'),true);
 assert.deepEqual(conflictsAcrossRepeats(sunday,[saturday]).map(e=>e.id),['weekly-sat']);
});
test('end-exclusive boundaries and self-comparisons remain nonconflicting',()=>{
 const saturday=entry('late','2026-11-21','23:30',60);
 const after=entry('after','2026-11-22','00:30',45);
 assert.equal(collides(after,saturday,after.date),false);
 assert.equal(collides(saturday,after,saturday.date),false);
 assert.equal(collides(saturday,saturday,saturday.date),false);
});
test('flexible auto-planning respects overnight fixed work and finds first free slot',()=>{
 const overnight=entry('late','2026-11-22','23:00',600);
 const candidate=entry('morning','2026-11-23','07:00',30);
 assert.equal(placeFlexible(candidate,[overnight])?.start,'09:00');
});
test('validation rejects impossible dates and malformed weekly repeats',()=>{
 const base=entry('valid','2026-11-23','08:00',30,[1,3]);
 assert.doesNotThrow(()=>validate(base));
 for(const date of ['2027-02-29','2026-04-31','2026-13-01','invalid']){
  assert.throws(()=>validate({...base,date}),{message:/valid date/},date);
 }
 for(const repeat of [[7],[-1],[0,0],[1.5]]){
  assert.throws(()=>validate({...base,repeat}),{message:/valid date/});
 }
 assert.throws(()=>validate({...base,kind:'bad'}),{message:/valid date/});
 assert.throws(()=>validate({...base,title:'x'.repeat(151)}),{message:/valid date/});
});
