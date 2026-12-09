// --- Выбрать всё ---
function doSelectAll() { area.select(); }

function handleClear() {
    area.value = "";
    localStorage.removeItem("offline_text");
}

// Удалить всё
let clearConfirm = false;
function clearAll() {
    const btn = document.getElementById('clearBtn');
    if (!clearConfirm) {
        clearConfirm = true;
        btn.innerText = "Точно очистить?";
        btn.style.color = "red";
        setTimeout(() => {
            clearConfirm = false;
            btn.innerText = "Очистить всё";
            btn.style.color = "";
        }, 3000);
        return;
    }
    area.focus();
    area.setSelectionRange(0, area.value.length);
    document.execCommand('delete', false, null);
    clearConfirm = false;
    btn.innerText = "Очистить всё";
    btn.style.color = "";
    // Обнуляем folds, чтобы reconstruct не вернул скрытые строки
    if (typeof tabs !== 'undefined' && tabs[currentTabIndex]) {
        tabs[currentTabIndex].folds = [];
        tabs[currentTabIndex].content = "";
    }
    log("clearAll: очищено, folds обнулены");
    save();
    showBlock();
}

// --- дублировать строку ---
function duplicateCurrentLine() {
    area.focus();
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const value = area.value;
    const startLine = (value.lastIndexOf('\n', start - 1) + 1);
    let endLine = value.indexOf('\n', end);
    if (endLine === -1) endLine = value.length;
    const lineText = value.substring(startLine, endLine);

    // Если текущая строка — открывающая свёрнутого блока, сначала разворачиваем
    const vIdx = value.substring(0, start).split('\n').length - 1;
    if (typeof unfoldBlockAtVisibleLine === 'function') {
        if (unfoldBlockAtVisibleLine(vIdx)) {
            log(`duplicateCurrentLine: развёрнут блок на vIdx=${vIdx}`);
            return; // после разворачивания строка уже полная, дублируем заново
        }
    }

    area.setSelectionRange(endLine, endLine);
    const textToInsert = '\n' + lineText;
    if (document.execCommand('insertText', false, textToInsert)) {
        const newStart = endLine + 1;
        const newEnd = newStart + lineText.length;
        area.setSelectionRange(newStart, newEnd);
    }
    log("duplicateCurrentLine");
    if (typeof save === 'function') save();
}

// --- Выделить строку ---
function selectCurrentLine() {
    area.focus();
    const pos = area.selectionStart;
    const value = area.value;
    const startLine = value.lastIndexOf('\n', pos - 1) + 1;
    let endLine = value.indexOf('\n', pos);
    if (endLine === -1) endLine = value.length;
    area.setSelectionRange(startLine, endLine);
    save();
    showBlock();
}

// --- Удалить строку ---
function deleteCurrentLine() {
    area.focus();
    const text = area.value;
    const pos = area.selectionStart;
    const vIdx = text.substring(0, pos).split('\n').length - 1;

    // КРИТИЧНО: если строка — открывающая свёрнутого блока, удаляем fold,
    // иначе reconstruct() вернёт скрытые строки (закрывающий тег) обратно
    if (typeof removeFoldAtVisibleLine === 'function') {
        removeFoldAtVisibleLine(vIdx);
    }

    const start = text.lastIndexOf('\n', pos - 1) + 1;
    let end = text.indexOf('\n', pos);
    let endWithBr = (end !== -1) ? end + 1 : text.length;
    area.classList.add('flash-area');
    setTimeout(() => area.classList.remove('flash-area'), 150);
    area.setSelectionRange(start, endWithBr);
    document.execCommand('delete', false, null);
    area.setSelectionRange(start, start);
    hideAllDropdowns();
    log(`deleteCurrentLine: vIdx=${vIdx} удалена`);
    if (typeof save === 'function') save();
    if (typeof updateEditor === 'function') updateEditor();
}

// --- Удалить пустую строку ---
function deleteEmptyLine() {
    const areaEl = document.getElementById('area');
    areaEl.focus();
    const pos = areaEl.selectionStart;
    const value = areaEl.value;
    const startLine = value.lastIndexOf('\n', pos - 1) + 1;
    let endLine = value.indexOf('\n', pos);
    if (endLine === -1) endLine = value.length;
    const lineText = value.substring(startLine, endLine);
    if (lineText.trim() === "") {
        let deleteStart = startLine;
        let deleteEnd = endLine;
        if (value[endLine] === '\n') {
            deleteEnd = endLine + 1;
        } else if (startLine > 0 && value[startLine - 1] === '\n') {
            deleteStart = startLine - 1;
        }
        areaEl.value = value.substring(0, deleteStart) + value.substring(deleteEnd);
        areaEl.setSelectionRange(deleteStart, deleteStart);
        updateEditor();
        if (typeof save === "function") save();
    }
}

// --- Перевод каретки в конец текущей строки (End) ---
function moveEndWithSmoothScroll(element) {
    if (!element) return;
    element.focus();
    const text = element.value;
    const pos = element.selectionStart;
    let lineEnd = text.indexOf('\n', pos);
    if (lineEnd === -1) lineEnd = text.length;
    element.setSelectionRange(lineEnd, lineEnd);
    const targetScrollLeft = element.scrollWidth;
    element.scrollTo({
        left: targetScrollLeft,
        behavior: 'smooth'
    });
    if (typeof updateEditor === 'function') updateEditor();
}

// --- Перевод каретки в начало текущей строки (Home) ---
function moveStartWithSmoothScroll(element) {
    if (!element) return;
    element.focus();
    const text = element.value;
    const pos = element.selectionStart;
    const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    if (pos === lineStart) return;
    element.setSelectionRange(lineStart, lineStart);
    element.scrollTo({
        left: 0,
        behavior: 'smooth'
    });
    if (typeof updateEditor === 'function') updateEditor();
}

log("redact.js загружен");