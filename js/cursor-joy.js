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
// ДЖОЙСТИК КУРСОРА — простое позиционирование right/bottom
// ============================================================
(function() {
    const joy = document.getElementById('cursor-joy');
    if (!joy) return;

    const handle = document.createElement('button');
    handle.className = 'joy-handle';
    handle.title = 'Перетащить джойстик';
    handle.innerHTML = '⋮⋮';
    handle.type = 'button';
    handle.setAttribute('tabindex', '-1');
    joy.appendChild(handle);

    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;
    let dragPointerId = null;

    let savedSelectionStart = 0;
    let savedSelectionEnd = 0;
    let wasFocused = false;

    // Позиция: отступ от правого и нижнего края ЭКРАНА
    let joyRight = 50;
    let joyBottom = 80;

    const savedPos = localStorage.getItem('cursorJoyPos');
    if (savedPos) {
        try {
            const pos = JSON.parse(savedPos);
            joyRight = pos.right || 50;
            joyBottom = pos.bottom || 80;
        } catch(e) {}
    }

    // Высота верхних панелей (toolbar + tabs)
    function getTopHeight() {
        let h = 0;
        const toolbar = document.getElementById('toolbar');
        const tabsWrapper = document.querySelector('.tabs-wrapper');
        if (toolbar && toolbar.offsetHeight > 0) h += toolbar.offsetHeight;
        if (tabsWrapper && tabsWrapper.offsetHeight > 0) h += tabsWrapper.offsetHeight;
        return h;
    }

    // Высота нижних панелей (quick-panel + simbol-panel)
    function getBottomPanelsHeight() {
        let h = 0;
        const panels = [
            document.getElementById('quick-panel'),
            document.getElementById('simbol-panel')
        ];
        panels.forEach(p => {
            if (p && p.offsetHeight > 0 && p.style.display !== 'none') {
                h += p.offsetHeight;
            }
        });
        return h;
    }

    // Высота клавиатуры (разница между innerHeight и visualViewport.height)
    function getKeyboardHeight() {
        const vv = window.visualViewport;
        if (!vv) return 0;
        const kb = window.innerHeight - vv.height;
        return kb > 50 ? kb : 0;
    }

    // Применить позицию
    function applyJoyPosition() {
        if (!joy) return;
        const panelsH = getBottomPanelsHeight();
        const kbH = getKeyboardHeight();
        
        joy.style.position = 'fixed';
        joy.style.right = joyRight + 'px';
        joy.style.bottom = (joyBottom + panelsH + kbH) + 'px';
        joy.style.left = 'auto';
        joy.style.top = 'auto';
        joy.style.transform = '';
        joy.style.zIndex = '9998';
    }

    // Ограничить позицию рамками экрана
    function clampPosition(right, bottom) {
        const joyW = joy.offsetWidth || 100;
        const joyH = joy.offsetHeight || 100;
        const panelsH = getBottomPanelsHeight();
        const kbH = getKeyboardHeight();
        const topH = getTopHeight();
        const viewportH = window.visualViewport 
            ? window.visualViewport.height + window.visualViewport.offsetTop 
            : window.innerHeight;

        // Справа: не выходить за левый край
        const maxRight = window.innerWidth - joyW - 10;
        right = Math.max(10, Math.min(right, maxRight));

        // Снизу: не залезать на верхние панели
        // top джойстика = viewportH - bottom - panelsH - kbH - joyH
        // должно быть >= topH
        const minBottom = 10;
        const maxBottom = viewportH - topH - panelsH - kbH - joyH - 10;
        bottom = Math.max(minBottom, Math.min(bottom, maxBottom));

        return { right, bottom };
    }

    applyJoyPosition();

    function onResize() {
        const clamped = clampPosition(joyRight, joyBottom);
        joyRight = clamped.right;
        joyBottom = clamped.bottom;
        applyJoyPosition();
    }

    if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', onResize);
        window.visualViewport.addEventListener('scroll', onResize);
    }
    window.addEventListener('resize', onResize);

    if (area) {
        area.addEventListener('focus', () => {
            setTimeout(applyJoyPosition, 100);
            setTimeout(applyJoyPosition, 300);
            setTimeout(applyJoyPosition, 600);
        });
        area.addEventListener('blur', () => {
            setTimeout(applyJoyPosition, 100);
            setTimeout(applyJoyPosition, 300);
        });
    }

    function restoreTextarea() {
        if (!area) return;
        area.style.pointerEvents = '';
        area.style.pointerEvents = 'auto';
        area.removeAttribute('inputmode');
        area.inputMode = 'text';
        area.setAttribute('inputmode', 'text');

        if (wasFocused) {
            area.focus({ preventScroll: true });
            setTimeout(() => {
                try {
                    area.setSelectionRange(savedSelectionStart, savedSelectionEnd);
                } catch(e) {}
            }, 50);
        }
    }

    function startDrag(e) {
        e.preventDefault();
        e.stopPropagation();

        savedSelectionStart = area.selectionStart;
        savedSelectionEnd = area.selectionEnd;
        wasFocused = (document.activeElement === area);

        area.blur();
        area.setAttribute('inputmode', 'none');
        area.style.pointerEvents = 'none';

        isDragging = true;
        dragPointerId = e.pointerId;
        handle.classList.add('active');
        joy.classList.add('dragging');

        const rect = joy.getBoundingClientRect();
        offsetX = e.clientX - rect.left;
        offsetY = e.clientY - rect.top;

        try {
            handle.setPointerCapture(e.pointerId);
        } catch(ex) {}
    }

    function onDrag(e) {
        if (!isDragging) return;
        e.preventDefault();

        const panelsH = getBottomPanelsHeight();
        const kbH = getKeyboardHeight();
        const viewportH = window.visualViewport 
            ? window.visualViewport.height + window.visualViewport.offsetTop 
            : window.innerHeight;

        // Вычисляем right и bottom от курсора
        let newRight = window.innerWidth - e.clientX + offsetX - joy.offsetWidth;
        let newBottom = viewportH - e.clientY + offsetY - joy.offsetHeight - panelsH - kbH;

        const clamped = clampPosition(newRight, newBottom);
        joyRight = clamped.right;
        joyBottom = clamped.bottom;

        applyJoyPosition();
    }

    function endDrag(e) {
        if (!isDragging) return;
        isDragging = false;
        dragPointerId = null;
        handle.classList.remove('active');
        joy.classList.remove('dragging');

        localStorage.setItem('cursorJoyPos', JSON.stringify({ 
            right: joyRight, 
            bottom: joyBottom 
        }));

        restoreTextarea();
        setTimeout(applyJoyPosition, 50);

        if (e && e.pointerId) {
            try { handle.releasePointerCapture(e.pointerId); } catch(ex) {}
        }
    }

    handle.addEventListener('pointerdown', startDrag);
    handle.addEventListener('pointermove', onDrag);
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
    handle.addEventListener('pointerleave', (e) => {
        if (isDragging) endDrag(e);
    });

    document.addEventListener('pointerup', (e) => {
        if (isDragging && e.pointerId === dragPointerId) {
            endDrag(e);
        }
    });
    document.addEventListener('pointercancel', (e) => {
        if (isDragging && e.pointerId === dragPointerId) {
            endDrag(e);
        }
    });

    handle.addEventListener('dblclick', (e) => {
        e.preventDefault();
        joyRight = 50;
        joyBottom = 80;
        const clamped = clampPosition(joyRight, joyBottom);
        joyRight = clamped.right;
        joyBottom = clamped.bottom;
        applyJoyPosition();
        localStorage.removeItem('cursorJoyPos');
    });
})();
