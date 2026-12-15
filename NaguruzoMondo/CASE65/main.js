'use strict';
const config={caseId:65,answers:['カイト','かいと','KAITO','Kaito','kaito','kite'],
 hint:'「旺」の5～8画目を残すと「王」。英語にするとキングやね。残りの漢字も同じようにして英語にすると、漏→雨→レイン、雨→一→ワン、高→口→マウス。嵐の4・5画目は外枠で、7・8・10画目は巾です。合わせて凧、英語で kite。答えは嵐の曲名にもなっている「カイト」かもしれないぜ？',
 explanation:'左は2026年の「今年の漢字」の5位から1位です。筆順で指定された画だけを残し、できた漢字を英語にしてカタカナで読みます。\n旺 → 王 → キング、漏 → 雨 → レイン、雨 → 一 → ワン、高 → 口 → マウス。\n嵐の4・5画目は外枠で、7・8・10画目は巾です。合わせて凧、英語で kite。答えは嵐の曲名にもなっている「カイト」です。'};
const explanationMessage=config.explanation;
const clicked=Array(25).fill(false),actionLog=[],panelImages=[],panelButtons=[];
let remainingAttempts=3,status='playing',finalResult=null,showAll=false;
const king=['M7 18V83','M7 18H34V83','M7 49H34','M7 80H34','M43 13H92','M47 49H89','M68 13V87','M39 87H97'];
const rain=['M7 10H93','M12 31V92','M12 31H88V90L79 87','M50 11V91','M23 45L36 54','M23 67L36 76','M62 45L75 54','M62 67L75 76'];
const leak=['M8 10L20 19','M5 36L17 44','M6 89L21 63','M33 9H90V27','M33 27H90','M33 9V49Q33 80 21 93',...rain.map(s=>s.replace(/(\d+) (\d+)|([HV])(\d+)/g,(_,x,y,c,n)=>c?c+(c==='H'?34+.64*n:31+.68*n):[34+.64*x,31+.68*y].join(' ')))];
const high=['M50 4V14','M6 15H94','M27 26V45','M27 26H73V45','M27 45H73','M12 56V94','M12 56H88V94L79 91','M34 67V85','M34 67H66V85','M34 85H66'];
const storm=['M50 5 V26','M23 11 V26 H77','M77 11 V26','M20 37 Q20 79 6 95','M20 37 H80 Q78 85 90 94 Q95 98 96 84','M62 43 Q54 47 39 48','M32 55 V74','M32 55 H68 V74','M32 73 H68','M50 48 V89','M27 92 L69 85','M64 79 L74 94'];
const rows=[[king,[5,6,7,8]],[leak,[7,8,9,10,11,12,13,14]],[rain,[1]],[high,[3,4,5]],[storm,[4,5,7,8,10]]];
const outputs=['キング','レイン','ワン','マウス','カイト'];
const colors=['#176fc1','#da343d','#159057','#d89c02','#8742af'];
function glyph(paths,indices,x,y,scale=1){
 return '<g class="ink" transform="translate('+x+' '+y+') scale('+scale+')">'+paths.map((d,i)=>!indices||indices.includes(i+1)?'<path d="'+d+'"/>':'').join('')+'</g>';
}
function outlineQuestionText(element,text=element.textContent){
 const ns='http://www.w3.org/2000/svg';
 if(element.tagName==='text'){
  const group=document.createElementNS(ns,'g');
  for(const attr of element.attributes)group.setAttribute(attr.name,attr.value);
  element.replaceWith(group);element=group;
 }
 element.setAttribute('aria-label',text);element.setAttribute('data-lettering','');
 const style=getComputedStyle(element),scale=parseFloat(style.fontSize)/questionLettering.units;
 const spacing=parseFloat(style.letterSpacing)||0;
 const letters=[...text].map(char=>questionLettering.letters[char]);
 const width=letters.reduce((sum,letter)=>sum+letter.width*scale,0)+Math.max(0,letters.length-1)*spacing;
 const title=document.createElementNS(ns,'title');title.textContent=text;
 const shape=document.createElementNS(ns,'g');
 shape.setAttribute('transform',`translate(${Number(element.getAttribute('x'))-width/2} ${Number(element.getAttribute('y'))}) scale(${scale} ${-scale})`);
 let offset=0;
 for(const letter of letters){
  const path=document.createElementNS(ns,'path');path.setAttribute('d',letter.path);
  path.setAttribute('transform',`translate(${offset} 0)`);shape.append(path);
  offset+=letter.width+spacing/scale;
 }
 element.replaceChildren(title,shape);
}
const diagram=document.querySelector('#diagram');
diagram.innerHTML=rows.map(([source,ns],i)=>{
 const last=i===4;
 return '<g transform="translate(0 '+120*i+')">'+
 '<path stroke="#ded8c9" stroke-dasharray="3 5" d="M12 0 H588"/>'+
 '<text class="year" x="60" y="22">'+('#'+(5-i))+'</text>'+
 '<g id="src'+i+'">'+glyph(source,null,16,26,.88)+'</g>'+
 '<path d="M123 77 H438 l-17 -11" stroke="#aa3528" stroke-width="3.5" fill="none"/>'+
 ns.map((n,j)=>'<text class="num" x="'+(278+(j-(ns.length-1)/2)*Math.min(56,282/(ns.length-1)))+'" y="59" fill="#29231c">'+n+'</text>').join('')+
 (last?'<g id="question"><rect x="478" y="18" width="84" height="84" rx="3" stroke="#ac392a" stroke-width="3" fill="none"/><text x="520" y="82" font-size="64" fill="#ac392a">?</text></g>':'<text class="word" x="520" y="76">'+outputs[i]+'</text>')+'</g>';
}).join('');
diagram.querySelectorAll('text').forEach(element=>outlineQuestionText(element));
let revealed=false;
async function reveal(){
 if(revealed)return;
 revealed=true;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const delay=ms=>new Promise(r=>setTimeout(r,reduce?0:ms));
 const nums=diagram.querySelectorAll('g:last-child > .num');
 const strokes=document.querySelectorAll('#src4 path');
 for(let j=0;j<5;j++){
  const n=rows[4][1][j];
  strokes[n-1].style.stroke=colors[j];
  nums[j].setAttribute('fill',colors[j]);
  await delay(250);
 }
 strokes.forEach((s,i)=>{if(!rows[4][1].includes(i+1))s.classList.add('out')});
 await delay(650);
 const q=document.querySelector('#question');
 q.innerHTML=glyph(storm,rows[4][1],470,-10);
 q.querySelectorAll('path').forEach((s,i)=>s.style.stroke=colors[i]);
 document.querySelectorAll('#src4 path').forEach(s=>{s.classList.remove('out');s.style.stroke=''});
 for(let j=0;j<5;j++){nums[j].classList.add('letter');outlineQuestionText(nums[j],'KAITO'[j]);await delay(130)}
 await delay(1400);
 q.innerHTML='<text class="word" x="520" y="76" fill="#ac392a">カイト</text>';
 outlineQuestionText(q.querySelector('text'));
 nums.forEach((s,j)=>{s.classList.remove('letter');outlineQuestionText(s,String(rows[4][1][j]))});
}
function openPanel(index) {
    if(status!=='playing' || clicked[index])return;
    clicked[index]=true;actionLog.push(index);panelButtons[index].classList.add('open');panelButtons[index].disabled=true;
    
}
function allOpen() {
    if(status==='playing')return;
    showAll=true;panelButtons.forEach(button=>{button.classList.add('open');button.disabled=true;});reveal();
}
function make_tweet(result) {
    const rows=Array.from({length:5},(_,r)=>result.grid.slice(r*5,r*5+5).join('')).join('\n');
    const actions=result.actions.map(i=>i<0?'z':String.fromCharCode(97+i)).join('');
    return `CASE${config.caseId}\n\nScore: ${result.score}/25 (${result.attempt}回目)\n${rows}\n#NaguruzoMondo\n${location.protocol==='file:'?'https://nikuroll.github.io/NaguruzoMondo/CASE'+config.caseId+'/':location.origin+location.pathname}?ac=${actions}`;
}
function tweet(text) {window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,'_blank','noopener,noreferrer');}
function submitAnswer() {
    if(status!=='playing')return;
    const answer=document.getElementById('answerInput').value;
    if(['凧','たこ','タコ'].includes(answer.trim())){
        window.showCaseMessage('惜しい！凧は英語で何というかな？ヒント：kite');
        return;
    }
    if(config.answers.includes(answer)){
        status='solved';finalResult={score:clicked.filter(value=>!value).length,grid:clicked.map(value=>value?'⬜':'🟨'),attempt:4-remainingAttempts,actions:actionLog.slice()};
        panelButtons.forEach(button=>{button.disabled=true;});showResultButtons(make_tweet(finalResult));replay.hidden=false;playCuts();
    } else {
        remainingAttempts--;actionLog.push(-1);
        document.getElementById('remainingAttempts').textContent=`残り解答回数: ${remainingAttempts}`;
        window.showCaseMessage('ちがいます。'+(clicked.every(Boolean)?config.hint:''));
    }
}
const assets=[];
for(let index=0;index<25;index++) {
    const button=document.createElement('button');button.type='button';button.className='panel';button.ariaLabel=`${index+1}番を開ける`;
    const image=new Image();image.src=`../images/pic(${index+26}).PNG`;image.alt=String(index+1);image.draggable=false;
    panelImages.push(image);assets.push(image.decode());button.append(image);panelButtons.push(button);
    let press=null;
    button.addEventListener('pointerdown',event=>{if(event.isPrimary && event.button===0)press={id:event.pointerId,x:event.clientX,y:event.clientY,cancelled:false};});
    button.addEventListener('pointermove',event=>{if(press?.id===event.pointerId && Math.hypot(event.clientX-press.x,event.clientY-press.y)>10)press.cancelled=true;});
    button.addEventListener('pointercancel',()=>{press=null;});
    button.addEventListener('pointerup',event=>{if(press?.id===event.pointerId && !press.cancelled && Math.hypot(event.clientX-press.x,event.clientY-press.y)<=10)openPanel(index);press=null;});
    button.addEventListener('click',event=>{if(event.detail===0)openPanel(index);});button.addEventListener('contextmenu',event=>event.preventDefault());
    document.getElementById('panels').append(button);
}
document.getElementById('submitAnswer').addEventListener('click',submitAnswer);
document.getElementById('answerInput').addEventListener('keydown',event=>{if(event.key==='Enter' && !event.isComposing && event.keyCode!==229){event.preventDefault();submitAnswer();}});

Promise.allSettled(assets).then(()=>{
 panelImages.forEach((im,i)=>{if(!im.naturalWidth){panelButtons[i].textContent=i+1;panelButtons[i].classList.add('fallback')}});
 document.querySelector('#canvas').classList.add('ready');
});

const finale=document.querySelector('#finale'), next=document.querySelector('#next');
let timer;
function finishCuts(){
 clearTimeout(timer);
 finale.classList.add('done');next.textContent='盤面に戻る';
}
function playCuts(){
 finale.classList.remove('done'); next.textContent='スキップ';
 finale.showModal();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)finishCuts();
 else timer=setTimeout(finishCuts,3730);
}
next.onclick=()=>finale.classList.contains('done')?finale.close():finishCuts();
finale.onclose=()=>{clearTimeout(timer);if(clicked.every(Boolean))reveal()};
const replay=document.createElement('button');
replay.textContent='演出をもう一度';replay.onclick=playCuts;
document.querySelector('#answer-area').append(replay);
replay.hidden=true;
