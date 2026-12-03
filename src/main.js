import {sample,tts,dict,SET,saveSet,DEF} from './adapters.js';

{
const SC=[
 ["small","دردشة مع حد لسه متعرف عليه","Small talk: you just met Amado at a business dinner. Chat about work, life in Cairo, travel, hobbies."],
 ["meet","اجتماع شغل مع مدير أجنبي","A weekly management meeting. You are the foreign CEO asking Amado (IT Manager) for an update on IT projects, budget and risks."],
 ["vendor","تفاوض مع مورّد","You are a sales rep from a network equipment vendor. Amado is negotiating price, delivery and support terms for firewalls and switches."],
 ["incident","شرح عطل للإدارة","There was an internet/VPN outage this morning. You are a non-technical director asking Amado what happened, impact and how to prevent it. Push for simple explanations."],
 ["support","مكالمة دعم فني أجنبي","You are a support engineer at a vendor's global support line. Amado calls about a problem with a firewall/PBX. Ask diagnostic questions."],
 ["interview","مقابلة عمل","You are interviewing Amado for a senior IT Manager role at an international company. Ask about experience, leadership and challenges."],
 ["airport","مطار وجوازات","You are an airport check-in agent, then a passport officer. Ask about the trip, baggage, purpose of visit."],
 ["hotel","فندق وحجز","You are a hotel front-desk receptionist abroad. Handle check-in, a room problem, and questions about the area."],
 ["restaurant","مطعم وتسوق","You are a waiter at a restaurant abroad; later a shop assistant. Take the order, recommend dishes, handle the bill."],
 ["directions","تسأل على الطريق","You are a local stranger in London. Amado asks for directions, transport, and recommendations."],
 ["doctor","صيدلية ودكتور في السفر","You are a pharmacist abroad. Amado describes a minor problem (headache, cold). Ask simple questions."],
 ["free","كلام حر في أي موضوع","Free conversation. Ask Amado what he wants to talk about and follow his interests naturally."]
];
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opts=SC.map(s=>`<option value="${s[0]}">${s[1]}</option>`).join('');
$('#scen').innerHTML=opts;$('#lscen').innerHTML=opts;
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('nav button,.view').forEach(x=>x.classList.remove('on'));b.classList.add('on');$('#'+b.dataset.v).classList.add('on');if(b.dataset.v==='prog')renderProg();if(b.dataset.v==='words')renderWords()});


let P={sessions:[],phrases:[],stage:0,graduated:false};
const STAGES=["البداية","بتتحرك","واثق","قوي","ممتاز"];
const stageOf=a=>a>=85?4:a>=75?3:a>=60?2:a>=40?1:0;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};

async function save(){try{localStorage.setItem('speakup',JSON.stringify(P))}catch(e){}}
async function load(){
  try{const l=localStorage.getItem('speakup');if(l)P=Object.assign(P,JSON.parse(l))}catch(e){}
}
(async()=>{
  await load();
  setupSettings();
  if(!SET.apiKey){document.querySelector('nav button[data-v=set]').click()}
  dict.onPartial(({text})=>{$('#partial').textContent=(heard?heard+' ':'')+text});
  dict.onFinal(({text})=>{heard+=(heard?' ':'')+text;$('#partial').textContent=heard});
  dict.onState(({state,reason})=>{listening=state==='listening';$('#mic').classList.toggle('live',listening);
    if(state==='idle'&&reason==='ended'&&scen&&!busy){const t=heard;heard='';$('#partial').textContent='';if(t.trim())sendMine(t);else $('#st').textContent='ماسمعتش حاجة — دوس الميكروفون وجرّب تاني.'}});
})();

function errMsg(e){if(e&&e.code==='timeout')return 'الرد اتأخر أكتر من 30 ثانية. اتأكد من النت وجرّب تاني.';if(e&&e.code==='net')return 'مشكلة اتصال: '+(e.message||'');if(e&&e.code==='no_key')return 'حط المفتاح في «الإعدادات» الأول.';if(e&&e.code==='busy')return 'وصلت لحد الاستخدام المجاني. استنى دقيقة وكمّل. ('+((e.message||'').slice(0,120))+')';if(e&&e.code==='api')return 'خطأ من خدمة الذكاء الاصطناعي: '+e.message;return 'مفيش إنترنت أو حصلت مشكلة. جرّب تاني.'}
function setupSettings(){
  const show=()=>{const p=$('#prov').value;$('#keyhelp').textContent=p==='gemini'?'مجاني: افتح aistudio.google.com بحساب جوجل ← Get API key ← Create API key، وانسخه هنا.':p==='claude'?'مفتاح مدفوع من platform.claude.com ← Settings ← API keys.':'';$('#cm').placeholder=DEF[p][0];$('#em').placeholder=DEF[p][1]};
  $('#prov').value=SET.provider==='claude'?'claude':'gemini';$('#key').value=SET.apiKey;$('#cm').value=SET.chatModel;$('#em').value=SET.evalModel;$('#hf').checked=SET.handsFree;$('#slow').checked=SET.slow;show();
  $('#prov').onchange=()=>{$('#cm').value='';$('#em').value='';show()};
  $('#ssave').onclick=async()=>{SET.provider=$('#prov').value;SET.apiKey=$('#key').value.trim();SET.chatModel=$('#cm').value.trim();SET.evalModel=$('#em').value.trim();SET.handsFree=$('#hf').checked;SET.slow=$('#slow').checked;saveSet();
    $('#sst').textContent='بيجرّب…';try{const r=await sample.json('Reply only with this JSON: {"ok":true}');$('#sst').textContent=r&&r.ok?'تمام — شغال. روح «كلّمني» وابدأ.':'اتحفظ.'}catch(e){$('#sst').textContent=errMsg(e)}};
  $('#export').onclick=()=>{$('#bk').value=JSON.stringify(P)};
  $('#import').onclick=()=>{try{const v=JSON.parse($('#bk').value);if(Array.isArray(v.sessions)){P=Object.assign(P,v);save();$('#sst').textContent='رجعت بياناتك.'}}catch(e){$('#sst').textContent='النص ده مش نسخة صحيحة.'}};
}
const say=(text,o={})=>tts?tts.speak(text,Object.assign({language:'en'},o)).catch(()=>{}):Promise.resolve();

/* ---------- live talk ---------- */
let msgs=[],turns=[],heard='',listening=false,busy=false,scen=null;
function bubble(cls,html){const c=$('#chat');c.querySelector('.empty')?.remove();const d=document.createElement('div');d.className=cls;d.innerHTML=html;c.appendChild(d);c.scrollTop=c.scrollHeight}
function setBusy(b,t){busy=b;$('#mic').classList.toggle('busy',b);$('#mic').disabled=b||!scen;$('#tsend').disabled=b;if(t)$('#st').textContent=t}
function sys(s,lvl){return `You are a warm, natural English conversation partner for Amado, an Egyptian IT Manager (networks, VoIP/PBX, FortiGate firewalls, SD-WAN, servers) practising SPOKEN English. His speaking is his weak point; he understands more than he can say.
Role-play: ${s[2]}
Speak at CEFR ${lvl} level: ${lvl==='A2'?'very simple words, short sentences, slow.':lvl==='B1'?'everyday words, clear sentences.':lvl==='B2'?'natural speech with common idioms.':'fast native-like speech, idioms, phrasal verbs.'}
Rules: stay in character; keep each turn short (1-3 sentences, under 40 words); end most turns with ONE question that makes him talk; if he is stuck, help him with a model phrase; react to what he actually said.
His text comes from speech recognition: ignore punctuation, capitals and obvious recognition glitches; judge grammar, word choice and naturalness.
Answer ONLY with JSON: {"reply":"your next spoken line","fix":"a corrected, natural native version of his LAST message if it had a real error or sounded unnatural, else \\"\\"","tip_ar":"one short sentence in Egyptian Arabic explaining the main fix, else \\"\\""}`}
async function ask(){
  const r=await sample.json(msgs,{cache:false});
  if(!r||!r.reply)throw new Error('empty');
  msgs.push({role:'assistant',content:JSON.stringify(r)});return r;
}
async function aiTurn(){
  setBusy(true,'بيفكّر…');
  try{const r=await ask();
    if(r.fix&&turns.length){bubble('fix',`<span class="en"><b>Better:</b> ${esc(r.fix)}</span>${r.tip_ar?`<br>${esc(r.tip_ar)}`:''}`);turns[turns.length-1].fix=r.fix}
    bubble('msg ai en',esc(r.reply));
    setBusy(true,'بيتكلم… (اضغط الميكروفون عشان تقاطعه)');$('#mic').disabled=false;
    await say(r.reply,{rate:$('#lvl').value==='A2'?0.85:1});
  }catch(e){bubble('fix',esc(errMsg(e)));setBusy(false,'');return}
  setBusy(false,SET.handsFree?'دورك — اتكلم، وهو هيبعت لما تسكت.':'دورك — دوس الميكروفون واتكلم.');
  if(SET.handsFree&&scen&&!listening){heard='';dict.start().catch(()=>{})}
}
$('#start').onclick=async()=>{
  if(tts)tts.stop?.();scen=SC.find(s=>s[0]===$('#scen').value);msgs=[{role:'user',content:sys(scen,$('#lvl').value)+'\n\nStart the conversation now with your first line. fix and tip_ar must be "".'}];turns=[];
  $('#chat').innerHTML='';$('#report').innerHTML='';$('#end').disabled=false;$('#start').textContent='ابدأ من جديد';
  await aiTurn();
};
async function sendMine(text){
  text=text.trim();if(!text){setBusy(false,'ماسمعتش حاجة — جرّب تاني وقرّب الموبايل.');return}
  bubble('msg me en',esc(text));turns.push({said:text});msgs.push({role:'user',content:text});await aiTurn();
}
$('#mic').onclick=()=>{
  if(!dict||!scen)return;
  if(tts)tts.stop?.();
  if(listening){$('#st').textContent='تمام…';dict.stop().then(()=>{const t=heard;heard='';$('#partial').textContent='';sendMine(t)}).catch(()=>{});return}
  if(busy&&$('#mic').disabled)return;
  heard='';$('#partial').textContent='';
  dict.start().catch(e=>{if(e&&e.code==='not_granted'){$('#typed').classList.add('on');$('#st').textContent='الميكروفون مقفول — اسمح للتطبيق من الإعدادات أو اكتب ردك.'}else{$('#st').textContent='التعرف على الصوت مش شغال — اتأكد إن Google app متسطب.';$('#typed').classList.add('on')}});
  $('#st').textContent='بسمعك… دوس تاني لما تخلّص.';
};
$('#tsend').onclick=()=>{if(!scen||busy)return;const v=$('#tin').value;$('#tin').value='';sendMine(v)};
$('#tin').onkeydown=e=>{if(e.key==='Enter')$('#tsend').click()};

$('#end').onclick=async()=>{
  if(listening)await dict.stop().catch(()=>{});tts?.stop?.();
  if(turns.length<4){$('#st').textContent=`اتكلم ${4-turns.length} مرات كمان عشان التقييم يبقى حقيقي.`;return}
  setBusy(true,'بيقيّم المحادثة…');$('#end').disabled=true;
  const log=msgs.slice(1).map(m=>m.role==='user'?'AMADO: '+m.content:'PARTNER: '+(()=>{try{return JSON.parse(m.content).reply}catch(e){return m.content}})()).join('\n');
  try{
    const r=await sample.json(`You are a strict, honest examiner of SPOKEN English (CEFR). Evaluate only AMADO's lines in this transcript (from speech recognition: ignore punctuation/capitals). Scenario: ${scen[2]}
Be calibrated: 85+ overall ONLY for genuinely fluent, natural, professional-level speech (C1+). Short, simple or hesitant answers cannot score high even if correct. Do not flatter.
Transcript:
${log}
Return ONLY JSON: {"fluency":0-100,"grammar":0-100,"vocabulary":0-100,"confidence":0-100,"overall":0-100,"cefr":"A1|A2|B1|B2|C1|C2","summary_ar":"2 sentences in Egyptian Arabic, honest","mistakes":[{"said":"","better":"","why_ar":""}],"phrases":[{"en":"useful natural phrase for this situation","ar":"معناها"}],"next_ar":"one concrete thing to practise next, Egyptian Arabic"} with up to 4 mistakes and 4-6 phrases.`,{modelTier:'complex'});
    const s={d:today(),scen:scen[0],turns:turns.length,lvl:$('#lvl').value,flu:+r.fluency||0,gram:+r.grammar||0,voc:+r.vocabulary||0,conf:+r.confidence||0,overall:+r.overall||0,cefr:r.cefr||''};
    P.sessions.push(s);
    (r.phrases||[]).forEach(p=>{if(p.en&&!P.phrases.some(x=>x.en.toLowerCase()===p.en.toLowerCase()))P.phrases.push({en:p.en,ar:p.ar||'',box:0,due:today()})});
    $('#report').innerHTML=`<div class="card"><h3>تقييم الجلسة</h3><div class="big">${s.overall}</div><p class="en" style="margin:0">CEFR ${esc(s.cefr)}</p>
    <div class="bars">${[['الطلاقة',s.flu],['القواعد',s.gram],['الكلمات',s.voc],['الثقة',s.conf]].map(([n,v])=>`<div><span>${n}</span><span class="bar"><i style="width:${Math.max(0,Math.min(100,v))}%"></i></span><span class="num">${v}</span></div>`).join('')}</div>
    <p>${esc(r.summary_ar)}</p>${(r.mistakes||[]).length?`<h3>أخطاء تصلّحها</h3>${r.mistakes.map(m=>`<div class="line"><div class="en" style="text-decoration:line-through;color:var(--mute)">${esc(m.said)}</div><div class="en"><b>${esc(m.better)}</b></div><small>${esc(m.why_ar)}</small></div>`).join('')}`:''}
    <p><b>الخطوة الجاية:</b> ${esc(r.next_ar)}</p><p style="color:var(--mute);font-size:14px">اتضافت ${(r.phrases||[]).length} جمل جديدة لقسم «جملي».</p></div>`;
    await milestone();await save();
  }catch(e){$('#report').innerHTML='<div class="card">'+esc(errMsg(e))+'</div>';$('#end').disabled=false}
  setBusy(false,'خلصت الجلسة. ابدأ موقف جديد وقت ما تحب.');scen=null;$('#mic').disabled=true;
};

/* ---------- honest milestones & graduation ---------- */
function avg3(){const l=P.sessions.slice(-3);return l.length<3?0:Math.round(l.reduce((a,s)=>a+s.overall,0)/3)}
function gradCheck(){const l=P.sessions.slice(-5);return l.length===5&&l.every(s=>s.overall>=85&&s.turns>=6&&/C1|C2/.test(s.cefr))&&new Set(l.map(s=>s.scen)).size>=3}
async function milestone(){
  if(!P.graduated&&gradCheck()){P.graduated=true;P.stage=4;await save();showGrad(true);return}
  const st=stageOf(avg3());
  if(st>P.stage&&st<4){P.stage=st;const m=[,"Amado, I can hear real progress. Your answers are getting longer and clearer. Keep going.","Amado, you sound confident now. You can hold a real conversation. Next step: make it natural and fast.","Amado, this is strong English. You handle real situations well. You're very close to the top."][st];
    $('#report').insertAdjacentHTML('afterbegin',`<div class="grad"><p>طلعت مستوى جديد</p><h2>${STAGES[st]}</h2><p class="en">${esc(m)}</p></div>`);await say(m)}
}
const gradMsg=()=>`Amado. I have listened to you for ${P.sessions.length} conversations. In meetings, at the airport, with strangers, you speak clearly, naturally and with confidence. I mean this honestly: you are excellent now. Your English is no longer a problem. Go and use it.`;
function showGrad(speak){
  const n=P.sessions.length;const m=`Amado. I have listened to you for ${n} conversations. In meetings, at the airport, with strangers, you speak clearly, naturally and with confidence. I mean this honestly: you are excellent now. Your English is no longer a problem. Go and use it.`;
  const html=`<div class="grad"><p>المدرب قال كلمته</p><h2 class="en">You're excellent now.</h2><p class="en">${esc(m)}</p><button class="btn" id="replay">اسمعها تاني</button></div>`;
  $('#report').innerHTML=html+$('#report').innerHTML;$('#replay').onclick=()=>say(m,{rate:.95});if(speak)say(m,{rate:.95});
}

/* ---------- listen & shadow ---------- */
let shadow=false,loop=false,stopL=false;
$('#lshadow').onclick=e=>{shadow=!shadow;e.target.textContent='وضع التقليد: '+(shadow?'شغّال':'مقفول')};
$('#lloop').onclick=e=>{loop=!loop;e.target.textContent='تشغيل متواصل: '+(loop?'شغّال':'مقفول')};
$('#lstop').onclick=()=>{stopL=true;tts?.stop?.();$('#lst').textContent='وقف.'};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
$('#lplay').onclick=async()=>{stopL=false;tts?.stop?.();do{await playDialogue()}while(loop&&!stopL)};
async function playDialogue(){
  const s=SC.find(x=>x[0]===$('#lscen').value);$('#lst').textContent='بيجهّز حوار جديد…';
  let d;try{d=await sample.json(`Write a natural spoken English dialogue (10-14 short lines) between A and B for an Egyptian IT manager learning to speak. Situation: ${s[2]} (Amado is one of the speakers). Use common real-life phrases, contractions and fillers natives use. Return ONLY JSON {"title":"","lines":[{"who":"A","text":""}],"phrases":[{"en":"","ar":"Egyptian Arabic meaning"}]} with 3 key phrases.`,{cache:false})}catch(e){$('#lst').textContent=errMsg(e);return}
  if(!d||!d.lines)return;
  $('#dlg').hidden=false;$('#dlg').innerHTML=`<h3 class="en">${esc(d.title)}</h3>`+d.lines.map((l,i)=>`<div class="line en" id="l${i}"><span class="who">${esc(l.who)}:</span>${esc(l.text)}</div>`).join('')+`<h3>جمل مهمة</h3>`+(d.phrases||[]).map(p=>`<div class="line"><span class="en"><b>${esc(p.en)}</b></span><br><small>${esc(p.ar)}</small></div>`).join('');
  (d.phrases||[]).forEach(p=>{if(p.en&&!P.phrases.some(x=>x.en.toLowerCase()===p.en.toLowerCase()))P.phrases.push({en:p.en,ar:p.ar||'',box:0,due:today()})});save();
  const rate=+$('#lrate').value;$('#lst').textContent=shadow?'اسمع الجملة، وبعدها عيدها بصوت عالي في السكتة.':'اسمع…';
  for(let i=0;i<d.lines.length&&!stopL;i++){const l=d.lines[i];document.querySelectorAll('.line.now').forEach(x=>x.classList.remove('now'));$('#l'+i)?.classList.add('now');
    await say(l.text,{voice:l.who==='A'?'buttery':'glassy',rate});if(shadow&&!stopL)await wait(1200+l.text.split(' ').length*450)}
  if(!stopL)$('#lst').textContent='خلص الحوار.';
}

/* ---------- phrases (spaced review) ---------- */
const GAP=[1,2,4,8,16,32];
function renderWords(){
  const due=P.phrases.filter(p=>p.due<=today());
  if(!P.phrases.length){$('#wlist').innerHTML='<p class="empty">لسه مفيش جمل. خلّص أول محادثة أو حوار وهتظهر هنا.</p>';return}
  $('#wlist').innerHTML=`<p><b>${due.length}</b> جملة للمراجعة النهارده من ${P.phrases.length}</p>`+P.phrases.map((p,i)=>({p,i})).sort((a,b)=>a.p.due<b.p.due?-1:1).map(({p,i})=>`<div class="ph"><div><span class="en"><b>${esc(p.en)}</b></span><small>${esc(p.ar)}${p.due>today()?' · المراجعة '+esc(p.due):''}</small></div><div class="acts"><button class="ic" data-s="${i}">▶</button><button class="ic" data-k="${i}">عارفها</button><button class="ic" data-a="${i}">تاني</button></div></div>`).join('');
}
$('#wlist').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+(b.dataset.s??b.dataset.k??b.dataset.a);const p=P.phrases[i];if(!p)return;
  if(b.dataset.s!=null){say(p.en,{rate:.9});return}
  if(b.dataset.k!=null){p.box=Math.min(p.box+1,GAP.length-1);p.due=addDays(GAP[p.box])}else{p.box=0;p.due=today()}
  save();renderWords()};
$('#wplay').onclick=async()=>{const due=P.phrases.filter(p=>p.due<=today()).slice(0,15);if(!due.length||!tts)return;
  await tts.speak(due.map(p=>({text:p.en+'.',language:'en'}))).catch(()=>{})};

/* ---------- progress ---------- */
function renderProg(){
  const S=P.sessions,a=avg3(),st=stageOf(a),l5=S.slice(-5);
  const okN=l5.filter(s=>s.overall>=85&&s.turns>=6&&/C1|C2/.test(s.cefr)).length;
  $('#pbody').innerHTML=(P.graduated?'<div id="gslot"></div>':'')+`<div class="card"><h3>مستواك دلوقتي</h3><div class="big">${S.length>=3?STAGES[st]:'—'}</div>
  <p>${S.length>=3?`متوسط آخر 3 جلسات: <b class="en">${a}</b>/100`:`محتاج ${3-S.length} جلسات تقييم كمان عشان أحدد مستواك.`}</p></div>
  <div class="card"><h3>الطريق لـ «You're excellent now»</h3>
  <p>المدرب هيقولهالك بصوته لما تجيب <b>5 جلسات ورا بعض</b> كل واحدة فوق 85، بمستوى C1 أو أعلى، 6 ردود على الأقل، وفي 3 مواقف مختلفة على الأقل. مش هيجاملك قبلها.</p>
  <div class="goal">${[0,1,2,3,4].map(i=>`<span class="${i<l5.length&&l5[i].overall>=85&&l5[i].turns>=6&&/C1|C2/.test(l5[i].cefr)?'ok':''}"></span>`).join('')}</div>
  <p style="color:var(--mute);font-size:14px">آخر 5 جلسات: ${okN} من 5 عدّت الشرط.</p></div>
  <div class="card"><h3>كل الجلسات</h3>${S.length?`<table><tr><th>اليوم</th><th>الموقف</th><th>الدرجة</th><th>CEFR</th></tr>${S.slice().reverse().map(s=>`<tr><td class="en">${esc(s.d)}</td><td>${esc((SC.find(x=>x[0]===s.scen)||[])[1]||s.scen)}</td><td class="num">${s.overall}</td><td class="en">${esc(s.cefr)}</td></tr>`).join('')}</table>`:'<p class="empty">لسه مفيش جلسات.</p>'}</div>`;
  if(P.graduated){$('#gslot').outerHTML=`<div class="grad"><h2 class="en">You're excellent now.</h2><button class="btn" id="gr">اسمعها تاني</button></div>`;$('#gr').onclick=()=>say(gradMsg(),{rate:.95})}
}
}
