const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const vocab=[
["わたし","わたし","watashi","я"],["あなた","あなた","anata","ты; вы"],["あの人","あのひと","ano hito","тот человек"],["あの方","あのかた","ano kata","тот человек (вежливо)"],["～さん","さん","san","вежливый суффикс обращения"],["～ちゃん","ちゃん","chan","уменьшительно-ласкательный суффикс"],["～人","じん","jin","человек; суффикс национальности"],["先生","せんせい","sensei","учитель; преподаватель (не о себе)"],["教師","きょうし","kyōshi","учитель; преподаватель (о себе)"],["学生","がくせい","gakusei","студент"],["会社員","かいしゃいん","kaishain","служащий фирмы"],["社員","しゃいん","shain","сотрудник организации"],["銀行員","ぎんこういん","ginkōin","служащий банка"],["医者","いしゃ","isha","врач"],["研究者","けんきゅうしゃ","kenkyūsha","исследователь; учёный"],["大学","だいがく","daigaku","университет"],["病院","びょういん","byōin","больница"],["だれ","だれ","dare","кто"],["どなた","どなた","donata","кто (вежливо)"],["～歳","さい","sai","лет (возраст)"],["何歳","なんさい","nansai","сколько лет"],["はい","はい","hai","да"],["いいえ","いいえ","iie","нет"],["初めまして","はじめまして","hajimemashite","приятно познакомиться; впервые встречаемся"],["どうぞよろしく","どうぞよろしく","dōzo yoroshiku","прошу вашего расположения; приятно познакомиться"]
];
const grammar=[
{title:"Тема предложения: は",pattern:"СУЩ は …",desc:"Частица は отмечает тему высказывания — то, о ком или о чём дальше сообщают. В этой роли は произносится как «ва». После темы ставится нужное сообщение.",examples:[["わたしは マイク・ミラーです。","Я — Майк Миллер."],["ミラーさんは 会社員です。","Господин Миллер — служащий фирмы."]],note:"Порядок слов отличается от русского: частица ставится сразу после темы."},
{title:"Утверждение: です",pattern:"СУЩ は СУЩ です。",desc:"Связка です образует именное сказуемое и выражает вежливое утверждение. В простом предложении она обычно стоит в конце.",examples:[["わたしは 学生です。","Я студент."],["サントスさんは 会社員です。","Господин Сантос — служащий фирмы."]],note:"В первом уроке です используется для профессии, статуса и принадлежности к группе."},
{title:"Отрицание: じゃありません",pattern:"СУЩ は СУЩ じゃありません。",desc:"じゃありません — отрицательная форма связки です. Более формальный вариант — ではありません.",examples:[["サントスさんは 学生じゃありません。","Господин Сантос не студент."],["わたしは 先生じゃありません。","Я не преподаватель."]],note:"В разговорной речи также встречается じゃないです; в этом уроке ориентируемся на форму учебника."},
{title:"Общий вопрос: か",pattern:"СУЩ は СУЩ ですか。",desc:"Чтобы сделать вежливый общий вопрос, добавь か в конец предложения. Порядок слов не меняется. При ответе «да» говорят はい, при отрицании — いいえ.",examples:[["ミラーさんは アメリカ人ですか。","Господин Миллер — американец?"],["はい、アメリカ人です。","Да, американец."]],note:"Вопросительная интонация обычно повышается к концу."},
{title:"Вопросительное слово",pattern:"だれ / どなた + ですか",desc:"Вопросительное слово занимает место той части предложения, о которой спрашивают. В конце остаётся か.",examples:[["あの人は だれですか。","Кто тот человек?"],["あの方は どなたですか。","Кто тот человек? (вежливо)"]],note:"どなた — вежливый вариант だれ."},
{title:"Тоже: も",pattern:"СУЩ も …",desc:"Частица も заменяет は, когда сообщается то же самое о другом человеке или предмете. По смыслу соответствует «тоже».",examples:[["サントスさんは ブラジル人です。","Господин Сантос — бразилец."],["マリアさんも ブラジル人です。","Мария тоже бразильянка."]],note:"Не ставь は и も вместе в одной и той же позиции."},
{title:"Принадлежность: の",pattern:"СУЩ₁ の СУЩ₂",desc:"Частица の связывает два существительных. В примерах урока она показывает принадлежность к организации или фирме.",examples:[["ミラーさんは IMC の 社員です。","Господин Миллер — сотрудник IMC."],["わたしは IMC の 社員です。","Я — сотрудник IMC."]],note:"В других контекстах の может выражать и другие отношения между существительными."},
{title:"Обращение: さん и ちゃん",pattern:"Имя + さん / ちゃん",desc:"さん — уважительный суффикс после имени или фамилии собеседника/третьего лица. Его не добавляют к собственному имени. ちゃん — ласковая форма, часто для детей.",examples:[["ミラーさん","господин Миллер"],["テレーザちゃん","Тереза (ласковое обращение)"]],note:"Не называй собеседника あなた без необходимости: часто естественнее обратиться по имени с さん."}
];
const kanaH=[["あ","a"],["い","i"],["う","u"],["え","e"],["お","o"],["か","ka"],["き","ki"],["く","ku"],["け","ke"],["こ","ko"],["さ","sa"],["し","shi"],["す","su"],["せ","se"],["そ","so"],["た","ta"],["ち","chi"],["つ","tsu"],["て","te"],["と","to"],["な","na"],["に","ni"],["ぬ","nu"],["ね","ne"],["の","no"],["は","ha"],["ひ","hi"],["ふ","fu"],["へ","he"],["ほ","ho"],["ま","ma"],["み","mi"],["む","mu"],["め","me"],["も","mo"],["や","ya"],["ゆ","yu"],["よ","yo"],["ら","ra"],["り","ri"],["る","ru"],["れ","re"],["ろ","ro"],["わ","wa"],["を","o"],["ん","n"]];
const smallH=[["ぁ","a (мал.)"],["ぃ","i (мал.)"],["ぅ","u (мал.)"],["ぇ","e (мал.)"],["ぉ","o (мал.)"],["ゃ","ya (мал.)"],["ゅ","yu (мал.)"],["ょ","yo (мал.)"],["っ","удвоение согласной"]];
const smallK=smallH.map(([c,r])=>[String.fromCharCode(c.charCodeAt(0)+0x60),r]);
const voicedH=[..."がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ"].map((c,i)=>[c,["ga","gi","gu","ge","go","za","ji","zu","ze","zo","da","ji","zu","de","do","ba","bi","bu","be","bo","pa","pi","pu","pe","po"][i]]);
const comboH=[["きゃ","kya"],["きゅ","kyu"],["きょ","kyo"],["しゃ","sha"],["しゅ","shu"],["しょ","sho"],["ちゃ","cha"],["ちゅ","chu"],["ちょ","cho"],["にゃ","nya"],["にゅ","nyu"],["にょ","nyo"],["ひゃ","hya"],["ひゅ","hyu"],["ひょ","hyo"],["みゃ","mya"],["みゅ","myu"],["みょ","myo"],["りゃ","rya"],["りゅ","ryu"],["りょ","ryo"],["ぎゃ","gya"],["ぎゅ","gyu"],["ぎょ","gyo"],["じゃ","ja"],["じゅ","ju"],["じょ","jo"],["びゃ","bya"],["びゅ","byu"],["びょ","byo"],["ぴゃ","pya"],["ぴゅ","pyu"],["ぴょ","pyo"]];
const kanaK=[["ア","a"],["イ","i"],["ウ","u"],["エ","e"],["オ","o"],["カ","ka"],["キ","ki"],["ク","ku"],["ケ","ke"],["コ","ko"],["サ","sa"],["シ","shi"],["ス","su"],["セ","se"],["ソ","so"],["タ","ta"],["チ","chi"],["ツ","tsu"],["テ","te"],["ト","to"],["ナ","na"],["ニ","ni"],["ヌ","nu"],["ネ","ne"],["ノ","no"],["ハ","ha"],["ヒ","hi"],["フ","fu"],["ヘ","he"],["ホ","ho"],["マ","ma"],["ミ","mi"],["ム","mu"],["メ","me"],["モ","mo"],["ヤ","ya"],["ユ","yu"],["ヨ","yo"],["ラ","ra"],["リ","ri"],["ル","ru"],["レ","re"],["ロ","ro"],["ワ","wa"],["ヲ","o"],["ン","n"]];
const voicedK=[..."ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポ"].map((c,i)=>[c,voicedH[i][1]]);
const comboK=comboH.map(([c,r])=>[c.replace(/[ぁ-ゖ]/g,m=>String.fromCharCode(m.charCodeAt(0)+0x60)),r]);
let currentPage="home",kanaMode="hiragana",selectedKana=0,wordIndex=0,wordFilter="all",wordOrder=vocab.map((_,i)=>i),grammarIndex=0,exerciseMode="a",readingIndex=0,quizDone=false;
const status=JSON.parse(localStorage.getItem("kotobaStatus")||"{}");
const strokes={};
function save(){localStorage.setItem("kotobaStatus",JSON.stringify(status));updateProgress()}
function updateProgress(){let done=Object.values(status).filter(x=>x==="good").length;let pct=Math.round(done/vocab.length*100);$("#sideProgress").textContent=pct+"%";$("#sideProgressBar").style.width=pct+"%";$("#streak").textContent=done}
function navigate(page){currentPage=page;$$(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));$$("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#crumb").textContent=({home:"ОБЗОР",kana:"АЗБУКИ",intro:"ВВЕДЕНИЕ",lesson:"УРОК 1",words:"НОВЫЕ СЛОВА",grammar:"ГРАММАТИКА",practice:"ПРАКТИКА",test:"ПРОВЕРКА"}[page]||"ОБУЧЕНИЕ");$("#sidebar").classList.remove("open");window.scrollTo(0,0);if(page==="words")renderWord();if(page==="grammar")renderGrammar();if(page==="practice")renderExercise();if(page==="test")renderReading()}
$$("[data-page]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
$("#mobileMenu").onclick=()=>$("#sidebar").classList.toggle("open");

function scoreHandwriting(canvas){
  const target=canvas.dataset.target;
  if(!target) return;
  const w=canvas.width,h=canvas.height,ctx=canvas.getContext("2d");
  const source=ctx.getImageData(0,0,w,h).data,ink=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const k=(y*w+x)*4;
    if(source[k+3]>35 && (source[k]<235 || source[k+1]<235 || source[k+2]<235)) ink.push([x,y]);
  }
  if(ink.length<18) return;
  const ref=document.createElement("canvas");ref.width=w;ref.height=h;
  const rc=ref.getContext("2d");
  rc.fillStyle="#000";rc.textAlign="center";rc.textBaseline="middle";
  rc.font=`${Math.round(w*.68)}px 'Noto Sans JP',serif`;
  rc.fillText(target,w/2,h/2);
  const pixels=rc.getImageData(0,0,w,h).data,mask=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(pixels[(y*w+x)*4+3]>45) mask.push([x,y]);
  if(mask.length<12) return;
  const bounds=pts=>({minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minY:Math.min(...pts.map(p=>p[1])),maxY:Math.max(...pts.map(p=>p[1]))});
  const normalize=(pts)=>{
    const b=bounds(pts),sx=150/Math.max(1,b.maxX-b.minX),sy=150/Math.max(1,b.maxY-b.minY);
    return pts.map(([x,y])=>[Math.round(30+(x-b.minX)*sx),Math.round(30+(y-b.minY)*sy)]);
  };
  const a=normalize(ink),b=normalize(mask),setA=new Set(a.map(([x,y])=>y*210+x)),setB=new Set(b.map(([x,y])=>y*210+x));
  const hit=(pts,set,r=11)=>{
    let n=0;
    for(const [x,y] of pts){
      let found=false;
      for(let yy=Math.max(0,y-r);yy<=Math.min(209,y+r)&&!found;yy++)
        for(let xx=Math.max(0,x-r);xx<=Math.min(209,x+r);xx++) if(set.has(yy*210+xx)){found=true;break}
      if(found)n++;
    }
    return n/pts.length;
  };
  const precision=hit(a,setB),recall=hit(b,setA),score=2*precision*recall/Math.max(.001,precision+recall);
  const ratio=ink.length/mask.length;
  const accepted=score>=.57 && ratio>.28 && ratio<3.1;
  canvas.classList.remove("hand-good","hand-bad");
  canvas.classList.add(accepted?"hand-good":"hand-bad");
  canvas.dataset.result=accepted?"good":"bad";
  canvas.dispatchEvent(new CustomEvent("handcheck",{bubbles:true,detail:{target,result:canvas.dataset.result,score}}));
}
function drawCanvas(canvas){let ctx=canvas.getContext("2d");ctx.lineWidth=4;ctx.lineCap="round";ctx.lineJoin="round";let drawing=false;function pos(e){let r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}canvas.addEventListener("pointerdown",e=>{drawing=true;canvas.classList.remove("hand-good","hand-bad");canvas.dataset.result="";canvas.setPointerCapture(e.pointerId);let p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y)});canvas.addEventListener("pointermove",e=>{if(!drawing)return;let p=pos(e);ctx.strokeStyle="#354a39";ctx.lineTo(p.x,p.y);ctx.stroke()});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>canvas.addEventListener(ev,()=>{if(drawing){drawing=false;scoreHandwriting(canvas)}}))}
function clearCanvas(c){if(c){c.getContext("2d").clearRect(0,0,c.width,c.height);c.classList.remove("hand-good","hand-bad");c.dataset.result=""}}
function speakJapanese(text){if(!('speechSynthesis' in window)){alert('В этом браузере нет встроенного синтеза речи.');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(text).replace(/[\[\]【】]/g,''));u.lang='ja-JP';u.rate=.88;const voices=speechSynthesis.getVoices();const ja=voices.find(v=>v.lang.toLowerCase().startsWith('ja'));if(ja)u.voice=ja;speechSynthesis.speak(u)}
function makeHandwritingCell(target, size=210){return `<div class="character-box handwriting-cell"><canvas width="${size}" height="${size}" data-char="${target}"></canvas><button class="erase-char" type="button" data-clear-char="${target}" title="Очистить знак">×</button></div>`}
function bindHandwriting(root=document){$$('canvas[data-char]',root).forEach(drawCanvas);$$('[data-clear-char]',root).forEach(b=>b.onclick=()=>clearCanvas($(`canvas[data-char="${b.dataset.clearChar}"]`,root)))}

const kanaStrokeCache=new Map();
async function loadKanaStrokeGuide(character){
  const svg=document.querySelector('#kanaGuideSvg');
  if(!svg) return;
  svg.innerHTML='';
  const code=character.codePointAt(0).toString(16).padStart(5,'0');
  const url=`https://raw.githubusercontent.com/karimghezali/fude-kana-data/main/kana-data/${code}.json`;
  try{
    let data=kanaStrokeCache.get(character);
    if(!data){const response=await fetch(url,{mode:'cors',cache:'force-cache'});if(!response.ok)throw new Error('HTTP '+response.status);data=await response.json();kanaStrokeCache.set(character,data)}
    if($('#kanaCanvas').dataset.target!==character)return;
    const ns='http://www.w3.org/2000/svg';
    const defs=document.createElementNS(ns,'defs');
    defs.innerHTML='<marker id="kanaArrowHead" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L6,3 L0,6" fill="none" stroke="#4b86c6" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></marker>';
    svg.appendChild(defs);
    data.strokes.forEach((stroke,index)=>{
      const pts=stroke.points;
      if(!pts||pts.length<2)return;
      const d=pts.map((p,i)=>`${i?'L':'M'}${p[0]*1000},${p[1]*1000}`).join(' ');
      const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('fill','none');path.setAttribute('stroke','#9aa197');path.setAttribute('stroke-width','34');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');svg.appendChild(path);
      const arrow=document.createElementNS(ns,'path');arrow.setAttribute('d',d);arrow.setAttribute('fill','none');arrow.setAttribute('stroke','#4b86c6');arrow.setAttribute('stroke-width','13');arrow.setAttribute('stroke-linecap','round');arrow.setAttribute('marker-end','url(#kanaArrowHead)');arrow.setAttribute('opacity','.95');svg.appendChild(arrow);
      const first=pts[0];
      const circle=document.createElementNS(ns,'circle');circle.setAttribute('cx',first[0]*1000);circle.setAttribute('cy',first[1]*1000);circle.setAttribute('r','36');circle.setAttribute('fill','#4b86c6');circle.setAttribute('stroke','#fff');circle.setAttribute('stroke-width','8');svg.appendChild(circle);
      const number=document.createElementNS(ns,'text');number.setAttribute('x',first[0]*1000);number.setAttribute('y',first[1]*1000+12);number.setAttribute('text-anchor','middle');number.setAttribute('font-size','34');number.setAttribute('font-weight','700');number.setAttribute('fill','#fff');number.textContent=String(index+1);svg.appendChild(number);
    });
  }catch(error){
    if($('#kanaCanvas').dataset.target===character){svg.innerHTML='<text x="500" y="490" text-anchor="middle" font-size="42" fill="#9b9b91">Схема временно недоступна</text><text x="500" y="545" text-anchor="middle" font-size="28" fill="#aaa99f">Проверь подключение к интернету</text>'}
  }
}
function renderKana(){
  const base=kanaMode==='hiragana'?kanaH:kanaK;
  const voiced=kanaMode==='hiragana'?voicedH:voicedK;
  const combos=kanaMode==='hiragana'?comboH:comboK;
  const small=kanaMode==='hiragana'?smallH:smallK;
  const rows=[...Array.from({length:7},(_,i)=>base.slice(i*5,i*5+5)),[base[35],null,base[36],null,base[37]],base.slice(38,43),[base[43],null,null,null,base[44]],[base[45],null,null,null,null]];
  const map=new Map([...base,...voiced,...small,...combos].map(x=>[x[0],x[1]]));
  const practiceOrder=[...base,...voiced,...small];
  if(selectedKana>=practiceOrder.length)selectedKana=0;
  const selected=practiceOrder[selectedKana]?.[0];
  const cell=(ch)=>ch?`<button class="kana-cell ${selected===ch?'selected':''}" data-kana-char="${ch}"><span class="kana-char">${ch}</span><span class="kana-romaji">${map.get(ch)||''}</span></button>`:'<span class="kana-cell kana-blank" aria-hidden="true"></span>';
  const main=rows.map(row=>row.map(x=>cell(x?.[0]||'')).join('')).join('');
  const voicedRows=[];for(let i=0;i<voiced.length;i+=5)voicedRows.push(voiced.slice(i,i+5));
  const plainCombos=combos.slice(0,21),comboRows=[];for(let i=0;i<plainCombos.length;i+=3)comboRows.push(plainCombos.slice(i,i+3));
  const voicedCombos=combos.slice(21),voicedComboRows=[];for(let i=0;i<voicedCombos.length;i+=3)voicedComboRows.push(voicedCombos.slice(i,i+3));
  const smallHtml=small.map(([ch])=>cell(ch)).join('');
  $('#kanaGrid').innerHTML=`
    <section class="kana-table-section"><h3>Основные знаки</h3><div class="kana-main-grid">${main}</div></section>
    <section class="kana-table-section"><h3>Озвончённые и полузвонкие знаки</h3><div class="kana-voiced-grid">${voicedRows.map(row=>row.map(([ch])=>cell(ch)).join('')).join('')}</div></section>
    <section class="kana-table-section"><h3>Сочетания с маленькими ゃ・ゅ・ょ</h3><div class="kana-combo-grid">${comboRows.map(row=>`<div class="kana-combo-row">${row.map(([ch])=>cell(ch)).join('')}</div>`).join('')}</div></section>
    <section class="kana-table-section"><h3>Сочетания с озвончёнными знаками</h3><div class="kana-combo-grid">${voicedComboRows.map(row=>`<div class="kana-combo-row">${row.map(([ch])=>cell(ch)).join('')}</div>`).join('')}</div></section>
    <section class="kana-table-section"><h3>Маленькие знаки</h3><div class="kana-small-grid">${smallHtml}</div></section>`;
  $$('[data-kana-char]').forEach(button=>button.onclick=()=>{
    const ch=button.dataset.kanaChar;
    let index=practiceOrder.findIndex(x=>x[0]===ch);
    if(index<0&&ch.length>1)index=practiceOrder.findIndex(x=>x[0]===Array.from(ch)[0]);
    if(index>=0)selectedKana=index;
    renderKana();
  });
  const ch=practiceOrder[selectedKana][0];
  $('#kanaPracticeTitle').textContent='Напиши знак '+ch;
  $('#kanaCanvas').dataset.target=ch;
  clearCanvas($('#kanaCanvas'));
  loadKanaStrokeGuide(ch);
  $('#playKana').onclick=()=>speakJapanese(ch);
}
$$('[data-kana]').forEach(button=>button.onclick=()=>{kanaMode=button.dataset.kana;selectedKana=0;$$('[data-kana]').forEach(x=>x.classList.toggle('active',x===button));renderKana()});
drawCanvas($('#kanaCanvas'));
$('#showKanaGuide').onchange=e=>$('#kanaGuideCell').classList.toggle('guide-hidden',!e.target.checked);
$('#clearKana').onclick=()=>clearCanvas($('#kanaCanvas'));
$('#nextKana').onclick=()=>{const length=(kanaMode==='hiragana'?kanaH.length+voicedH.length+smallH.length:kanaK.length+voicedK.length+smallK.length);selectedKana=(selectedKana+1)%length;renderKana()};
renderKana();
function renderWordList(){
  const list=$("#wordList");
  if(!list) return;
  list.innerHTML=vocab.map((w,i)=>({w,i})).filter(x=>wordFilter!=="errors"||status[x.i]==="bad")
    .map(({w,i})=>`<button type="button" class="word-list-item ${wordOrder[wordIndex]===i?"active":""}" data-word-jump="${i}">
      <span class="word-list-kana">${w[1]}</span><span class="word-list-ru">${w[3]}</span>
      <i class="word-list-state ${status[i]==="good"?"good":status[i]==="bad"?"bad":""}"></i>
    </button>`).join("");
  $$("[data-word-jump]",list).forEach(b=>b.onclick=()=>{
    const target=+b.dataset.wordJump;
    if(!wordOrder.includes(target)){wordFilter="all";$$("[data-filter]").forEach(x=>x.classList.toggle("active",x.dataset.filter==="all"));wordOrder=vocab.map((_,i)=>i);}
    wordIndex=wordOrder.indexOf(target);renderWord();
  });
}
function renderWord(){renderWordList();if(!wordOrder.length){$("#wordCard").classList.add("show-empty");$("[data-back-all]").onclick=()=>{$("[data-filter=all]").click()};return}else{$("#wordCard").classList.remove("show-empty")}if(wordIndex>=wordOrder.length)wordIndex=0;let idx=wordOrder[wordIndex],w=vocab[idx];renderWordList();$("#wordCounter").textContent=String(wordIndex+1).padStart(2,"0")+" / "+wordOrder.length;$("#wordJapanese").textContent=$("#hidePrompt").checked?"••••":w[1];$("#playWord").onclick=()=>speakJapanese(w[1]);$("#wordReading").textContent=w[1]+" · "+w[2];$("#wordTranslation").textContent=w[3];$("#wordTranslation").classList.toggle("hidden",$("#hideTranslation").checked);$("#wordReading").classList.toggle("hidden",$("#hidePrompt").checked);$("#wordJapanese").classList.toggle("hidden",$("#hidePrompt").checked);let s=status[idx];$("#wordStatus").textContent=s==="good"?"Правильно":s==="bad"?"Есть ошибка":"Не пройдено";$("#wordStatus").className="status-chip "+(s==="good"?"good":s==="bad"?"bad":"");$("#wordFeedback").textContent="Пропиши каждый знак в своей клетке. После отпускания мыши клетка покажет результат.";$("#wordFeedback").className="feedback";let chars=Array.from(w[1]);$("#characterCanvases").innerHTML=chars.map((ch,i)=>`<div class="character-box"><canvas width="210" height="210" data-char="${i}" data-target="${ch}"></canvas><button class="erase-char" data-clear="${i}" title="Очистить знак">×</button><small>Знак ${i+1}</small></div>`).join("");$$("canvas[data-char]",$("#characterCanvases")).forEach(drawCanvas);$$("[data-clear]",$("#characterCanvases")).forEach(b=>b.onclick=()=>clearCanvas($(`canvas[data-char="${b.dataset.clear}"]`,$("#characterCanvases"))))}
function moveWord(step){wordIndex=(wordIndex+step+wordOrder.length)%wordOrder.length;renderWord()}
$("#prevWord").onclick=()=>moveWord(-1);$("#nextWordArrow").onclick=()=>moveWord(1);$("#nextWord").onclick=()=>moveWord(1);$("#clearWord").onclick=()=>$$("canvas[data-char]",$("#characterCanvases")).forEach(clearCanvas);$("#clearCurrent").onclick=()=>{let cs=$$("canvas[data-char]",$("#characterCanvases"));let c=cs.find(x=>x.getBoundingClientRect().width>0);if(c)clearCanvas(c)};$("#hideTranslation").onchange=renderWord;$("#hidePrompt").onchange=renderWord;
$$("[data-filter]").forEach(b=>b.onclick=()=>{wordFilter=b.dataset.filter;$$("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));wordOrder=wordFilter==="errors"?vocab.map((_,i)=>i).filter(i=>status[i]==="bad"):vocab.map((_,i)=>i);if(wordFilter==="random")wordOrder.sort(()=>Math.random()-.5);wordIndex=0;renderWord()});
function renderGrammar(){$("#grammarMenu").innerHTML=grammar.map((g,i)=>`<button class="grammar-choice ${i===grammarIndex?"active":""}" data-gi="${i}">${String(i+1).padStart(2,"0")} · ${g.title}</button>`).join("");$$("[data-gi]").forEach(b=>b.onclick=()=>{grammarIndex=+b.dataset.gi;renderGrammar()});let g=grammar[grammarIndex];let examples=g.examples.map((x,ei)=>`<div class="grammar-example"><div><div class="jp">${x[0]}</div><div class="ru">${x[1]}</div></div><button class="audio-btn" type="button" data-speak-example="${ei}">🔊 Слушать</button></div><div class="grammar-write-line"><div class="write-heading"><span>КОНСТРУКЦИЯ ${ei+1} · ПРОПИШИ КАЖДЫЙ ЗНАК</span><button class="small-link" type="button" data-clear-example="${ei}">Очистить</button></div><div class="character-canvases" id="grammarCanvases${ei}">${Array.from(x[0].replace(/\s/g,"")).map((ch,i)=>`<div class="character-box"><canvas width="210" height="210" data-char="${ei}-${i}" data-target="${ch}"></canvas><button class="erase-char" type="button" data-clear-grammar="${ei}-${i}" title="Очистить знак">×</button><small>${ch}</small></div>`).join("")}</div></div>`).join("");$("#grammarDetail").innerHTML=`<div class="eyebrow">ГРАММАТИЧЕСКАЯ МОДЕЛЬ ${grammarIndex+1}</div><h2>${g.title}</h2><div class="grammar-pattern">${g.pattern}</div><p>${g.desc}</p>${examples}<p><b>Обрати внимание:</b> ${g.note}</p>`;$$('[data-speak-example]').forEach((b,i)=>b.onclick=()=>speakJapanese(g.examples[i][0]));$$('canvas[data-target]',$('#grammarDetail')).forEach(drawCanvas);$$('[data-clear-grammar]').forEach(b=>b.onclick=()=>clearCanvas($(`canvas[data-char="${b.dataset.clearGrammar}"]`,$('#grammarDetail'))));$$('[data-clear-example]').forEach(b=>b.onclick=()=>$$(`#grammarCanvases${b.dataset.clearExample} canvas`).forEach(clearCanvas))}
const exercises={
a:{title:"Вставь нужную частицу",desc:"Письменное упражнение по моделям первого урока: は, も, の и か. Пропиши целое предложение в клетках.",items:[["Вставь は: わたし（　）ミラーです。","わたしはミラーです。"],["Вставь も: マリアさん（　）ブラジル人です。","マリアさんもブラジル人です。"],["Вставь の: ミラーさんは IMC（　）社員です。","ミラーさんはIMCの社員です。"],["Сделай вопрос с か: ミラーさんは会社員です（　）。","ミラーさんは会社員ですか。"]]},
b:{title:"Утверждение и отрицание",desc:"Перепиши фразы полностью, используя です или じゃありません. Эти модели отрабатываются в письменных заданиях урока 1.",items:[["Напиши: «Сантос — служащий фирмы».","サントスさんは会社員です。"],["Напиши: «Сантос — не студент».","サントスさんは学生じゃありません。"],["Напиши: «Миллер — американец?»","ミラーさんはアメリカ人ですか。"],["Ответь: «Да, американец». ","はい、アメリカ人です。"]]},
c:{title:"Кто это и сколько ему лет?",desc:"Составь японские предложения по образцу из рабочей тетради: имя + さん, вопрос だれ／何歳 и ответ с です.",items:[["Спроси: «Кто тот человек?»","あの人はだれですか。"],["Спроси вежливо: «Кто тот человек?»","あの方はどなたですか。"],["Напиши: «Ватт — студент». ","ワットさんは学生です。"],["Напиши: «Ватту 29 лет».","ワットさんは29歳です。"]]}
};
function renderExercise(){$("#exercisePanel").innerHTML=`<div class="exercise-selfcheck">Сначала напиши самостоятельно, затем открой образец для самопроверки.</div><div class="exercise-title"><div><div class="eyebrow">ПИСЬМО · УРОВЕНЬ ${exerciseMode.toUpperCase()}</div><h2>${exercises[exerciseMode].title}</h2></div><span class="pill">Урок 1</span></div><p class="lead">${exercises[exerciseMode].desc}</p>${exercises[exerciseMode].items.map((it,i)=>`<div class="handwriting-task"><div><p><b>${i+1}.</b> ${it[0]}</p><div class="task-hint">Напиши ответ от руки в квадратном поле справа.</div><button class="small-link" type="button" data-reveal="${i}">Показать образец</button><div class="task-solution" id="solution${i}">${it[1]}</div></div><div class="exercise-writing"><div class="character-canvases exercise-character-canvases">${Array.from(it[1].replace(/\s/g,'')).map((ch,j)=>`<div class="character-box"><canvas width="210" height="210" data-ex-canvas="${i}-${j}" data-target="${ch}"></canvas><button class="erase-char" type="button" data-ex-clear="${i}-${j}" title="Очистить знак">×</button><small>${ch}</small></div>`).join("")}</div><button class="audio-btn" type="button" data-ex-speak="${i}">🔊 Образец</button></div></div>`).join("")}<div class="exercise-actions"><button class="btn btn-outline" id="clearExercise">Очистить все поля</button></div>`;$$('canvas[data-ex-canvas]').forEach(drawCanvas);$$('[data-ex-clear]').forEach(b=>b.onclick=()=>clearCanvas($(`canvas[data-ex-canvas="${b.dataset.exClear}"]`)));$$('[data-reveal]').forEach(b=>b.onclick=()=>$('#solution'+b.dataset.reveal).classList.toggle('visible'));$$('[data-ex-speak]').forEach(b=>b.onclick=()=>speakJapanese(exercises[exerciseMode].items[+b.dataset.exSpeak][1]));$('#clearExercise').onclick=()=>$$('canvas[data-ex-canvas]').forEach(clearCanvas)}

$$("[data-exercise]").forEach(b=>b.onclick=()=>{exerciseMode=b.dataset.exercise;$$("[data-exercise]").forEach(x=>x.classList.toggle("active",x===b));renderExercise()});
const readings=[
{jp:["わたし","は","マイク・ミラー","です。","アメリカ","から","来ました。","どうぞよろしく。"],ru:"Я — Майк Миллер. Я приехал из Америки. Приятно познакомиться.",q:"Откуда приехал Майк Миллер?",opts:["Из Америки","Из Японии","Из Бразилии"],correct:0},
{jp:["サントスさん","は","ブラジル人","です。","学生","じゃありません。"],ru:"Господин Сантос — бразилец. Он не студент.",q:"Кто по национальности господин Сантос?",opts:["Американец","Бразилец","Немец"],correct:1},
{jp:["ミラーさん","は","会社員","ですか。","はい、","会社員","です。"],ru:"Господин Миллер — служащий фирмы? Да, он служащий фирмы.",q:"Кем работает господин Миллер?",opts:["Учителем","Врачом","Служащим фирмы"],correct:2}
];
function renderReading(){let r=readings[readingIndex];$("#testProgress").textContent=`Текст ${readingIndex+1} из ${readings.length}`;$("#readingText").innerHTML=r.jp.map((w,i)=>`<span class="tapword" data-word="${i}" title="Нажми для подсказки">${w}</span>`).join(" ");$("#readingTranslation").textContent=r.ru;$("#readingTranslation").classList.add("hidden");$("#revealTranslation").textContent="Показать перевод";$$("[data-word]").forEach(el=>el.onclick=()=>{let i=+el.dataset.word;let tips={"わたし":"я","は":"частица темы","マイク・ミラー":"Майк Миллер","です。":"связка «быть»","アメリカ":"Америка","から":"из; от","来ました。":"приехал","どうぞよろしく。":"приятно познакомиться","サントスさん":"господин Сантос","ブラジル人":"бразилец","学生":"студент","じゃありません。":"не является","ミラーさん":"господин Миллер","会社員":"служащий фирмы","ですか。":"вопросительная форма","はい、":"да"};$("#readingTranslation").textContent=tips[el.textContent]||r.ru;$("#readingTranslation").classList.remove("hidden")});$("#quizQuestion").textContent=r.q;$("#quizOptions").innerHTML=r.opts.map((o,i)=>`<button class="quiz-option" data-opt="${i}">${o}</button>`).join("");$("#quizFeedback").textContent="";$$("[data-opt]").forEach(b=>b.onclick=()=>{let ok=+b.dataset.opt===r.correct;$$("[data-opt]").forEach(x=>{x.disabled=true});b.classList.add(ok?"correct":"wrong");$("#quizFeedback").textContent=ok?"Верно! Хорошее понимание текста.":"Попробуй перечитать текст и найти ключевое слово.";$("#quizFeedback").className="feedback "+(ok?"success":"error")})}
$("#revealTranslation").onclick=()=>{$("#readingTranslation").classList.toggle("hidden");$("#revealTranslation").textContent=$("#readingTranslation").classList.contains("hidden")?"Показать перевод":"Скрыть перевод"};$("#nextReading").onclick=()=>{readingIndex=(readingIndex+1)%readings.length;renderReading()};$("#prevReading").onclick=()=>{readingIndex=(readingIndex-1+readings.length)%readings.length;renderReading()};

renderWord();renderGrammar();renderExercise();renderReading();updateProgress();

// Отмечаем слово ошибочным, если хотя бы один прописанный знак не совпал с образцом.
$("#characterCanvases").addEventListener("handcheck",e=>{let canvases=$$("canvas[data-target]",$("#characterCanvases"));let idx=wordOrder[wordIndex];if(e.detail.result==="bad"){status[idx]="bad";save();renderWordList();$("#wordStatus").textContent="Есть ошибка";$("#wordStatus").className="status-chip bad";$("#wordFeedback").textContent="Этот знак отличается от образца. Очисти клетку и попробуй ещё раз.";$("#wordFeedback").className="feedback error"}else if(canvases.length&&canvases.every(c=>c.dataset.result==="good")){status[idx]="good";save();renderWordList();$("#wordStatus").textContent="Правильно";$("#wordStatus").className="status-chip good";$("#wordFeedback").textContent="Все знаки распознаны! Отличная работа.";$("#wordFeedback").className="feedback success";if(wordFilter==="errors"){wordOrder=wordOrder.filter(i=>i!==idx);wordIndex=0;setTimeout(renderWord,650)}}});
