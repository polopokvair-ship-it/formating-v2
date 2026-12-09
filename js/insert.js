function insert(Character) {
    const textarea = document.getElementById('area');
    textarea.focus();
    document.execCommand('insertText', false, Character);
    const start = textarea.selectionStart;
    let newPos = start;
    if (Character.includes("=''") || Character.includes('=""')) {
        newPos = (start - Character.length) + Character.indexOf("=") + 2;
    } else if (Character === '=""' || Character === "=''") {
        newPos = start - 1;
    }
    textarea.setSelectionRange(newPos, newPos);
    if (typeof updateEditor === 'function') updateEditor();
    if (typeof saveToLocalStorage === 'function') {
        saveToLocalStorage();
    } else {
        localStorage.setItem('offline_text', textarea.value);
    }
}

function insBlock(tag) {
    area.focus();
    const pos = area.selectionStart;
    const textBefore = area.value.substring(0, pos);
    const lastLine = textBefore.split('\n').pop();
    const indent = lastLine.match(/^\s*/)[0];
    const open = `<${tag}>\n${indent}\t`;
    const close = `\n${indent}</${tag}>`;
    document.execCommand('insertText', false, open + close);
    const newPos = area.selectionStart - close.length;
    area.setSelectionRange(newPos, newPos);
    if (typeof updateEditor === 'function') updateEditor();
    if (typeof save === 'function') save();
}

function ins(open, close) {
    area.focus();
    document.execCommand('insertText', false, open + close);
    if (close.length > 0) {
        const pos = area.selectionStart - close.length;
        area.setSelectionRange(pos, pos);
    }
    if (typeof updateEditor === 'function') updateEditor();
    if (typeof save === 'function') save();
}

let backspaceInterval;
let backspaceTimeout;

const backspaceAction = () => {
    area.focus();
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const value = area.value;
    if (start === end) {
        if (start > 0) {
            const pair = value.substring(start - 1, start + 1);
            if (['()', '[]', '{}', '""', "''"].includes(pair)) {
                area.setSelectionRange(start - 1, start + 1);
            } else {
                area.setSelectionRange(start - 1, start);
            }
            document.execCommand('delete', false, null);
        }
    } else {
        document.execCommand('delete', false, null);
    }
    if (typeof updateEditor === 'function') updateEditor();
    if (typeof save === 'function') save();
};

const stopBackspace = () => {
    clearTimeout(backspaceTimeout);
    clearInterval(backspaceInterval);
};

const backspaceBtn = document.getElementById('backspaceBtn');
backspaceBtn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    backspaceAction();
    backspaceTimeout = setTimeout(() => {
        backspaceInterval = setInterval(backspaceAction, 50);
    }, 500);
});
backspaceBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    backspaceAction();
    backspaceTimeout = setTimeout(() => {
        backspaceInterval = setInterval(backspaceAction, 50);
    }, 500);
});
backspaceBtn.addEventListener('mouseup', stopBackspace);
backspaceBtn.addEventListener('mouseleave', stopBackspace);
backspaceBtn.addEventListener('touchend', stopBackspace);

// ИСПРАВЛЕНО: используем execCommand('insertText') вместо setRangeText
// чтобы Undo (Ctrl+Z) работал корректно
const toggleBrackets = (open, close) => {
    area.focus();
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const value = area.value;
    const selectedText = value.substring(start, end);
    
    const isWrapped = value.substring(start - open.length, start) === open &&
                      value.substring(end, end + close.length) === close;
    
    if (isWrapped) {
        // РАСПАКОВКА: удаляем внешние скобки
        // Выделяем от (start - open.length) до (end + close.length)
        area.setSelectionRange(start - open.length, end + close.length);
        // Вставляем только внутренний текст — execCommand добавит запись в Undo
        document.execCommand('insertText', false, selectedText);
    } else {
        // ОБОРАЧИВАНИЕ: вставляем open + текст + close одной командой
        document.execCommand('insertText', false, open + selectedText + close);
        // Выделяем только внутренний текст (без скобок)
        const newStart = start + open.length;
        const newEnd = newStart + selectedText.length;
        area.setSelectionRange(newStart, newEnd);
    }
    
    if (typeof updateEditor === 'function') updateEditor();
    if (typeof save === 'function') save();
};

document.getElementById('quote_Btn').addEventListener('click', () => toggleBrackets("'", "'"));
document.getElementById('quoteBtn').addEventListener('click', () => toggleBrackets('"', '"'));
document.getElementById('roundBtn').addEventListener('click', () => toggleBrackets('(', ')'));
document.getElementById('squareBtn').addEventListener('click', () => toggleBrackets('[', ']'));
document.getElementById('curlyBtn').addEventListener('click', () => toggleBrackets('{', '}'));