'use strict';

const answer = 'チラシ';
const hint = 'カタカナを反転させて別のカタカナにするという高度な操作が要求されます。たとえば「ツ」を裏返すと「シ」になります。「モ」は頑張れば「チ」と読めます。';
const explanationMessage = 'カタカナを１文字ずつ裏返し、似た形の字を読みます。\n「カニ」は「セリ」、「ツメ」は「シメ」。\n「モルツ」も「モ」をちょっと強引に「チ」と読めば「チラシ」になります。';

const input = document.getElementById('answerInput');
const panels = document.getElementById('panels');
const actionLog = [];
let remainingAttempts = 3;
let solved = false;

function openPanel(button, index) {
    if (solved || button.disabled) return;
    button.disabled = true;
    button.classList.add('open');
    actionLog.push(String.fromCharCode(97 + index));
}

function allOpen() {
    if (solved) panels.hidden = true;
}

function resultText() {
    const grid = Array.from(panels.children, button => button.disabled ? '⬜' : '🟨');
    const rows = Array.from({ length: 5 }, (_, i) => grid.slice(i * 5, i * 5 + 5).join(''));
    const score = panels.querySelectorAll(':enabled').length;
    const url = location.origin + location.pathname + '?ac=' + actionLog.join('');
    return `CASE66\n\nScore: ${score}/25 (${4 - remainingAttempts}回目)\n${rows.join('\n')}\n#NaguruzoMondo\n${url}`;
}

function tweet(text) {
    window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(text), '_blank', 'noopener,noreferrer');
}

function submitAnswer() {
    if (solved) return;
    const value = input.value.trim().normalize('NFKC')
        .replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
    if (value === answer) {
        solved = true;
        const text = resultText();
        for (const button of panels.children) button.disabled = true;
        showResultButtons(text);
        window.showCaseMessage('正解！');
        return;
    }
    remainingAttempts--;
    actionLog.push('z');
    document.getElementById('remainingAttempts').textContent = `残り解答回数: ${remainingAttempts}`;
    window.showCaseMessage('ちがいます。' + (panels.querySelector(':enabled') ? '' : hint));
}

function createPanel(index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'panel';
    button.setAttribute('aria-label', `${index + 1}番を開ける`);
    const image = new Image();
    image.src = `../images/pic(${index + 26}).PNG`;
    image.alt = String(index + 1);
    image.draggable = false;
    button.append(image);
    panels.append(button);

    let press = null;
    button.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        button.setPointerCapture(event.pointerId);
        press = event;
    });
    function moved(event) {
        return Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) > 10;
    }
    button.addEventListener('pointermove', event => {
        if (press?.pointerId === event.pointerId && moved(event)) press = null;
    });
    button.addEventListener('pointercancel', () => { press = null; });
    button.addEventListener('pointerup', event => {
        if (press?.pointerId !== event.pointerId) return;
        if (!moved(event)) openPanel(button, index);
        press = null;
    });
    button.addEventListener('click', event => {
        if (event.detail === 0) openPanel(button, index);
    });
    return image.decode();
}

const assets = Array.from({ length: 25 }, (_, index) => createPanel(index));
const diagram = document.getElementById('diagram');
assets.push(diagram.decode().catch(() => {
    diagram.src = 'images/question.svg';
    return diagram.decode();
}));
Promise.allSettled(assets).then(() => document.getElementById('canvas').classList.add('ready'));

document.getElementById('submitAnswer').addEventListener('click', submitAnswer);
input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    submitAnswer();
});
