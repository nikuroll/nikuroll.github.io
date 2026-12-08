'use strict';

const columns = 3;
const rows = 5;
const grid = document.getElementById('mochi-grid');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const buttons = [];
const actions = [];
const answerChoices = document.getElementById('answer-choices');
const answerButtons = [...answerChoices.querySelectorAll('button')];
const shareButton = document.getElementById('share-result');
const openAllButton = document.getElementById('open-all');
const explanation = document.getElementById('explanation-message');
let finished = false;
let shareText = '';

function pickMochi(button, mochi, fromKeyboard) {
    if (button.disabled || finished) return;
    actions.push(buttons.indexOf(button));
    button.disabled = true;
    const finish = () => {
        button.classList.remove('is-picking');
        button.classList.add('is-picked');
    };

    if (reducedMotion.matches) {
        finish();
    } else {
        mochi.addEventListener('animationend', finish, { once: true });
        mochi.addEventListener('animationcancel', finish, { once: true });
        button.classList.add('is-picking');
    }

    if (fromKeyboard) {
        const index = buttons.indexOf(button);
        const next = buttons.slice(index + 1).find(candidate => !candidate.disabled)
            ?? buttons.find(candidate => !candidate.disabled);
        (next ?? answerButtons[0]).focus({ preventScroll: Boolean(next) });
    }
}

for (let index = 0; index < columns * rows; index++) {
    const button = document.createElement('button');
    const mochi = document.createElement('span');
    button.type = 'button';
    button.className = 'mochi-pick';
    button.setAttribute('aria-label', `${Math.floor(index / columns) + 1}段目・${index % columns + 1}列目の餅を取る`);
    mochi.className = 'mochi';
    button.append(mochi);
    grid.append(button);
    buttons.push(button);

    let press = null;
    button.addEventListener('pointerdown', event => {
        if (event.isPrimary && event.button === 0) {
            press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
        }
    });
    button.addEventListener('pointermove', event => {
        if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) {
            press.moved = true;
        }
    });
    button.addEventListener('pointercancel', () => { press = null; });
    button.addEventListener('pointerup', event => {
        if (press?.id !== event.pointerId) return;
        const releasedOn = document.elementFromPoint(event.clientX, event.clientY);
        press.moved ||= releasedOn !== button || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10;
    });
    button.addEventListener('click', event => {
        if (event.detail === 0 || (press && !press.moved)) pickMochi(button, mochi, event.detail === 0);
        press = null;
    });
    button.addEventListener('contextmenu', event => event.preventDefault());
}

function makeShareText(correct) {
    const score = correct ? `${buttons.filter(button => !button.disabled).length}/${buttons.length}` : '失格';
    const marks = buttons.map(button => button.disabled ? '⬜' : '🟩');
    const board = Array.from({ length: rows }, (_, row) => marks.slice(row * columns, (row + 1) * columns).join('')).join('\n');
    const play = actions.map(index => index < 0 ? 'z' : String.fromCharCode(97 + index)).join('');
    const link = new URL(location.pathname, location.origin === 'null' ? 'https://nikuroll.github.io' : location.origin);
    if (location.protocol === 'file:') link.pathname = '/NaguruzoMondo/CASE64/';
    link.searchParams.set('ac', play);
    return `CASE64\n\nScore: ${score}\n${board}\n#NaguruzoMondo\n${link.href}`;
}

async function submitAnswer(choice) {
    if (finished) return;
    finished = true;
    const correct = choice === '1000';
    if (!correct) actions.push(-1);
    shareText = makeShareText(correct);
    buttons.forEach(button => { button.disabled = true; });
    answerButtons.forEach(button => { button.disabled = true; });
    answerChoices.hidden = true;
    document.getElementById('result-buttons').hidden = false;
    await window.showCaseMessage(correct ? '正解！' : '残念！');
    shareButton.focus({ preventScroll: true });
}

answerButtons.forEach(button => {
    button.addEventListener('click', () => submitAnswer(button.value));
});

shareButton.addEventListener('click', () => {
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
});

openAllButton.addEventListener('click', () => {
    buttons.forEach(button => {
        button.classList.remove('is-picking');
        button.classList.add('is-picked');
    });
    openAllButton.disabled = true;
    explanation.hidden = false;
    explanation.querySelector('summary').focus({ preventScroll: true });
});
