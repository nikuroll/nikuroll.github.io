'use strict';
const config = {
    caseId: 63,
    answers: ['かこう', 'カコウ', '加工'],
    hint: '「かみひこうき」からい段を消してみましょう。',
    explanation: '画像は五十音表のい段を消すことを示しています。「かみひこうき」から、い段の「み・ひ・き」を消すと「かこう（加工）」になります。',
    foldDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 160 : 680,
    orientDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1200,
    flightDuration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 600 : 1900
};
const explanationMessage = config.explanation;
const model = PaperFold.createModel(), material = new Image();
material.src = 'images/question.svg';
const clicked = Array(25).fill(false), actionLog = [], panelImages = [], panelButtons = [];
const diagram = document.getElementById('diagram');
const texture = document.createElement('canvas');texture.width=1200;texture.height=1200;
let remainingAttempts = 3, status = 'playing', finalResult = null, showAll = false, frame = 0;
const animation = { phase:'idle', step:0, progress:0, started:null, orientation:0, flight:0 };

function project(p) {
    const completion=Math.min(1,(animation.step+animation.progress)/model.steps.length);
    const yaw=completion*1.05-animation.orientation*.7,pitch=completion*-.3-animation.orientation*.45,scale=.5-completion*.11;
    const roll=animation.orientation*Math.PI/2,bank=animation.orientation*(.2-Math.PI);
    const bx=p[0]*Math.cos(bank)+p[2]*Math.sin(bank),bz=-p[0]*Math.sin(bank)+p[2]*Math.cos(bank);
    const ly=p[1]-completion*.4;
    const rx=bx*Math.cos(roll)-ly*Math.sin(roll),cy=bx*Math.sin(roll)+ly*Math.cos(roll);
    const x=rx*Math.cos(yaw)+bz*Math.sin(yaw);
    const z=-rx*Math.sin(yaw)+bz*Math.cos(yaw);
    const y=cy*Math.cos(pitch)-z*Math.sin(pitch),depth=cy*Math.sin(pitch)+z*Math.cos(pitch);
    const flight=animation.flight,shrink=1-flight*.45;
    const headingX=Math.cos(yaw),headingY=Math.sin(yaw)*Math.sin(pitch),length=Math.hypot(headingX,headingY);
    const travelX=flight*2.2*headingX/length,travelY=flight*2.2*headingY/length;
    return [(.5+x*scale*shrink+travelX)*diagram.width,
        (.5+y*scale*shrink+travelY)*diagram.height,depth];
}
function drawTriangle(ctx, vertices) {
    const uv=vertices.map(v=>PaperFold.onBoard(v.source).map(n=>n*texture.width));
    const out=vertices.map(v=>project(v.p));
    const [s0,s1,s2]=uv,[d0,d1,d2]=out;
    const ux=s1[0]-s0[0],uy=s1[1]-s0[1],vx=s2[0]-s0[0],vy=s2[1]-s0[1],det=ux*vy-uy*vx;
    if(Math.abs(det)<1e-7)return;
    const winding=(d1[0]-d0[0])*(d2[1]-d0[1])-(d1[1]-d0[1])*(d2[0]-d0[0]);
    if(Math.abs(winding)<.001)return;
    ctx.save();ctx.beginPath();out.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip();
    if(winding>0) {
        const dx1=d1[0]-d0[0],dx2=d2[0]-d0[0],dy1=d1[1]-d0[1],dy2=d2[1]-d0[1];
        const a=(dx1*vy-dx2*uy)/det,c=(dx2*ux-dx1*vx)/det;
        const b=(dy1*vy-dy2*uy)/det,d=(dy2*ux-dy1*vx)/det;
        ctx.setTransform(a,b,c,d,d0[0]-a*s0[0]-c*s0[1],d0[1]-b*s0[0]-d*s0[1]);ctx.drawImage(texture,0,0);
    } else {ctx.fillStyle='#f7f5ef';ctx.fillRect(0,0,diagram.width,diagram.height);}
    ctx.restore();
}
function draw() {
    const ctx=diagram.getContext('2d'),size=diagram.width;
    ctx.clearRect(0,0,size,size);ctx.fillStyle='#fff';ctx.fillRect(0,0,size,size);
    if(animation.phase==='idle' || animation.phase==='waiting') {
        if(material.complete && material.naturalWidth)ctx.drawImage(material,0,0,size,size);return;
    }
    if(animation.phase==='done')return;
    const faces=PaperFold.texturedPose(model,animation.step,animation.progress).map((vertices,index)=>({
        vertices,index,depth:vertices.reduce((sum,v)=>sum+project(v.p)[2],0)/vertices.length
    })).sort((a,b)=>a.depth-b.depth||a.index-b.index);
    for(const {vertices} of faces) {
        for(let i=1;i<vertices.length-1;i++)drawTriangle(ctx,[vertices[0],vertices[i],vertices[i+1]]);
        const projected=vertices.map(v=>project(v.p));
        ctx.beginPath();projected.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();
        ctx.strokeStyle='rgba(110,110,110,.42)';ctx.lineWidth=size/1500;ctx.stroke();
    }
}
function tick(now) {
    frame=0;
    if(animation.started===null)animation.started=now;
    if(animation.phase==='waiting') {
        if(now-animation.started>=700){animation.phase='folding';animation.started=now;}
    } else if(animation.phase==='folding') {
        const t=Math.min(1,(now-animation.started)/config.foldDuration);animation.progress=t*t*(3-2*t);
        if(t===1){animation.step++;animation.progress=0;animation.started=now;
            if(animation.step===model.steps.length)animation.phase='orienting';}
    } else if(animation.phase==='orienting') {
        const t=Math.min(1,(now-animation.started)/config.orientDuration);
        animation.orientation=t*t*(3-2*t);
        if(t===1){animation.phase='flying';animation.started=now;}
    } else if(animation.phase==='flying') {
        const t=Math.min(1,(now-animation.started)/config.flightDuration);animation.flight=t*t;
        if(t===1)animation.phase='done';
    }
    draw();if(animation.phase!=='done')frame=requestAnimationFrame(tick);
}
function startAnimation() {
    if(animation.phase!=='idle')return;
    animation.phase='waiting';animation.started=null;frame=requestAnimationFrame(tick);
}
function openPanel(index) {
    if(status!=='playing' || clicked[index])return;
    clicked[index]=true;actionLog.push(index);panelButtons[index].classList.add('open');panelButtons[index].disabled=true;
    if(clicked.every(Boolean))startAnimation();
}
function allOpen() {
    if(status==='playing')return;
    showAll=true;panelButtons.forEach(button=>{button.classList.add('open');button.disabled=true;});startAnimation();
}
function make_tweet(result) {
    const rows=Array.from({length:5},(_,r)=>result.grid.slice(r*5,r*5+5).join('')).join('\n');
    const actions=result.actions.map(i=>i<0?'z':String.fromCharCode(97+i)).join('');
    return `CASE${config.caseId}\n\nScore: ${result.score}/25 (${result.attempt}回目)\n${rows}\n#NaguruzoMondo\n${location.origin}${location.pathname}?ac=${actions}`;
}
function tweet(text) {window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`,'_blank','noopener,noreferrer');}
function submitAnswer() {
    if(status!=='playing')return;
    const normalize=value=>value.trim().normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
    if(config.answers.some(answer=>normalize(answer)===normalize(document.getElementById('answerInput').value))) {
        status='solved';finalResult={score:clicked.filter(value=>!value).length,grid:clicked.map(value=>value?'⬜':'🟨'),attempt:4-remainingAttempts,actions:actionLog.slice()};
        panelButtons.forEach(button=>{button.disabled=true;});showResultButtons(make_tweet(finalResult));window.showCaseMessage('正解！');
    } else {
        remainingAttempts--;actionLog.push(-1);
        document.getElementById('remainingAttempts').textContent=`残り解答回数: ${remainingAttempts}`;
        window.showCaseMessage('ちがいます。'+(clicked.every(Boolean)?config.hint:''));
    }
}
const assets=[material.decode()];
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
function resize() {
    const size=document.getElementById('canvas').clientWidth,dpr=Math.min(devicePixelRatio||1,3);
    diagram.width=Math.round(size*dpr);diagram.height=diagram.width;draw();
}
new ResizeObserver(resize).observe(document.getElementById('canvas'));
Promise.all(assets).then(()=>{
    texture.getContext('2d').drawImage(material,0,0,texture.width,texture.height);resize();document.getElementById('canvas').classList.add('ready');
}).catch(()=>{panelButtons.forEach((button,i)=>{if(!panelImages[i].naturalWidth)button.textContent=String(i+1);});resize();document.getElementById('canvas').classList.add('ready');});
