export const VERSION = 'mnemos-1.1.0';
export const ALG_VERSION = 'macro-adaptativo-1.0';
export const AREAS: Record<string,string[]> = {
 'Clínica Médica':['Cardiologia','Pneumologia','Nefrologia','Gastroenterologia','Hepatologia','Endocrinologia','Infectologia','Hematologia','Reumatologia','Neurologia','Dermatologia','Geriatria','Oncologia'],
 'Pediatria':['Neonatologia','Puericultura','Crescimento e Desenvolvimento','Imunizações','Aleitamento Materno','Nutrição','Infectologia Pediátrica','Pneumologia Pediátrica','Gastroenterologia Pediátrica','Emergências Pediátricas'],
 'Cirurgia Geral':['Trauma','Abdome Agudo','Perioperatório','Cirurgia Digestiva','Cirurgia Vascular','Cirurgia Torácica','Hérnias','Urologia','Queimaduras','Oncologia Cirúrgica'],
 'Ginecologia e Obstetrícia':['Pré-natal','Trabalho de Parto','Puerpério','Síndromes Hipertensivas','Diabetes Gestacional','Hemorragias Obstétricas','Vitalidade Fetal','Anticoncepção','Amenorreia','Sangramento Uterino Anormal','Endometriose','Climatério','Mastologia','Oncologia Ginecológica'],
 'Saúde Coletiva':['SUS','Atenção Primária','Epidemiologia','Bioestatística','Testes Diagnósticos','Vigilância em Saúde','Políticas Públicas','Ética Médica','Rastreamentos'],
 'Psiquiatria':['Transtornos do Humor','Ansiedade','Psicoses','Transtornos de Personalidade','Neurodesenvolvimento','Psicofarmacologia','Dependência Química','Emergências Psiquiátricas','Saúde Mental Perinatal'],
 'Urgência e Emergência':['PCR','Arritmias','Choque','Sepse','Síndrome Coronariana Aguda','AVC','Insuficiência Respiratória','Distúrbios Hidroeletrolíticos','Intoxicações','Síndromes Toxicológicas','Politrauma']
};
export const KINDS=['Estudo inicial','Revisão teórica','Revisão por questões','Recuperação ativa','Flashcards','Palácio da memória','Simulado','Correção de erros'];
export const ERROR_KINDS=['Desconhecimento','Esquecimento','Confusão conceitual','Interpretação','Desatenção','Raciocínio clínico','Falta de atualização','Acerto por chute','Gestão inadequada do tempo'];
export const DEFAULT_CONFIG = { name:'Milena', start:'2027-02-01', end:'2027-09-30', hours:[6,4,4,4,4,4,0], restDays:[6], unavailable:[] as string[], dailyGoal:40, weeklyGoal:300, topicGoal:200, mockQuestions:100, mockDay:0, mockEvery:1, mockMinutes:180, correctionMinutes:60, buffer:0.15, intervals:[1,2,3,5,7,15,30,45], weights:[30,25,20,15,10], institutions:['UEL','FAMEMA','HRPP'], target:80, theme:'light', accent:'ocean', notifications:true, examDates:[] as {institution:string,date:string}[], maxHighIncidence:21, avgMinutes:2, avgCorrection:1 };
export type Config=typeof DEFAULT_CONFIG;
export type Row={id:string;[key:string]:any};
export type Topic=Row & {name:string;area:string;specialty:string;macro:string;subtopic:string;priority:string;goal:number;archived:boolean;notes:string;secondarySpecialties:string[]};
export type Session=Row & {topicId:string;date:string;type:string;total:number;correct:number;annulled:number;unique:number|null;repeat:number|null;uniqueCorrect:number|null;repeatCorrect:number|null;guessed:number;certain:number|null;unsure:number|null;minutes:number;correctionMinutes:number;difficulty:number|null;recall:number|null;institution:string;platform:string;notes:string;examId?:string|null;eventId?:string|null};
export const TABLES=['topics','exams','events','sessions','questions','attempts','reviews','errors','cards','card_history','palaces','loci','incidence','attachments','audit'] as const;
export type TableName=typeof TABLES[number];
export type Data={config:Config;revision:string;user?:{name:string;email:string};topics:Topic[];sessions:Session[];[key:string]:any};
export function emptyData():Data {return Object.assign({config:structuredClone(DEFAULT_CONFIG),revision:'0'},Object.fromEntries(TABLES.map(t=>[t,[]]))) as Data;}
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const addDays=(date:string,n:number)=>{const d=new Date(date+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10);};
export const daysBetween=(a:string,b:string)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000);
export const weekday=(d:string)=>new Date(d+'T12:00:00Z').getUTCDay();
export const fmtDate=(d:string)=>d?d.split('-').reverse().join('/'):'—';
export const sum=(xs:any[],key:string)=>xs.reduce((s,x)=>s+(Number(x[key])||0),0);
export const pct=(c:number,n:number)=>n>0?c/n*100:null;
export const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
export const uid=()=>crypto.randomUUID();
export function metrics(s:Session[]) {
 const total=sum(s,'total'), correct=sum(s,'correct'), annulled=sum(s,'annulled'),valid=total-annulled;
 const u=s.filter(x=>x.unique!=null),r=s.filter(x=>x.repeat!=null),uc=s.filter(x=>x.uniqueCorrect!=null&&x.unique!=null),rc=s.filter(x=>x.repeatCorrect!=null&&x.repeat!=null);
 return {total,correct,annulled,valid,wrong:valid-correct,accuracy:pct(correct,valid),minutes:sum(s,'minutes')+sum(s,'correctionMinutes'),unique:sum(u,'unique'),repeat:sum(r,'repeat'),unclassified:valid-sum(u,'unique')-sum(r,'repeat'),uniqueAccuracy:pct(sum(uc,'uniqueCorrect'),sum(uc,'unique')),repeatAccuracy:pct(sum(rc,'repeatCorrect'),sum(rc,'repeat')),studied:new Set(s.map(x=>x.topicId)).size};
}
export function sessionDefaults(topicId='',date=today()):Session {return {id:uid(),topicId,date,type:'Estudo inicial',total:0,correct:0,annulled:0,unique:null,repeat:null,uniqueCorrect:null,repeatCorrect:null,guessed:0,certain:null,unsure:null,minutes:0,correctionMinutes:0,difficulty:null,recall:null,institution:'',platform:'',notes:''};}
export function validDate(v:any){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;}
function integer(v:any,min:number,max:number,name:string){if(!Number.isInteger(v)||v<min||v>max)throw new Error(`${name}: informe um inteiro entre ${min} e ${max}.`);}
export function validateSession(s:Session,topics:Topic[]){
 if(!topics.some(t=>t.id===s.topicId))throw new Error('Selecione um tema válido.');if(!validDate(s.date))throw new Error('Data de estudo inválida.');if(!KINDS.includes(s.type))throw new Error('Tipo de estudo inválido.');
 integer(s.total,0,10000,'Questões');integer(s.annulled,0,s.total,'Anuladas'); const v=s.total-s.annulled;integer(s.correct,0,v,'Acertos');integer(s.guessed,0,s.correct,'Acertos por chute');integer(s.minutes,0,1440,'Tempo de estudo');integer(s.correctionMinutes,0,1440-s.minutes,'Tempo de correção');
 if(s.unique!=null)integer(s.unique,0,v,'Inéditas');if(s.repeat!=null)integer(s.repeat,0,v,'Repetidas');if(s.unique!=null&&s.repeat!=null&&s.unique+s.repeat!==v)throw new Error('Inéditas + repetidas devem somar as questões válidas.');
 if(s.uniqueCorrect!=null){if(s.unique==null)throw new Error('Informe a quantidade de inéditas.');integer(s.uniqueCorrect,0,Math.min(s.unique,s.correct),'Acertos em inéditas');if(s.correct-s.uniqueCorrect>v-s.unique)throw new Error('Acertos em inéditas incompatíveis com o total.');}
 if(s.repeatCorrect!=null){if(s.repeat==null)throw new Error('Informe a quantidade de repetidas.');integer(s.repeatCorrect,0,Math.min(s.repeat,s.correct),'Acertos em repetidas');if(s.correct-s.repeatCorrect>v-s.repeat)throw new Error('Acertos em repetidas incompatíveis com o total.');}
 if(s.uniqueCorrect!=null&&s.repeatCorrect!=null&&s.uniqueCorrect+s.repeatCorrect!==s.correct)throw new Error('Acertos inéditos + repetidos devem somar os acertos totais.');
 if(s.certain!=null)integer(s.certain,0,s.correct,'Acertos seguros');if(s.unsure!=null)integer(s.unsure,0,s.correct,'Acertos com dúvida');if((s.certain??0)+(s.unsure??0)+s.guessed>s.correct)throw new Error('A soma dos graus de confiança ultrapassa os acertos.');
 if(s.difficulty!=null)integer(s.difficulty,1,5,'Dificuldade');if(s.recall!=null)integer(s.recall,0,3,'Recuperação sem consulta');if(!s.total&&!s.minutes&&!s.correctionMinutes&&s.recall===null)throw new Error('Informe duração ou recuperação ativa para uma sessão sem questões.');return s;
}
export function validateConfig(c:Config){
 if(typeof c.name!=='string'||!c.name.trim()||c.name.length>100)throw new Error('Informe um nome de até 100 caracteres.');
 if(!validDate(c.start)||!validDate(c.end)||c.end<c.start||daysBetween(c.start,c.end)>1095)throw new Error('Período inválido (máximo de três anos).');
 if(!Array.isArray(c.hours)||c.hours.length!==7||c.hours.some(n=>!Number.isFinite(n)||n<0||n>16)||!c.hours.some(n=>n>0))throw new Error('Informe as horas disponíveis nos sete dias.');
 if(!Array.isArray(c.intervals)||c.intervals.length!==8||c.intervals.some(n=>!Number.isInteger(n)||n<1||n>365))throw new Error('Defina oito intervalos válidos entre 1 e 365 dias.');
 if(!Array.isArray(c.weights)||c.weights.length!==5||c.weights.some(n=>!Number.isFinite(n)||n<0)||c.weights.reduce((a,b)=>a+b,0)===0)throw new Error('Pesos de prioridade inválidos.');
 if(!Array.isArray(c.restDays)||c.restDays.some(n=>!Number.isInteger(n)||n<0||n>6))throw new Error('Dias de descanso inválidos.');if(!Array.isArray(c.unavailable)||c.unavailable.some(d=>!validDate(d)))throw new Error('Datas indisponíveis inválidas.');
 if(!Array.isArray(c.institutions)||c.institutions.length>30||c.institutions.some(x=>typeof x!=='string'||!x.trim()))throw new Error('Instituições inválidas.');if(!Array.isArray(c.examDates)||c.examDates.some(x=>!validDate(x.date)||typeof x.institution!=='string'))throw new Error('Datas de provas inválidas.');
 for(const k of ['dailyGoal','weeklyGoal','topicGoal','mockQuestions','mockMinutes','correctionMinutes','maxHighIncidence'] as const)integer(c[k],1,10000,k);integer(c.mockDay,0,6,'Dia do simulado');integer(c.mockEvery,1,12,'Frequência dos simulados');
 if(!Number.isFinite(c.buffer)||c.buffer<0||c.buffer>.75)throw new Error('Margem de imprevistos inválida.');if(!Number.isFinite(c.target)||c.target<1||c.target>100)throw new Error('Meta de acertos inválida.');
 if(!Number.isFinite(c.avgMinutes)||c.avgMinutes<.1||c.avgMinutes>30||!Number.isFinite(c.avgCorrection)||c.avgCorrection<0||c.avgCorrection>30)throw new Error('Tempo médio por questão inválido.');if(!['light','dark'].includes(c.theme)||!['ocean','moss','fuchsia'].includes(c.accent))throw new Error('Tema visual inválido.');return c;
}
export const initialInterval=(p:number,c:Config)=>c.intervals[p<40?0:p<50?1:p<60?2:p<70?3:p<80?4:p<90?5:p<95?6:7];
export function capacity(date:string,c:Config){return c.restDays.includes(weekday(date))||c.unavailable.includes(date)?0:Math.floor(c.hours[weekday(date)]*60*(1-c.buffer));}
export function eventLoad(events:Row[],date:string,exclude?:string){return sum(events.filter(e=>e.date===date&&e.status!=='cancelled'&&e.status!=='done'&&e.id!==exclude),'minutes');}
export function feasible(date:string,minutes:number,c:Config,events:Row[]=[],allocated:Record<string,number>={},exclude?:string){let d=date<c.start?c.start:date;for(let i=0;i<1100&&d<=c.end;i++,d=addDays(d,1))if(capacity(d,c)-eventLoad(events,d,exclude)-(allocated[d]||0)>=minutes)return d;return null;}
export function topicStats(topic:Topic,data:Data,asOf=today()){
 const sessions=data.sessions.filter((s:Session)=>s.topicId===topic.id&&s.date<=asOf).sort((a:Session,b:Session)=>a.date.localeCompare(b.date)||(a.createdAt||a.id).localeCompare(b.createdAt||b.id));
 const m=metrics(sessions),days=[...new Set(sessions.map((s:Session)=>s.date))],last=sessions.at(-1),scored=sessions.filter(s=>s.total>s.annulled),lastScored=scored.at(-1),lastDate=last?.date||null,lastDay=lastScored?.date;
 const lastSessions=scored.filter(s=>s.date===lastDay),lm=metrics(lastSessions),historic=m.accuracy??0,lastP=lm.accuracy;let operational=lastP===null?(last?.recall==null?0:last.recall/3*70):lastP;const explanations:string[]=[];
 if(lastP!==null&&days.length>1){operational=.8*lastP+.2*historic;explanations.push(`Último dia ${lastP.toFixed(1)}%; histórico ${historic.toFixed(1)}% (pesos 80/20).`);}if(lastP!==null&&days.length===1)explanations.push(`Regra inicial para ${lastP.toFixed(1)}% de acertos no dia.`);
 const guesses=sum(lastSessions,'guessed');if(guesses&&lm.valid){operational-=guesses/lm.valid*35;explanations.push(`${guesses} acertos por chute reduzem o indicador operacional.`);}const novelty=lm.uniqueAccuracy;if(novelty!==null){operational=.8*operational+.2*novelty;explanations.push(`Desempenho inédito informado: ${novelty.toFixed(1)}%.`);}
 const recall=last?.recall;if(recall!=null&&recall<2){operational*=recall===0?.65:.85;explanations.push('Recuperação sem consulta limitada: intervalo reduzido.');}if(last?.difficulty!=null&&last.difficulty>=4){operational-=5;explanations.push('Dificuldade percebida elevada.');}let interval=initialInterval(clamp(operational),data.config);
 if(lm.valid>0&&lm.valid<15){interval=Math.min(interval,3);explanations.push(`Amostra pequena (${lm.valid} questões no dia): máximo de 3 dias.`);}else if(lm.valid<30&&lm.valid>=15&&operational>=90){interval=Math.min(interval,15);explanations.push('Amostra abaixo de 30 questões: intervalo limitado a 15 dias.');}
 const previous=metrics(scored.filter(s=>s.date!==lastDay)),drop=lastP!==null&&previous.accuracy!==null&&previous.valid>=30&&previous.accuracy-lastP>=20;if(drop){interval=Math.min(interval,lastP!<40?1:3);explanations.push(`Queda de ${(previous.accuracy!-lastP!).toFixed(1)} pontos percentuais: reforço próximo.`);}
 const err=data.errors.filter((e:Row)=>e.topicId===topic.id&&!['Consolidado','Arquivado'].includes(e.status)),recurrence=err.reduce((s:number,e:Row)=>s+Math.max(0,(e.recurrences||1)-1),0);if(recurrence){interval=Math.max(1,Math.floor(interval/(1+Math.min(recurrence,5)*.15)));explanations.push(`${recurrence} reincidências ativas encurtam a revisão.`);}
 const incidence=data.incidence.filter((i:Row)=>i.topicId===topic.id&&data.config.institutions.includes(i.institution)),institutions=Array.from(new Set(incidence.map((i:Row)=>i.institution)));let frequency:number|null=null;if(incidence.length){const denom=sum(incidence,'examTotal');frequency=denom?clamp(sum(incidence,'count')/denom*100):null;}
 if(frequency!==null&&frequency>=5){interval=Math.min(interval,data.config.maxHighIncidence);explanations.push(`Incidência cadastrada ${frequency.toFixed(1)}%: teto de ${data.config.maxHighIncidence} dias.`);}const dailyPerf=days.map(d=>metrics(scored.filter(s=>s.date===d))),consistent=dailyPerf.filter(x=>x.uniqueAccuracy!==null&&x.uniqueAccuracy>=90&&x.unique>=15).length>=3;
 if(consistent&&!drop){interval=Math.min(90,Math.round(interval*1.25));explanations.push('Três dias fortes em questões inéditas permitem progressão de 25%.');}if(frequency!==null&&frequency>=5)interval=Math.min(interval,data.config.maxHighIncidence);const nextExam=data.config.examDates.map(x=>x.date).filter(d=>d>=asOf).sort()[0]||data.config.end;if(daysBetween(asOf,nextExam)<=21){interval=Math.min(interval,7);explanations.push('Reta final: manutenção em até 7 dias.');}
 let mastery=last?clamp(operational*Math.min(1,.45+m.valid/150*.55)):0;if(m.valid<30||days.length<3)mastery=Math.min(mastery,74);const elapsed=lastDate?Math.max(0,daysBetween(lastDate,asOf)):0,risk=last?clamp(elapsed/Math.max(interval,1)*60+(100-mastery)*.25):null,overdueBase=lastDate?addDays(lastDate,interval):null,late=overdueBase?Math.max(0,daysBetween(overdueBase,asOf)):0;
 const vals=[frequency===null?null:clamp(frequency*10),last?100-mastery:null,risk,last?clamp(late*10):null,clamp(recurrence*20)];let w=0,p=0;vals.forEach((v,i)=>{if(v!==null){w+=data.config.weights[i];p+=v*data.config.weights[i];}});let priority=clamp((w?p/w:0)+({S:10,A:5,B:0,C:-5}[topic.priority]||0));if(drop)priority=Math.max(priority,80);
 let label='Não estudado';if(last)label=m.valid<15?'Contato inicial':mastery<60?'Em aprendizagem':mastery<75?'Em consolidação':mastery<85?'Bom domínio':consistent?'Domínio consistente':'Bom domínio';if(label==='Domínio consistente'&&elapsed>interval*.75)label='Manutenção';
 const macroTopics=data.topics.filter(t=>t.area===topic.area&&t.macro===topic.macro);const macroTotal=metrics(data.sessions.filter(s=>s.date<=asOf&&macroTopics.some(t=>t.id===s.topicId))).total;const macroGoal=macroTopics.find(t=>t.name===topic.macro)?.goal||topic.goal;
 return {...m,macroTotal,macroGoal,sessions,days:days.length,lastDate,firstDate:days[0]||null,lastReview:sessions.filter(s=>s.type!=='Estudo inicial').at(-1)?.date||null,lastAccuracy:lastP,interval,mastery:Math.round(mastery),risk:risk===null?null:Math.round(risk),riskLabel:risk===null?'Sem histórico':risk<20?'Muito baixo':risk<40?'Baixo':risk<60?'Moderado':risk<80?'Elevado':'Crítico',priority:Math.round(priority),priorityCoverage:vals.filter(x=>x!==null).length/5,missingIncidence:frequency===null,frequency,institutions,label,drop,explanations,rawDate:overdueBase,reviewCount:days.filter(d=>d!==days[0]).length};
}
export function reviewsFor(data:Data,asOf=today()){
 const pending=data.topics.filter(t=>!t.archived).map(topic=>({topic,...topicStats(topic,data,asOf)})).filter(r=>r.rawDate);pending.sort((a,b)=>b.priority-a.priority||a.rawDate!.localeCompare(b.rawDate!));const allocated:Record<string,number>={};
 return pending.map(r=>{const override=data.reviews.find((v:Row)=>v.topicId===r.topic.id),lastSession=r.sessions.at(-1),manual=override&&override.sourceSessionId===lastSession?.id?override.date:null,requested=manual||r.rawDate!,duration=Math.round((r.lastAccuracy!==null&&r.lastAccuracy<60?25:15)*(data.config.avgMinutes+data.config.avgCorrection)),date=feasible(requested<asOf?asOf:requested,duration,data.config,data.events,allocated);if(date)allocated[date]=(allocated[date]||0)+duration;const reasons=[...r.explanations];if(manual)reasons.push(`Data manual solicitada: ${fmtDate(manual)}.`);if(date&&date!==requested)reasons.push(`Ajustado de ${fmtDate(requested)} para ${fmtDate(date)} por atraso, descanso ou capacidade disponível.`);if(!date)reasons.push('Sem capacidade até o fim da preparação. Ajuste a agenda; nenhuma revisão foi criada após a data final.');return {...r,id:'review-'+r.topic.id,date,originalDate:requested,minutes:duration,questions:Math.round(duration/(data.config.avgMinutes+data.config.avgCorrection)),reasons,manual:!!manual,overdue:requested<asOf};});
}
// Integrated planning: short first passes, protected recall capacity and weekly mocks.
export function planSchedule(data:Data,asOf=today()){
 const c=data.config,start=asOf>c.start?asOf:c.start;
 const old=data.events.filter((e:Row)=>e.generated&&e.status==='pending'&&!data.sessions.some(s=>s.eventId===e.id));
 const retained=data.events.filter((e:Row)=>!old.some((x:Row)=>x.id===e.id));
 const proposed:Row[]=[],allocated:Record<string,number>={};let unmet=0;const warnings:string[]=[];
 const free=(d:string)=>Math.max(0,capacity(d,c)-eventLoad(retained,d)-(allocated[d]||0));
 const put=(e:Omit<Row,'id'>)=>{allocated[e.date]=(allocated[e.date]||0)+e.minutes;proposed.push({...e,id:uid(),generated:true,status:'pending'});};
 const dates:string[]=[];for(let d=start;d<=c.end;d=addDays(d,1))dates.push(d);
 const rotation=['UEL','HRPP','FAMEMA','Integrado'];
 for(const d of dates)if(weekday(d)===c.mockDay&&Math.floor(daysBetween(c.start,d)/7)%c.mockEvery===0&&!retained.some((e:Row)=>e.date===d&&e.type==='Simulado')){
 const n=Math.floor(daysBetween(c.start,d)/7)/c.mockEvery,style=rotation[n%4],minutes=c.mockMinutes+c.correctionMinutes;
 if(free(d)>=minutes)put({title:'Simulado · '+style+' · '+c.mockQuestions+' questões + correção',date:d,type:'Simulado',minutes,questions:c.mockQuestions});else{unmet++;warnings.push('Simulado sem capacidade em '+fmtDate(d)+'.');}}
 const pending=reviewsFor({...data,events:[...retained,...proposed]},asOf);
 for(const r of pending){if(r.date)allocated[r.date]=(allocated[r.date]||0)+r.minutes;else unmet++;}
 const studied=new Set(data.sessions.filter(s=>s.date<=asOf).map(s=>s.topicId));
 const already=new Set(retained.filter((e:Row)=>e.status==='pending'&&e.type==='Estudo inicial').map((e:Row)=>e.topicId));
 const queue=data.topics.filter(t=>!t.archived&&!studied.has(t.id)&&!already.has(t.id));
 const count=queue.length;
 const normalize=(v:string)=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const families=[['hipertens','pre-eclamps','eclamps','pressao arterial','mapa','mrpa'],['diabet','glicem','insulina','cetoacid'],['asma','dpoc','bronquiol','pneumonia','respirator','gasometr','ventilac'],['hemorrag','choque','transfus','coagul','trauma','atls'],['sifilis','hiv','toxoplasm','congenit','transmissao vertical'],['apendic','colecist','colang','pancreat','diverticul','obstrucao intestinal','invaginacao','ectopica'],['depress','bipolar','ansiedade','psicos','suicid','psiquiatr','antidepress'],['crescimento','desenvolvimento','puericultura','tdah','autismo','puberdade'],['vacina','imuniz'],['epidemiolog','bioestat','sensibilidade','especificidade','prevalencia','incidencia'],['renal','nefro','eletrolit','potassem','natrem'],['sus','atencao primaria','saude coletiva','financiamento','vigilancia']];
 const group=(t:Topic)=>{const v=normalize(t.name+' '+t.macro+' '+t.specialty),i=families.findIndex(f=>f.some(k=>v.includes(k)));return i>=0?'integrado-'+i:normalize(t.area+' '+t.specialty+' '+t.macro);};
 const rank=(t:Topic)=>({S:4,A:3,B:2,C:1}[t.priority]||2);
 const duration=(t:Topic)=>rank(t)>=3?30:rank(t)===2?25:20;
 const buckets=new Map<string,Topic[]>();for(const t of queue){const k=group(t);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k)!.push(t);}
 for(const v of buckets.values())v.sort((a,b)=>rank(b)-rank(a)||a.macro.localeCompare(b.macro)||a.name.localeCompare(b.name));
 const regular=dates.filter(d=>weekday(d)!==c.mockDay&&capacity(d,c)>0);
 const cutoff=addDays(start,Math.floor(Math.max(0,daysBetween(start,c.end))*.75));
 const early=regular.filter(d=>d<=cutoff),late=regular.filter(d=>d>cutoff);
 let remaining=count;let lastKey='';
 for(const d of [...early,...late]){
 if(!remaining)break;
 const limit=Math.min(free(d),Math.floor(capacity(d,c)*.70));let used=0;
 // Keep a related block together; rotate blocks between days.
 let key=[...buckets.keys()].filter(k=>buckets.get(k)!.length).sort((a,b)=>rank(buckets.get(b)![0])-rank(buckets.get(a)![0])||buckets.get(b)!.length-buckets.get(a)!.length).find(k=>k!==lastKey)||[...buckets.keys()].find(k=>buckets.get(k)!.length);
 while(key&&remaining){let list=buckets.get(key)!;let i=list.findIndex(t=>duration(t)<=limit-used);
 if(i<0){key=[...buckets.keys()].find(k=>buckets.get(k)!.some(t=>duration(t)<=limit-used));if(!key)break;list=buckets.get(key)!;i=list.findIndex(t=>duration(t)<=limit-used);}
 const t=list.splice(i,1)[0],minutes=duration(t);put({topicId:t.id,title:t.name,date:d,type:'Estudo inicial',minutes,questions:Math.min(rank(t)>=3?5:3,c.topicGoal)});used+=minutes;remaining--;lastKey=key;
 if(!list.length)key=[...buckets.keys()].find(k=>buckets.get(k)!.some(t=>duration(t)<=limit-used));
 }
 }
 unmet+=remaining;
 const first=proposed.filter(e=>e.type==='Estudo inicial'),last=first.map(e=>e.date).sort().at(-1);
 warnings.push((count-remaining)+' de '+count+' temas inéditos programados'+(last?' até '+fmtDate(last):'')+'. Sessões iniciais de 20–30 minutos incluem questões curtas; não equivalem a domínio.');
 if(last&&last>cutoff)warnings.push('A primeira exposição ultrapassa os 75% iniciais do período; considere ampliar a disponibilidade.');
 if(remaining)warnings.push(remaining+' temas não couberam: amplie a carga ou o período. Nenhum tema foi excluído.');
 warnings.push('Até 70% da capacidade regular é destinada a temas novos; o restante protege revisões e recuperação ativa. Revisões reais surgem após registrar estudos, sem duplicar eventos.');
 return {old,proposed,retained,warnings,unmet,totalMinutes:sum(proposed,'minutes')};
}
export function cardSchedule(card:Row,rating:number,date:string,c:Config){integer(rating,0,3,'Resposta');let interval=rating===0?1:rating===1?Math.max(1,Math.round((card.interval||1)*1.2)):rating===2?Math.max(3,Math.round((card.interval||1)*2.2)):Math.max(5,Math.round((card.interval||1)*2.8));interval=Math.min(interval,90);return {...card,interval,due:feasible(addDays(date,interval),1,c,[]),lastReview:date,repetitions:(card.repetitions||0)+1,lapses:(card.lapses||0)+(rating===0?1:0)};}
export function seedTopics(goal=200):Topic[]{const out:Topic[]=[];for(const [area,specs]of Object.entries(AREAS))for(const specialty of specs)out.push({id:uid(),area,specialty,name:specialty,macro:specialty,subtopic:'',priority:'B',goal,notes:'',archived:false,secondarySpecialties:[]});const cardio=out.find(t=>t.specialty==='Cardiologia');if(cardio){cardio.name='Insuficiência cardíaca';cardio.macro='Insuficiência cardíaca';}return out;}
export function rowsCSV(rows:Row[],columns?:string[]){const keys=columns||[...new Set(rows.flatMap(Object.keys))],enc=(v:any)=>'"'+String(v??'').replaceAll('"','""')+'"';return '\ufeff'+keys.map(enc).join(';')+'\r\n'+rows.map(r=>keys.map(k=>enc(r[k])).join(';')).join('\r\n');}
export function parseCSV(text:string){const sep=(text.split(/\r?\n/)[0].match(/;/g)||[]).length>(text.split(/\r?\n/)[0].match(/,/g)||[]).length?';':',',rows:string[][]=[];let row:string[]=[],cell='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(q&&text[i+1]==='"'){cell+='"';i++;}else q=!q;}else if(c===sep&&!q){row.push(cell);cell='';}else if((c==='\n'||c==='\r')&&!q){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(Boolean))rows.push(row);row=[];cell='';}else cell+=c;}if(q)throw new Error('CSV com aspas não fechadas.');row.push(cell);if(row.some(Boolean))rows.push(row);if(rows.length<2)throw new Error('A planilha deve conter cabeçalho e ao menos uma linha.');const headers=rows.shift()!.map(h=>h.replace(/^\ufeff/,'').trim());if(new Set(headers).size!==headers.length)throw new Error('Cabeçalhos duplicados.');return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));}
export function icsFor(events:Row[]){const esc=(s:string)=>s.replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MNEMOS//Estudos//PT-BR','CALSCALE:GREGORIAN',...events.filter(e=>e.date).flatMap(e=>['BEGIN:VEVENT',`UID:${e.id}@mnemos`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'')}`,`DTSTART;VALUE=DATE:${e.date.replaceAll('-','')}`,`DTEND;VALUE=DATE:${addDays(e.date,1).replaceAll('-','')}`,`SUMMARY:${esc(e.title||e.topic?.name||'Revisão')}`,`DESCRIPTION:${esc(`${e.minutes||0} minutos. ${e.type||'Revisão'}`)}`,'END:VEVENT']),'END:VCALENDAR'].join('\r\n');}
