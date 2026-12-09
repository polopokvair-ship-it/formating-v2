const HTMLsource = 'code formating formating2 formating3 source result -->| ';

let internalBuffer = '';
let hideTimer;

let updateEditorTimer = null;
const UPDATE_DELAY = 300;

function scheduleUpdateEditor() {
    if (updateEditorTimer) clearTimeout(updateEditorTimer);
    updateEditorTimer = setTimeout(() => {
        updateEditorTimer = null;
        updateEditor();
    }, UPDATE_DELAY);
}

const debugLog = [];
function log(msg) {
    const t = new Date().toLocaleTimeString('ru-RU', { hour12: false });
    debugLog.push(`[${t}] ${msg}`);
    if (debugLog.length > 800) debugLog.shift();
    console.log(`[FV] ${msg}`);
}

function copyLogToClipboard() {
    log("=== copyLogToClipboard вызван ===");
    const tab = (typeof tabs !== 'undefined' && tabs[currentTabIndex]) ? tabs[currentTabIndex] : null;
    const header = `FormatingV LOG\nДата: ${new Date().toLocaleString('ru-RU')}\nВкладка: ${tab ? tab.name : 'нет'}\nFolds: ${tab && tab.folds ? tab.folds.length : 0}\nДлина area.value: ${area ? area.value.length : 'нет'}\n${'='.repeat(50)}\n`;
    const text = header + debugLog.join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast("Лог скопирован в буфер обмена");
            log("Лог скопирован в буфер обмена");
        }).catch(err => {
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand('copy');
        showToast("Лог скопирован в буфер обмена");
        log("Лог скопирован через fallback");
    } catch (e) {
        showToast("Ошибка копирования лога");
        log("Ошибка копирования лога: " + e.message);
    }
    document.body.removeChild(ta);
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.style.opacity = '1';
    setTimeout(() => {
        toast.style.opacity = '0';
    }, 1800);
}

const area = document.getElementById("area");
const lineNumbers = document.getElementById('line-numbers');
const lineMarker = document.getElementById('line-marker');
const arrow = document.querySelector('#cursor-joy');
const colorBtn = document.getElementById('color-picker-btn');
const colorInput = document.getElementById('native-color-picker');
const list = document.getElementById('autocomplete-list');
const highlightOverlay = document.getElementById('highlight-overlay');

const quoteBtn = document.getElementById('quoteBtn'); 
const quote_Btn = document.getElementById('quote_Btn'); 
const bracketRoundBtn = document.getElementById('roundBtn'); 
const bracketCurlyBtn = document.getElementById('curlyBtn'); 
const bracketSquareBtn = document.getElementById('squareBtn'); 

document.addEventListener('DOMContentLoaded', () => {
    log("DOMContentLoaded");
    const addBtn = document.getElementById('addTabBtn');
    if (addBtn) {
        addBtn.onclick = (e) => {
            e.preventDefault();
            addTab();
        };
    }
    renderTabs();
});

area.focus();
updateEditor();

area.addEventListener('input', () => {
    if (typeof unfoldAllOnEdit === 'function') unfoldAllOnEdit();
    scheduleUpdateEditor();
    saveToLocalStorage();
});

area.addEventListener('scroll', syncScroll);
area.addEventListener('click', updateEditor);
area.addEventListener('keyup', updateEditor);

document.querySelectorAll('.btn[data-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
        insertTag(btn.dataset.tag);
    });
});

area.addEventListener('beforeinput', (e) => {
    const pairs = { '"': '"', "'": "'", '(': ')', '{': '}', '[': ']' };
    if (pairs[e.data]) {
        e.preventDefault();
        const pos = area.selectionStart;
        const end = area.selectionEnd;
        const selected = area.value.substring(pos, end);
        const charPair = e.data + selected + pairs[e.data];
        area.setRangeText(charPair, pos, end, 'end');
        const newPos = selected ? pos + charPair.length : pos + 1;
        area.setSelectionRange(newPos, newPos);
        if (typeof updateEditor === 'function') updateEditor();
    }
});

area.addEventListener('keydown', (e) => {
    const pos = area.selectionStart;
    const val = area.value;
    const pairs = { '"': '"', "'": "'", '(': ')', '{': '}', '[': ']' };

    if (e.key === 'Backspace' && pairs[val[pos - 1]] === val[pos]) {
        e.preventDefault();
        area.setSelectionRange(pos - 1, pos + 1);
        document.execCommand('delete');
        if (typeof updateEditor === 'function') updateEditor();
        return;
    }

    if (e.key === 'Tab') {
        e.preventDefault();
        document.execCommand('insertText', false, '    ');
        return;
    }

    if (e.key === 'Enter') {
        e.preventDefault();

        const cursorPos = area.selectionStart;
        const textBefore = area.value.substring(0, cursorPos);
        const linesBefore = textBefore.split('\n');
        const currentLineIdx = linesBefore.length - 1;
        const lastLine = linesBefore[currentLineIdx];
        const indent = lastLine.match(/^\s*/)[0];

        document.execCommand('insertText', false, '\n' + indent);

        const fullLines = area.value.split('\n');
        let emptyCount = 0;
        for (let i = 0; i <= currentLineIdx + 1; i++) {
            if (fullLines[i].trim() === '') emptyCount++;
        }

        log("Enter: новая пустая строка #" + emptyCount);
        formatHTML(emptyCount);

        setTimeout(() => {
            const lineHeight = 21; 
            const cursorY = (area.value.substring(0, area.selectionStart).split('\n').length) * lineHeight;
            const visibleBottom = area.scrollTop + area.offsetHeight;
            if (cursorY > visibleBottom - 40) area.scrollTop += lineHeight + 20; 
            if (typeof syncScroll === 'function') syncScroll();
            if (typeof updateEditor === 'function') updateEditor();
        }, 0);
        return;
    }
});

/*
** ФОРМАТИРОВАНИЕ HTML — стек тегов
*/
function formatHTML(emptyLineIndex) {
    log("formatHTML start, emptyLineIndex=" + (emptyLineIndex || 'none'));
    const html = area.value;
    const tabName = (typeof tabs !== 'undefined' && tabs[currentTabIndex]) ? tabs[currentTabIndex].name : '';
    const isJs = tabName.toLowerCase().endsWith('.js') || tabName.toLowerCase().endsWith('.mjs');
    const isCss = tabName.toLowerCase().endsWith('.css');

    const useTab = html.includes('\t');
    const indentChar = useTab ? '\t' : '    ';

    const voidTags = ['br','hr','img','input','link','meta','source','wbr','col','base','area','embed','param','track'];
    const rawTags = ['script','style','pre','textarea'];

    const lines = html.split('\n');
    log("formatHTML: входных строк=" + lines.length + ", длина текста=" + html.length + ", тип=" + (isJs ? 'JS' : isCss ? 'CSS' : 'HTML'));

    const stack = [];
    let rawMode = false;
    let rawTagName = '';
    const out = [];

    const extractName = (s) => {
        const m = s.match(/^<\/?\s*([a-zA-Z][a-zA-Z0-9]*)/i);
        return m ? m[1].toLowerCase() : '';
    };

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        // JS/CSS: форматирование по { и } с учётом строк и комментариев
        if (isJs || isCss) {
            if (trimmed === '') {
                out.push('');
                continue;
            }

            // Считаем только { и }, игнорируя строки и комментарии
            let openCount = 0;
            let closeCount = 0;
            let inString = false;
            let stringChar = '';
            let inLineComment = false;
            let inBlockComment = false;

            for (let ch = 0; ch < line.length; ch++) {
                const c = line[ch];
                const next = line[ch + 1];

                if (inLineComment) continue;
                if (inBlockComment) {
                    if (c === '*' && next === '/') { inBlockComment = false; ch++; }
                    continue;
                }
                if (inString) {
                    if (c === '\\') { ch++; continue; }
                    if (c === stringChar) inString = false;
                    continue;
                }

                if (c === '/' && next === '/') { inLineComment = true; ch++; continue; }
                if (c === '/' && next === '*') { inBlockComment = true; ch++; continue; }
                if (c === '"' || c === "'" || c === '`') { inString = true; stringChar = c; continue; }

                if (c === '{') openCount++;
                if (c === '}') closeCount++;
            }

            const startsWithClose = trimmed.startsWith('}') || trimmed.startsWith(']');

            // Отступ: если строка начинается с закрывающей скобки — на уровень меньше
            let currentIndent = stack.length;
            if (startsWithClose && currentIndent > 0) {
                currentIndent--;
            }

            // Выводим строку с текущим отступом
            const ind = indentChar.repeat(currentIndent);
            out.push(ind + trimmed);

            // Обновляем стек: добавляем открытые, убираем закрытые
            const netChange = openCount - closeCount;
            if (netChange > 0) {
                for (let i = 0; i < netChange; i++) stack.push('{');
            } else if (netChange < 0) {
                for (let i = 0; i < -netChange; i++) {
                    if (stack.length > 0) stack.pop();
                }
            }

            continue;
        }

        // HTML: исходное форматирование
        if (rawMode) {
            out.push(line);
            if (trimmed.startsWith('</')) {
                const nm = extractName(trimmed);
                if (nm === rawTagName) {
                    rawMode = false;
                    rawTagName = '';
                }
            }
            continue;
        }

        if (trimmed === '') {
            out.push('');
            continue;
        }

        const ind = indentChar.repeat(stack.length);

        if (trimmed.startsWith('<!--') || trimmed.startsWith('<!')) {
            out.push(ind + trimmed);
            continue;
        }

        if (trimmed.startsWith('</')) {
            const nm = extractName(trimmed);
            const idx = stack.lastIndexOf(nm);
            if (idx !== -1) {
                stack.length = idx;
            }
            out.push(indentChar.repeat(stack.length) + trimmed);
            continue;
        }

        if (trimmed.startsWith('<')) {
            const nm = extractName(trimmed);
            const selfClose = trimmed.endsWith('/>');
            const isVoid = voidTags.includes(nm);
            const hasBothTags = nm && trimmed.startsWith('<' + nm) && trimmed.includes('</' + nm + '>');

            out.push(ind + trimmed);

            if (rawTags.includes(nm) && !selfClose && !hasBothTags) {
                rawMode = true;
                rawTagName = nm;
            } else if (!isVoid && !selfClose && !hasBothTags) {
                stack.push(nm);
            }
            continue;
        }

        out.push(ind + trimmed);
    }

    const res = out.join('\n');
    log("formatHTML: выходных строк=" + res.split('\n').length);

    area.value = res;
    if (typeof tabs !== 'undefined') tabs[currentTabIndex].folds = [];

    if (emptyLineIndex && emptyLineIndex > 0) {
        const outLines = res.split('\n');
        let count = 0;
        let targetLineIdx = -1;
        for (let i = 0; i < outLines.length; i++) {
            if (outLines[i].trim() === '') {
                count++;
                if (count === emptyLineIndex) {
                    targetLineIdx = i;
                    break;
                }
            }
        }
        if (targetLineIdx !== -1) {
            let cursorPos = 0;
            for (let i = 0; i < targetLineIdx; i++) {
                cursorPos += outLines[i].length + 1;
            }
            area.setSelectionRange(cursorPos, cursorPos);
            log("formatHTML: курсор в начале пустой строки #" + emptyLineIndex);
        } else {
            log("formatHTML: пустая строка #" + emptyLineIndex + " НЕ найдена");
        }
    }

    log("formatHTML end");
    updateEditor();
    saveToLocalStorage();
}

function updateHighlightOverlay() {
    return;
}

function updateRowHighlight() {
    if (!lineMarker || !area) return;

    const lineHeight = 21;
    const paddingTop = 3;

    const textBefore = area.value.substring(0, area.selectionStart);
    const lineIndex = textBefore.split('\n').length - 1;
 
    const topPos = (lineIndex * lineHeight) + paddingTop - area.scrollTop;

    lineMarker.style.top = topPos + 'px';

    if (typeof updateFoldedLineHighlight === 'function') {
        updateFoldedLineHighlight(lineIndex);
    } else {
        lineMarker.style.height = lineHeight + 'px';
        lineMarker.style.background = 'rgba(255, 165, 0, 0.1)';
    }

    lineMarker.style.display = (area.value === "") ? 'none' : 'block';
}

function updateEditor() {
    if (!area) return;
    
    const linesCount = area.value.split('\n').length;
    const lineHeight = 21;
    
    // Устанавливаем высоту контейнера номеров строк
    lineNumbers.style.height = (linesCount * lineHeight) + 'px';
    
    let numbersHtml = '';
    const nums = (typeof getOrigNums === 'function') ? getOrigNums() : null;
    for (let i = 0; i < linesCount; i++) {
        const num = nums ? nums[i] : (i + 1);
        numbersHtml += '<div>' + num + '</div>';
    }

    lineNumbers.innerHTML = numbersHtml;
    
    updateRowHighlight();
    updateHighlightOverlay();

    if (typeof renderFoldingTriangles === 'function') renderFoldingTriangles();
}

function syncScroll() {
    lineNumbers.style.transform = `translateY(${-area.scrollTop}px)`;
    const gutter = document.getElementById('folding-gutter');
    if (gutter) gutter.style.transform = `translateY(${-area.scrollTop}px)`;
    updateRowHighlight();
}

function saveToLocalStorage() {
    if (typeof tabs !== 'undefined' && typeof currentTabIndex !== 'undefined') {
        const fullContent = (typeof reconstruct === 'function' && tabs[currentTabIndex].folds && tabs[currentTabIndex].folds.length)
            ? reconstruct()
            : area.value;
        tabs[currentTabIndex].content = fullContent;

        const copy = tabs.map(t => ({ ...t, folds: [] }));
        localStorage.setItem('offline_tabs', JSON.stringify(copy));
        localStorage.setItem('offline_current_index', currentTabIndex);
    }
    localStorage.setItem('offline_text', area.value); 
}

function save() {
    saveToLocalStorage();
}

log("script.js загружен (без подсветки)");
