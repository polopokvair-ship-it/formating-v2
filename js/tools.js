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
        // === СКРЫВАЕМ КЛАВИАТУРУ ===
        // 1. Блокируем возможность появления клавиатуры
        area.setAttribute('inputmode', 'none');
        // 2. Снимаем фокус
        area.blur();
        // 3. Сбрасываем флаг
        keyboardVisible = false;
    } else {
        // === ПОКАЗЫВАЕМ КЛАВИАТУРУ ===
        // 1. Разрешаем ввод
        area.removeAttribute('inputmode');
        // 2. Возвращаем фокус
        area.focus();
        // 3. Снимаем выделение текста (если оно было), оставляем курсор на месте
        const pos = area.selectionStart || 0;
        area.setSelectionRange(pos, pos);
        // 4. Ставим флаг
        keyboardVisible = true;
    }
});

// Если пользователь системно скрыл клавиатуру (кнопка "назад" на Android, 
// свайп вниз и т.д.) — фокус может остаться, но клавиатура исчезла.
// Отслеживаем это через визуальный вьюпорт (работает в современных браузерах)
if (window.visualViewport) {
    let lastViewportHeight = window.visualViewport.height;
    window.visualViewport.addEventListener('resize', () => {
        const currentHeight = window.visualViewport.height;
        // Если высота вьюпорта увеличилась — клавиатура скрылась
        if (currentHeight > lastViewportHeight + 50) {
            keyboardVisible = false;
        }
        lastViewportHeight = currentHeight;
    });
}

// Дополнительная страховка: если area потеряла фокус — клавиатура точно скрыта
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

// --- Копировать во внутреннюю переменную ---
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
        console.log(clipboardText);
        if (clipboardText) {
            textToInsert = clipboardText;
            internalBuffer = clipboardText;
        } else {
            textToInsert = internalBuffer;
        }
    } catch (err) {
        console.warn("Доступ к системному буферу закрыт, используем внутренний.");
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
        console.log("Вырезанный текст сохранен в internalBuffer:", internalBuffer);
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
        console.log("Текст скопирован в internalBuffer:", internalBuffer);
    }
});

area.addEventListener('paste', (event) => {
    const clipboardData = event.clipboardData || window.clipboardData;
    const pastedText = clipboardData.getData('text');
    if (pastedText) {
        internalBuffer = pastedText;
        console.log("Текст перехвачен в internalBuffer:", internalBuffer);
        setTimeout(() => {
            updateEditor();
            if (typeof save === 'function') save();
        }, 0);
    }
});