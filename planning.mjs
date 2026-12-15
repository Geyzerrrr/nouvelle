import { PROCEDURES, PROCEDURE_MAP, GOALS, CLINICAL_NOTE, LEGACY_PROCEDURE_IDS } from './catalog.mjs?v=3';
import { moscowToday, parseDate, addDays, daysBetween, formatDate } from './dates.mjs?v=3';
const GOAL_MAP=new Map(GOALS.map(g=>[g.id,g]));
const canonical=id=>LEGACY_PROCEDURE_IDS[id]||id;
export function normalizeGoals(input){
 const values=Array.isArray(input.goals)?input.goals:input.goal?[input.goal]:[];
 return [...new Set(values.filter(id=>GOAL_MAP.has(id)))];
}
export function variantNeedsNeedles(p,v){
 if(!v)return p.injection;
 if(p.injection)return true;
 return /инъекц|внутри(?:кож|вен|мыш)|подкож|инфильтрац|биопси|взятие крови|плазм|дермопанч/i.test(v.title);
}
export function eligibleVariants(p,goal,gentle=false){
 const region=GOAL_MAP.get(goal)?.region;
 return p.variants.filter(v=>(!gentle||!variantNeedsNeedles(p,v))&&(!region||region==='health'||!v.regions.length||v.regions.includes(region)));
}
export function eligibleProcedures({goal='glow',gentle=true}={}){
 return PROCEDURES.filter(p=>p.goals.includes(goal)&&(!gentle||!p.injection)&&eligibleVariants(p,goal,gentle).length);
}
export function chooseProcedure(input){
 const options=eligibleProcedures(input), requested=canonical(input.procedureId);
 if(options.some(p=>p.id===requested))return PROCEDURE_MAP.get(requested);
 const preferred={glow:'histolab',hydration:input.gentle?'histolab':'biorevitalization',texture:'mandelac',tone:'ipl',firmness:input.gentle?'indiba':'rf',expression:'botulinum',lips:'contour','body-tone':input.gentle?'indiba-body':'rf','body-contours':'rsleek','body-skin':'arosha','hair-removal':'laser-women',hair:'consult-trichology',permanent:'permanent','skin-health':'consult-dermatology','women-health':'consult-gynecology',wellbeing:'preventive',rehabilitation:'rehabilitation'};
 return options.find(p=>p.id===preferred[input.goal])||options.find(p=>p.category!=='consultation')||options[0]||null;
}
function sampleIndex(seed,key,length){
 let hash=2166136261;
 for(const char of `${seed}:${key}`)hash=Math.imul(hash^char.codePointAt(0),16777619)>>>0;
 return hash%length;
}
export function automaticChoices(input,today=moscowToday()){
 const choices={},picked=[],days=daysBetween(today,input.date);
 const clinicalGoals=new Set(['hair','skin-health','women-health','wellbeing','rehabilitation']);
 for(const goal of normalizeGoals(input)){
  let p;
  if(clinicalGoals.has(goal))p=chooseProcedure({goal,gentle:input.gentle!==false});
  else{
   const eligible=eligibleProcedures({goal,gentle:input.gentle!==false}).filter(p=>!p.doctorOnly&&p.category!=='consultation');
   const fitting=eligible.filter(p=>days>=p.bufferDays+2);
   const pool=fitting.length?fitting:eligible;
   p=picked.find(p=>pool.some(option=>option.id===p.id));
   if(!p&&pool.length)p=pool[sampleIndex(input.seed||'nouvelle',goal,pool.length)];
  }
  if(p){choices[goal]={procedureId:p.id,variantId:''};if(!picked.some(previous=>previous.id===p.id))picked.push(p);}
 }
 return choices;
}
function normalizeSelection(value,goals=[],explicit=false){
 if(typeof value==='string')value={procedureId:value};
 const p=PROCEDURE_MAP.get(canonical(value?.procedureId));if(!p)return null;
 const v=p.variants.find(v=>v.id===value.variantId);
 const goalIds=goals.filter(g=>GOAL_MAP.has(g));
 const region=value.region&&p.regions.includes(value.region)?value.region:GOAL_MAP.get(goalIds[0])?.region;
 const regions=v?.regions.length?v.regions:region&&p.regions.includes(region)?[region]:p.regions;
 return {key:`${p.id}:${v?.id||''}:${regions.join(',')}`,procedureId:p.id,variantId:v?.id||'',goalIds,regions,explicit};
}
export function resolveSelections(input){
 const goals=normalizeGoals(input), selections=[], manual=(Array.isArray(input.manualServices)?input.manualServices:[]).slice(0,100).map(v=>normalizeSelection(v,[],true)).filter(Boolean);
 selections.push(...manual);
 for(const goal of goals){
  const existing=manual.find(s=>PROCEDURE_MAP.get(s.procedureId).goals.includes(goal));
  if(existing){existing.goalIds.push(goal);continue;}
  const savedChoice=input.choices?.[goal];
  const requested=savedChoice?.procedureId||(goals[0]===goal?input.procedureId:'');
  const p=chooseProcedure({goal,gentle:input.gentle!==false,procedureId:requested});
  if(p){
   const choice=normalizeSelection({procedureId:p.id,variantId:savedChoice?.variantId},[goal],false);
   if(choice)selections.push(choice);
  }else selections.push({key:`goal:${goal}`,procedureId:'',variantId:'',goalIds:[goal],regions:[GOAL_MAP.get(goal).region],explicit:false});
 }
 const unique=new Map();
 for(const s of selections){const previous=unique.get(s.key);if(previous)previous.goalIds=[...new Set([...previous.goalIds,...s.goalIds])];else unique.set(s.key,s);}
 return [...unique.values()];
}
export function separationDays(a,b){
 if(a.selectionKey===b.selectionKey)return a.intervalDays||1;
 const sameRegion=a.regions.some(region=>b.regions.includes(region));
 if(sameRegion)return Math.max(a.gapDays,b.gapDays,1);
 return a.injection||b.injection?7:1;
}
export function createPlan(input,today=moscowToday()){
 if(!parseDate(input.date))throw new Error('Выберите корректную дату события.');
 const days=daysBetween(today,input.date);
 if(days<1)throw new Error('Выберите событие начиная с завтрашнего дня.');
 if(days>730)throw new Error('Выберите дату в пределах двух лет.');
 if(input.autoPick===true&&input.selectionLocked!==true)input={...input,choices:automaticChoices(input,today),procedureId:''};
 const goals=normalizeGoals(input), selections=resolveSelections(input);
 if(!goals.length&&!selections.length)throw new Error('Выберите хотя бы одну область или услугу.');
 const eventName=String(input.eventName||'Моё событие').trim().slice(0,60)||'Моё событие';
 const safeChoices={};for(const goal of goals){const c=input.choices?.[goal];if(c&&PROCEDURE_MAP.has(canonical(c.procedureId)))safeChoices[goal]={procedureId:canonical(c.procedureId),variantId:String(c.variantId||'')};}
 const base={version:2,created:today,eventDate:input.date,eventName,goal:goals[0]||'',goals,days,note:CLINICAL_NOTE,
  input:{date:input.date,eventName,eventId:input.eventId,goals,gentle:input.gentle!==false,course:input.course===true,autoPick:input.autoPick===true,seed:String(input.seed||''),selectionLocked:true,choices:safeChoices,manualServices:selections.filter(s=>s.explicit).map(s=>({procedureId:s.procedureId,variantId:s.variantId}))},
  visits:[],pending:[],procedures:[],procedure:null,messages:[],courseComplete:true,status:'consultation'};
 const consultations=new Map(), scheduled=[];
 function consultation(id){
  const p=PROCEDURE_MAP.get(id)||PROCEDURE_MAP.get('consult-cosmetology');
  if(!consultations.has(p.id))consultations.set(p.id,{id:`consultation-${p.id}`,kind:'consultation',date:today,title:p.title,procedureId:p.id,description:'Обсудить выбранные задачи, последовательность и удобные даты. Запись подтверждается отдельно.'});
 }
 function consultFor(regions){if(regions.includes('women'))consultation('consult-gynecology');else if(regions.includes('hair'))consultation('consult-trichology');else if(regions.includes('health'))consultation('preventive');else consultation('consult-cosmetology');}
 function pending(s,p,reason){
  const v=p?.variants.find(v=>v.id===s.variantId);
  base.pending.push({id:s.key,procedureId:p?.id||'',variantId:v?.id||'',title:v?.title||p?.title||s.goalIds.map(id=>GOAL_MAP.get(id).title).join(', '),reason,goalIds:s.goalIds});
 }
 if(input.screening!=='clear'){
  for(const s of selections){consultFor(s.regions);pending(s,PROCEDURE_MAP.get(s.procedureId),'Сначала обсудите особенности здоровья с врачом.');}
  base.messages.push('Начните с консультации: врач подберёт допустимые методы и сроки с учётом особенностей здоровья.');
  base.visits=[...consultations.values()];return base;
 }
 const tasks=[];
 for(const s of selections){
  const p=PROCEDURE_MAP.get(s.procedureId);
  if(!p){consultFor(s.regions);pending(s,null,'В режиме «Без уколов» нет подходящей методики для автоматического плана. Обсудите варианты с врачом.');continue;}
  const v=p.variants.find(v=>v.id===s.variantId);
  if(input.gentle!==false&&variantNeedsNeedles(p,v)){consultFor(s.regions);pending(s,p,'Для этой услуги используются инъекции или микроиглы. Измените режим либо обсудите альтернативу с врачом.');continue;}
  if(p.category==='consultation'){
   consultation(p.id);if(v){const visit=consultations.get(p.id);visit.title=v.title;visit.variantId=v.id;}continue;
  }
  consultFor(s.regions);
  if(p.doctorOnly||v?.supportOnly){pending(s,p,v?.supportOnly?'Вспомогательная позиция согласуется вместе с основной процедурой.':'Показания, необходимость и дату определит профильный врач.');continue;}
  if(days<p.bufferDays+2){pending(s,p,`Для этой методики оставляем ${p.bufferDays} дней до события и время на консультацию. Сейчас времени меньше.`);continue;}
  const packageCount=Math.max(1,v?.count||1),desired=packageCount>1?packageCount:input.course&&p.courseSupported?p.sessions:1;
  tasks.push({s,p,v,desired,intervalDays:p.intervalDays||Math.max(7,p.gapDays)});
 }
 // Place latest appointments first, then move conflicting slots earlier.
 // Calendar gaps are conservative heuristics and never approve combinations.
 tasks.sort((a,b)=>a.p.bufferDays-b.p.bufferDays||a.s.key.localeCompare(b.s.key));
 for(const task of tasks){
  const {s,p,v,desired,intervalDays}=task,visits=[];
  let candidate=addDays(input.date,-p.bufferDays);
  for(let i=0;i<desired;i++){
   const slot={selectionKey:s.key,procedureId:p.id,regions:s.regions,injection:variantNeedsNeedles(p,v),gapDays:p.gapDays,intervalDays};
   let moved=true;
   while(moved){moved=false;for(const other of scheduled){const gap=separationDays(slot,other);if(Math.abs(daysBetween(candidate,other.date))<gap){candidate=addDays(other.date,-gap);moved=true;break;}}}
   if(candidate<addDays(today,2))break;
   const visit={...slot,id:`${p.id}:${v?.id||s.regions.join('-')}:${i+1}`,kind:'procedure',date:candidate,title:p.title,description:v?.title||p.subtitle,variantId:v?.id||'',session:0,total:0,goalIds:s.goalIds,bufferDays:p.bufferDays};
   visits.push(visit);scheduled.push(visit);candidate=addDays(candidate,-intervalDays);
  }
  visits.sort((a,b)=>a.date.localeCompare(b.date));visits.forEach((v,i)=>{v.session=i+1;v.total=visits.length;});
  if(!visits.length){pending(s,p,'Для нескольких выбранных методик не хватает времени с учётом разнесения визитов. Последовательность и сроки согласуйте с врачом.');continue;}
  if(visits.length<desired){base.courseComplete=false;base.messages.push(`«${p.title}»: в календаре ${visits.length} из ${desired} сеансов. Это часть примера курса; интервалы не сокращены.`);}
  base.procedures.push({...p,selectionKey:s.key,variantId:v?.id||'',plannedCount:visits.length,requestedCount:desired,regions:s.regions});
 }
 base.visits=[...consultations.values(),...scheduled].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 base.procedure=base.procedures[0]||null;
 if(scheduled.length){base.status='draft';base.bufferStart=scheduled.map(v=>v.date).sort().at(-1);base.bufferDays=daysBetween(base.bufferStart,input.date);}
 if(base.procedures.length>1)base.messages.push('Визиты разнесены во времени. Совместимость и последовательность выбранных процедур нужно подтвердить у врача.');
 if(base.pending.length)base.messages.push('Часть выбранных услуг вынесена в список для обсуждения: их даты согласует специалист.');
 if(!base.visits.length)consultation('consult-cosmetology');
 if(!base.visits.length)base.visits=[...consultations.values()];
 return base;
}
export function planText(plan){
 return ['Нувель • Бьюти-планер',`${plan.eventName} — ${formatDate(plan.eventDate,{year:'numeric'})}`,'','ПРЕДВАРИТЕЛЬНЫЙ ПЛАН ДЛЯ ОБСУЖДЕНИЯ С ВРАЧОМ',...plan.messages.map(m=>`• ${m}`),'',...plan.visits.map(v=>`${formatDate(v.date)} — ${v.title}${v.session?` (${v.session}/${v.total})`:''}${v.variantId?` · ${v.description}`:''}`),...(plan.pending.length?['','ОБСУДИТЬ С ВРАЧОМ — ДАТЫ ПОСЛЕ КОНСУЛЬТАЦИИ',...plan.pending.map(p=>`${p.title}: ${p.reason}`)]:[]),'',...plan.procedures.map(p=>`${p.title}: ${p.recovery}. Запас до события — ${p.bufferDays} дней. ${p.recoveryDetail}`),'',CLINICAL_NOTE].join('\n');
}
function escapeICS(s){return String(s).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
function foldICS(line){const encoder=new TextEncoder();let lines=[],part='';for(const char of line){if(encoder.encode(part+char).length>73){lines.push(part);part=' ';}part+=char;}lines.push(part);return lines.join('\r\n');}
export function exportCalendar(plan,now=new Date()){
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const events=[...plan.visits,{id:'event',kind:'event',date:plan.eventDate,title:plan.eventName,description:'Ваш особенный день.'}];
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nouvelle Clinic//Beauty Planner//RU','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Нувель — предварительный план'];
 for(const v of events)lines.push('BEGIN:VEVENT',`UID:${v.id}-${v.date}-${plan.eventDate}@nouvelle-beauty-planner`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${v.date.replaceAll('-','')}`,`DTEND;VALUE=DATE:${addDays(v.date,1).replaceAll('-','')}`,`SUMMARY:${escapeICS(v.kind==='event'?v.title:`Обсудить: ${v.title}`)}`,`DESCRIPTION:${escapeICS(v.kind==='event'?v.description:`${v.description}\nПредварительная дата. Запись не подтверждена.\n${plan.note}`)}`,'STATUS:TENTATIVE','TRANSP:TRANSPARENT','END:VEVENT');
 lines.push('END:VCALENDAR');return lines.map(foldICS).join('\r\n')+'\r\n';
}
