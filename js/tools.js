// --- Отмена ---
function doUndo() { document.execCommand('undo'); }
// --- Повтор ---
function doRedo() { document.execCommand('redo'); }

// Флаг состояния клавиатуры (надёжнее, чем проверка фокуса)
let keyboardVisible = false;

document.getElementById('showKeyboardBtn').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (keyboardVisible) {
        area.setAttribute('inputmode', 'none');
        area.blur();
        keyboardVisible = false;
    } else {
        area.removeAttribute('inputmode');
        area.focus();
        const pos = area.selectionStart || 0;
        area.setSelectionRange(pos, pos);
        keyboardVisible = true;
    }
});

if (window.visualViewport) {
    let lastViewportHeight = window.visualViewport.height;
    window.visualViewport.addEventListener('resize', () => {
        const currentHeight = window.visualViewport.height;
        if (currentHeight > lastViewportHeight + 50) {
            keyboardVisible = false;
        }
        lastViewportHeight = currentHeight;
    });
}

area.addEventListener('blur', () => {
    keyboardVisible = false;
});

// --- Вырезать ---
async function doCut() {
    const start = area.selectionStart;
    const end = area.selectionEnd;
    if (start === end) return;
    const selectedText = area.value.substring(start, end);
    internalBuffer = selectedText;
    try {
        await navigator.clipboard.writeText(selectedText);
        area.setRangeText('', start, end, 'end');
        if (typeof updateEditor === 'function') updateEditor();
        area.focus();
        localStorage.setItem('offline_text', area.value);
        if (typeof save === 'function') save();
    } catch (err) {
        console.error('Ошибка доступа к буферу:', err);
        area.setRangeText('', start, end, 'end');
    }
}

// --- Копировать ---
async function doCopy() {
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const selectedText = area.value.substring(start, end);
    if (selectedText) {
        internalBuffer = selectedText;
        try {
            await navigator.clipboard.writeText(selectedText);
            console.log("Скопировано везде");
        } catch (err) {
            console.warn("В системный буфер не попало, но сохранено внутри программы");
        }
    }
    area.focus();
}

async function doPaste() {
    let textToInsert = '';
    try {
        const clipboardText = await navigator.clipboard.readText();
        if (clipboardText) {
            textToInsert = clipboardText;
            internalBuffer = clipboardText;
        } else {
            textToInsert = internalBuffer;
        }
    } catch (err) {
        textToInsert = internalBuffer;
    }
    if (textToInsert) {
        area.focus();
        area.setRangeText(textToInsert, area.selectionStart, area.selectionEnd, 'end');
        if (typeof updateEditor === 'function') updateEditor();
        localStorage.setItem('offline_text', area.value);
        if (typeof save === 'function') save();
    }
}

area.addEventListener('cut', (event) => {
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const selectedText = area.value.substring(start, end);
    if (selectedText) {
        internalBuffer = selectedText;
        setTimeout(() => {
            updateEditor();
            localStorage.setItem('offline_text', area.value);
            if (typeof save === 'function') save();
        }, 0);
    }
});

area.addEventListener('copy', (event) => {
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const selectedText = area.value.substring(start, end);
    if (selectedText) {
        internalBuffer = selectedText;
    }
});

// === ОБРАБОТЧИК ВСТАВКИ С ДИАГНОСТИКОЙ ===
area.addEventListener('paste', (event) => {
    setTimeout(() => {
        const beforeLen = area.value.length;
        const beforeLines = area.value.split('\n').length;
        log("paste START: length=" + beforeLen + ", lines=" + beforeLines);
        
        if (beforeLen > 0 && typeof formatHTML === 'function') {
            formatHTML(0);
            
            setTimeout(() => {
                const afterLen = area.value.length;
                const afterLines = area.value.split('\n').length;
                const numsCount = lineNumbers.querySelectorAll('div').length;
                const trianglesCount = document.querySelectorAll('.fold-triangle').length;
                const tab = tabs[currentTabIndex];
                const contentLen = tab && tab.content ? tab.content.length : 0;
                const contentLines = tab && tab.content ? tab.content.split('\n').length : 0;
                
                log("paste AFTER formatHTML:");
                log("  area.value.length = " + afterLen);
                log("  area.value.lines = " + afterLines);
                log("  lineNumbers divs = " + numsCount);
                log("  fold-triangles = " + trianglesCount);
                log("  tab.content.length = " + contentLen);
                log("  tab.content.lines = " + contentLines);
                log("  tab.folds.length = " + (tab && tab.folds ? tab.folds.length : 'нет'));
                
                if (typeof updateEditor === 'function') updateEditor();
                if (typeof syncScroll === 'function') syncScroll();
                
                const afterUpdateNums = lineNumbers.querySelectorAll('div').length;
                const afterUpdateTris = document.querySelectorAll('.fold-triangle').length;
                log("  AFTER updateEditor: nums=" + afterUpdateNums + ", triangles=" + afterUpdateTris);
            }, 300);
        }
        if (typeof save === 'function') save();
    }, 200);
});
