// --- перемещения курсора стрелками ---
function moveCursor(direction) {
    area.focus();
    let start = area.selectionStart;
    const value = area.value;
    const lines = value.split('\n');
    let currentLineIdx = value.substring(0, start).split('\n').length - 1;
    let lineStartPos = value.lastIndexOf('\n', start - 1) + 1;
    let column = start - lineStartPos;
    let newPos = start;
    switch(direction) {
        case 'left':
            newPos = Math.max(0, start - 1);
            break;
        case 'right':
            newPos = Math.min(value.length, start + 1);
            break;
        case 'up':
            if (currentLineIdx > 0) {
                let prevLineLen = lines[currentLineIdx - 1].length;
                let prevLineStart = value.lastIndexOf('\n', lineStartPos - 2) + 1;
                if (lineStartPos === 0) prevLineStart = 0;
                newPos = prevLineStart + Math.min(column, prevLineLen);
            }
            break;
        case 'down':
            if (currentLineIdx < lines.length - 1) {
                let nextLineStart = value.indexOf('\n', lineStartPos) + 1;
                let nextLineLen = lines[currentLineIdx + 1].length;
                newPos = nextLineStart + Math.min(column, nextLineLen);
            }
            break;
    }
    area.setSelectionRange(newPos, newPos);
}

// ============================================================
// ПЕРЕТАСКИВАНИЕ ДЖОЙСТИКА (с защитой от клавиатуры)
// ============================================================
(function() {
    const joy = document.getElementById('cursor-joy');
    if (!joy) return;

    // Создаём ручку перетаскивания
    const handle = document.createElement('button');
    handle.className = 'joy-handle';
    handle.title = 'Перетащить джойстик';
    handle.innerHTML = '⋮⋮';
    handle.type = 'button';
    // ВАЖНО: отключаем возможность фокуса на самой ручке
    handle.setAttribute('tabindex', '-1');
    joy.appendChild(handle);

    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    // Переменные для сохранения состояния textarea на время перетаскивания
    let savedSelectionStart = 0;
    let savedSelectionEnd = 0;
    let savedInputMode = null;
    let wasFocused = false;

    // Восстановление сохранённой позиции
    const savedPos = localStorage.getItem('cursorJoyPos');
    if (savedPos) {
        try {
            const pos = JSON.parse(savedPos);
            joy.style.bottom = 'auto';
            joy.style.right = 'auto';
            joy.style.left = pos.left + 'px';
            joy.style.top = pos.top + 'px';
        } catch(e) {}
    }

    // Начало перетаскивания
    handle.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Сохраняем текущее выделение и фокус ДО начала перетаскивания
        savedSelectionStart = area.selectionStart;
        savedSelectionEnd = area.selectionEnd;
        wasFocused = (document.activeElement === area);
        savedInputMode = area.getAttribute('inputmode');

        // Снимаем фокус с textarea — это НЕ даст появиться клавиатуре
        area.blur();
        // Блокируем возможность появления клавиатуры на время перетаскивания
        area.setAttribute('inputmode', 'none');
        // Делаем textarea временно некликабельной для событий ввода
        area.style.pointerEvents = 'none';

        isDragging = true;
        handle.classList.add('active');
        joy.classList.add('dragging');

        const rect = joy.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;

        if (joy.style.bottom !== 'auto') {
            const r = joy.getBoundingClientRect();
            joy.style.left = r.left + 'px';
            joy.style.top = r.top + 'px';
            joy.style.bottom = 'auto';
            joy.style.right = 'auto';
        }

        handle.setPointerCapture(e.pointerId);
    });

    // Движение
    handle.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        e.preventDefault();

        let newLeft = e.clientX - offsetX;
        let newTop = e.clientY - offsetY;

        const maxLeft = window.innerWidth - joy.offsetWidth;
        const maxTop = window.innerHeight - joy.offsetHeight;
        newLeft = Math.max(0, Math.min(newLeft, maxLeft));
        newTop = Math.max(0, Math.min(newTop, maxTop));

        joy.style.left = newLeft + 'px';
        joy.style.top = newTop + 'px';
    });

    // Конец перетаскивания — восстанавливаем всё как было
    const stopDrag = (e) => {
        if (!isDragging) return;
        isDragging = false;
        handle.classList.remove('active');
        joy.classList.remove('dragging');

        // Сохраняем позицию
        const pos = {
            left: parseFloat(joy.style.left) || 0,
            top: parseFloat(joy.style.top) || 0
        };
        localStorage.setItem('cursorJoyPos', JSON.stringify(pos));

        // ВОССТАНОВЛЕНИЕ textarea
        area.style.pointerEvents = '';
        area.removeAttribute('inputmode');
        if (savedInputMode) {
            area.setAttribute('inputmode', savedInputMode);
        }

        // Возвращаем фокус и выделение, если оно было
        if (wasFocused) {
            area.focus({ preventScroll: true });
            // Небольшая задержка, чтобы браузер успел обработать focus
            setTimeout(() => {
                area.setSelectionRange(savedSelectionStart, savedSelectionEnd);
            }, 0);
        }

        if (e && e.pointerId) {
            try { handle.releasePointerCapture(e.pointerId); } catch(ex) {}
        }
    };

    handle.addEventListener('pointerup', stopDrag);
    handle.addEventListener('pointercancel', stopDrag);

    // Двойной клик по ручке — сброс позиции
    handle.addEventListener('dblclick', (e) => {
        e.preventDefault();
        joy.style.left = 'auto';
        joy.style.top = 'auto';
        joy.style.bottom = '80px';
        joy.style.right = '50px';
        localStorage.removeItem('cursorJoyPos');
    });
})();