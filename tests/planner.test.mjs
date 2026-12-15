import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PROCEDURES,PROCEDURE_MAP,GOALS } from '../catalog.mjs';
import { moscowToday,parseDate,addDays,daysBetween,nextAnnual,normalizeGoals,resolveSelections,eligibleProcedures,variantNeedsNeedles,separationDays,createPlan,automaticChoices,exportCalendar,planText } from '../planner.mjs';
const TODAY='2026-12-15';
const base={date:'2027-03-08',eventName:'8 Марта',goals:['glow'],gentle:true,screening:'clear',course:false};
const procedureVisits=plan=>plan.visits.filter(v=>v.kind==='procedure');
function assertValidPlan(plan,input){
 const visits=procedureVisits(plan);
 assert.equal(new Set(plan.visits.map(v=>v.id)).size,plan.visits.length,'unique visit IDs');
 for(let i=0;i<visits.length;i++){
  const visit=visits[i],p=PROCEDURE_MAP.get(visit.procedureId),v=p.variants.find(v=>v.id===visit.variantId);
  assert.ok(!p.doctorOnly);assert.ok(visit.date>=addDays(TODAY,2));assert.ok(daysBetween(visit.date,plan.eventDate)>=p.bufferDays);
  if(input.gentle!==false)assert.ok(!variantNeedsNeedles(p,v));
  for(let j=0;j<i;j++)assert.ok(Math.abs(daysBetween(visits[j].date,visit.date))>=separationDays(visit,visits[j]),`${visit.id} / ${visits[j].id}`);
 }
 assert.equal(plan.input.screening,undefined);
}
test('calendar dates, leap years and Moscow midnight remain deterministic',()=>{
 assert.equal(parseDate('2027-02-29'),null);assert.equal(parseDate('2028-02-29')?.toISOString().slice(0,10),'2028-02-29');
 assert.equal(addDays('2028-02-28',1),'2028-02-29');assert.equal(addDays('2026-12-31',1),'2027-01-01');
 assert.equal(moscowToday(new Date('2026-12-14T21:00:00Z')),'2026-12-15');assert.equal(nextAnnual(2,14,'2027-03-01'),'2028-02-14');
});
test('invalid event dates and empty focus are rejected',()=>{
 for(const date of['','2027-02-30','2026-12-14',TODAY,'2030-01-01'])assert.throws(()=>createPlan({...base,date},TODAY));
 assert.throws(()=>createPlan({...base,goals:[]},TODAY));assert.throws(()=>createPlan({...base,goals:['unknown']},TODAY));
});
test('all non-excluded official price rows are covered exactly once',async()=>{
 const coverage=JSON.parse(await readFile(new URL('../catalog-coverage.json',import.meta.url),'utf8'));
 const variants=PROCEDURES.filter(p=>p.source==='https://nouvelle.clinic/price').flatMap(p=>p.variants);
 assert.equal(coverage.sourceRows,488);assert.equal(coverage.includedRows,438);assert.equal(coverage.excludedRows,50);
 assert.equal(variants.length,438);assert.equal(coverage.includedRows+coverage.excludedRows,coverage.sourceRows);
 assert.deepEqual(variants.map(v=>v.id).sort(),coverage.included.map(v=>v.id).sort());
 assert.equal(new Set(variants.map(v=>v.id)).size,variants.length);
 assert.ok(!variants.some(v=>/пирсинг|\bУЗИ\b|УЗ-цервикометр|ультразвуковое исследование|дуплексное сканирование/i.test(v.title)));
 assert.ok(PROCEDURE_MAP.has('ultraformer'));assert.ok(PROCEDURE_MAP.has('geneo'));
 for(const p of PROCEDURES)assert.ok(p.variants.length,`${p.id} has variants`);
});
test('face, body and multiple focus choices produce one combined plan',()=>{
 const input={...base,goals:['glow','hydration','body-contours','hair-removal']};
 const plan=createPlan(input,TODAY);assertValidPlan(plan,input);
 assert.deepEqual(plan.goals,input.goals);assert.ok(plan.procedures.some(p=>p.regions.includes('face')));assert.ok(plan.procedures.some(p=>p.regions.includes('body')));
 assert.equal(plan.procedures.filter(p=>p.id==='histolab').length,1,'same care covers two goals without duplication');
 assert.ok(plan.procedures.some(p=>p.id==='rsleek'));assert.ok(plan.procedures.some(p=>p.id==='laser-women'));
});
test('needle-free mode permits devices and excludes injections, RF needles and tattooing',()=>{
 assert.ok(eligibleProcedures({goal:'tone',gentle:true}).some(p=>p.id==='ipl'));
 assert.ok(eligibleProcedures({goal:'firmness',gentle:true}).some(p=>p.id==='indiba'));
 for(const goal of GOALS)assert.ok(eligibleProcedures({goal:goal.id,gentle:true}).every(p=>!p.injection));
 const p=createPlan({...base,goals:['expression','permanent','lips']},TODAY);
 assert.equal(procedureVisits(p).length,0);assert.equal(p.pending.length,3);
});
test('explicitly chosen body zones and packages survive selection and planning',()=>{
 const rs=PROCEDURE_MAP.get('rsleek'),variant=rs.variants.find(v=>v.count===5);
 const input={...base,date:addDays(TODAY,150),goals:['body-contours'],manualServices:[{procedureId:rs.id,variantId:variant.id}]};
 const plan=createPlan(input,TODAY);assertValidPlan(plan,input);
 assert.equal(procedureVisits(plan).length,5);assert.ok(procedureVisits(plan).every(v=>v.variantId===variant.id));
 assert.equal(plan.input.manualServices[0].variantId,variant.id);
 const rf=PROCEDURE_MAP.get('rf'),body=rf.variants.find(v=>v.title.includes('живот'));
 const all={...base,date:addDays(TODAY,200),gentle:false,goals:['body-tone'],manualServices:[{procedureId:'rf',variantId:body.id}]};
 const bodyPlan=createPlan(all,TODAY);assertValidPlan(bodyPlan,all);assert.deepEqual(procedureVisits(bodyPlan)[0].regions,['body']);
});
test('medical procedures, drugs and gynecology are included for discussion, never automatically prescribed',()=>{
 const ids=['medical-procedures','medical-support','gyne-treatment','genetics','skin-removal','lipolysis','rehabilitation'];
 for(const id of ids){
  const input={...base,goals:[],gentle:false,manualServices:[{procedureId:id,variantId:PROCEDURE_MAP.get(id).variants[0].id}]};
  const plan=createPlan(input,TODAY);assert.equal(procedureVisits(plan).length,0);assert.equal(plan.pending.length,1);assert.ok(plan.visits.some(v=>v.kind==='consultation'));
  assert.ok(planText(plan).includes('ДАТЫ ПОСЛЕ КОНСУЛЬТАЦИИ'));assert.ok(!exportCalendar(plan).includes('SUMMARY:Обсудить: '+plan.pending[0].title));
 }
});
test('screening uncertainty never generates procedures and is not stored',()=>{
 for(const screening of['consult','',undefined]){
  const plan=createPlan({...base,goals:GOALS.map(g=>g.id),gentle:false,screening},TODAY);
  assert.equal(procedureVisits(plan).length,0);assert.ok(plan.pending.length);assert.equal(plan.input.screening,undefined);
 }
});
test('close events retain all selected tasks for discussion instead of inserting unrelated face care',()=>{
 const input={...base,date:addDays(TODAY,8),goals:['body-tone','hair-removal'],gentle:false};
 const plan=createPlan(input,TODAY);assert.equal(procedureVisits(plan).length,0);assert.equal(plan.pending.length,2);assert.ok(!plan.procedures.some(p=>p.id==='histolab'));
});
test('multiple invasive methods are separated and courses are never compressed',()=>{
 const input={...base,date:addDays(TODAY,240),goals:['tone','firmness','expression','lips','body-tone'],gentle:false,course:true};
 const plan=createPlan(input,TODAY);assertValidPlan(plan,input);assert.ok(plan.procedures.length>=4);
 const peel={...base,date:addDays(TODAY,50),goals:['texture'],course:true};
 const partial=createPlan(peel,TODAY);assertValidPlan(partial,peel);assert.equal(procedureVisits(partial).length,2);assert.equal(partial.courseComplete,false);
 assert.ok(partial.messages.some(m=>m.includes('часть')));
});
test('legacy saved inputs migrate, unknown choices cannot introduce foreign procedures',()=>{
 assert.deepEqual(normalizeGoals({goal:'glow'}),['glow']);
 const plan=createPlan({date:base.date,eventName:'Событие',goal:'glow',procedureId:'histolab-glow',gentle:true,screening:'clear'},TODAY);
 assert.equal(plan.procedure.id,'histolab');
 assert.deepEqual(resolveSelections({...base,manualServices:[{procedureId:'fake',variantId:'fake'}]}).map(s=>s.procedureId),['histolab']);
});
test('scheduling invariants hold for every focus, 730 horizons, both modes and course preferences',()=>{
 for(const goal of GOALS)for(const gentle of[true,false])for(const course of[true,false])for(let days=1;days<=730;days++){
  const input={...base,goals:[goal.id],gentle,course,date:addDays(TODAY,days)};assertValidPlan(createPlan(input,TODAY),input);
 }
});
test('combined plans preserve spacing at short and long horizons',()=>{
 const groups=[['glow','hydration','body-contours','hair-removal'],['tone','firmness','expression','lips'],['body-tone','body-skin','body-contours'],['hair','women-health','skin-health','wellbeing'],GOALS.map(g=>g.id)];
 for(const goals of groups)for(const gentle of[true,false])for(const course of[true,false])for(const days of[1,9,21,45,90,180,365,730]){
  const input={...base,goals,gentle,course,date:addDays(TODAY,days)};assertValidPlan(createPlan(input,TODAY),input);
 }
});
test('ICS keeps tentative dates, correct UTF-8 folding and no undated medical tasks',()=>{
 const plan=createPlan({...base,eventName:'Событие, с; деталями\nНовая строка',goals:['glow','body-contours','women-health']},TODAY);
 const content=exportCalendar(plan,new Date('2026-12-15T12:00:00Z'));
 assert.equal((content.match(/BEGIN:VEVENT/g)||[]).length,plan.visits.length+1);
 assert.equal((content.match(/STATUS:TENTATIVE/g)||[]).length,plan.visits.length+1);
 assert.ok(content.includes('DTSTART;VALUE=DATE:20270308'));assert.ok(content.includes('Событие\\, с\\; деталями\\n'));
 assert.ok(content.split('\r\n').every(line=>new TextEncoder().encode(line).length<=75));
});
test('automatic picks vary across seeds and remain relevant to selected goals',()=>{
 const variants=new Set();
 for(let seed=0;seed<100;seed++){
  const input={...base,autoPick:true,seed:String(seed),date:addDays(TODAY,120),goals:['glow','body-contours'],gentle:true};
  const choices=automaticChoices(input,TODAY);variants.add(choices.glow.procedureId);
  for(const [goal,choice]of Object.entries(choices)){
   const p=PROCEDURE_MAP.get(choice.procedureId);assert.ok(p.goals.includes(goal));assert.ok(!p.injection);assert.ok(!p.doctorOnly);assert.equal(choice.variantId,'');
  }
  assertValidPlan(createPlan(input,TODAY),input);
 }
 assert.ok(variants.size>1,'several suitable procedure families appear');
});
test('automatic picks prefer methods fitting the event horizon',()=>{
 for(const gentle of[true,false])for(let seed=0;seed<30;seed++){
  const input={...base,autoPick:true,seed:String(seed),date:addDays(TODAY,16),goals:['glow','hydration','body-contours'],gentle};
  for(const choice of Object.values(automaticChoices(input,TODAY)))assert.ok(PROCEDURE_MAP.get(choice.procedureId).bufferDays+2<=16);
  assertValidPlan(createPlan(input,TODAY),input);
 }
});
test('saved automatic selections stay fixed after reopening and preserve their seed',()=>{
 const input={...base,autoPick:true,seed:'saved-selection-22',goals:['glow','hydration','body-contours'],date:addDays(TODAY,120)};
 const first=createPlan(input,TODAY),repeat=createPlan(input,TODAY);
 assert.deepEqual(first.input.choices,repeat.input.choices);
 assert.equal(first.input.selectionLocked,true);assert.equal(first.input.seed,input.seed);
 const reopened=createPlan({...first.input,screening:'clear'},addDays(TODAY,5));
 assert.deepEqual(reopened.input.choices,first.input.choices);
});
test('automatic variety does not randomly prescribe medical interventions',()=>{
 for(let seed=0;seed<30;seed++){
  const input={...base,autoPick:true,seed:String(seed),goals:['hair','skin-health','women-health','wellbeing','rehabilitation'],gentle:false};
  const plan=createPlan(input,TODAY);assert.equal(procedureVisits(plan).length,0);
  assert.ok(plan.visits.some(v=>v.procedureId==='consult-gynecology'));
  assert.ok(plan.visits.some(v=>v.procedureId==='consult-trichology'));
 }
});
