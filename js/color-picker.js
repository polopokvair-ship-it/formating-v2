// ============================================================
// КАСТОМНЫЙ PICKER ЦВЕТА: ГЕКСАГОНАЛЬНЫЙ ПИКЕР + ОТТЕНКИ + ПАЛИТРА
// ============================================================

(function() {
    const cpBtn = document.getElementById('color-picker-btn');
    const cpPopup = document.getElementById('colorPickerPopup');
    const cpGrid = document.getElementById('colorGrid');
    const cpPreview = document.getElementById('colorPreview');
    const cpValueHex = document.getElementById('colorValueHex');
    const cpValueRgba = document.getElementById('colorValueRgba');
    const cpAlphaSlider = document.getElementById('cpAlphaSlider');
    const cpAlphaLabel = document.getElementById('cpAlphaLabel');
    const cpInsertBtn = document.getElementById('insertColorBtn');
    const cpCloseBtn = document.getElementById('closeColorPickerBtn');
    const cpFormatBtns = document.querySelectorAll('.color-format-btn');
    const cpTabBtns = document.querySelectorAll('.cp-tab-btn');
    const cpTabPalette = document.getElementById('cpTabPalette');
    const cpTabPicker = document.getElementById('cpTabPicker');
    const cpTabShades = document.getElementById('cpTabShades');
    const cpHexCanvas = document.getElementById('cpHexCanvas');
    const cpHexCursor = document.getElementById('cpHexCursor');
    const shadesContainer = document.getElementById('shadesContainer');

    if (!cpBtn || !cpPopup) {
        if (typeof log === 'function') log("color-picker.js: элементы не найдены");
        return;
    }

    // Коллекция базовых цветов (32 популярных)
    const colorCollection = [
        '#000000', '#FFFFFF', '#808080', '#C0C0C0',
        '#FF0000', '#FF8000', '#FFFF00', '#80FF00',
        '#00FF00', '#00FF80', '#00FFFF', '#0080FF',
        '#0000FF', '#8000FF', '#FF00FF', '#FF0080',
        '#800000', '#804000', '#808000', '#408000',
        '#008000', '#008040', '#008080', '#004080',
        '#000080', '#400080', '#800080', '#800040',
        '#FF4444', '#44FF44', '#4444FF', '#FFD700'
    ];

    // Базовые цвета для вкладки "Оттенки" (как на изображениях Masharoff)
    const shadeFamilies = [
        { name: 'Красный',   hue: 0 },
        { name: 'Оранж',     hue: 30 },
        { name: 'Жёлтый',    hue: 60 },
        { name: 'Лайм',      hue: 90 },
        { name: 'Зелёный',   hue: 120 },
        { name: 'Бирюза',    hue: 150 },
        { name: 'Циан',      hue: 180 },
        { name: 'Голубой',   hue: 210 },
        { name: 'Синий',     hue: 240 },
        { name: 'Индиго',    hue: 270 },
        { name: 'Фиолет',    hue: 300 },
        { name: 'Пурпур',    hue: 330 },
        { name: 'Розовый',   hue: 345 },
        { name: 'Серый',     hue: 0, gray: true }
    ];

    // Состояние
    let state = {
        hue: 0,
        saturation: 1,
        value: 1,
        alpha: 1,
        format: 'hex',
        activeTab: 'picker'
    };

    // HSV → RGB
    function hsvToRgb(h, s, v) {
        h = ((h % 360) + 360) % 360 / 360;
        let r, g, b;
        const i = Math.floor(h * 6);
        const f = h * 6 - i;
        const p = v * (1 - s);
        const q = v * (1 - f * s);
        const t = v * (1 - (1 - f) * s);
        switch (i % 6) {
            case 0: r = v; g = t; b = p; break;
            case 1: r = q; g = v; b = p; break;
            case 2: r = p; g = v; b = t; break;
            case 3: r = p; g = q; b = v; break;
            case 4: r = t; g = p; b = v; break;
            case 5: r = v; g = p; b = q; break;
        }
        return {
            r: Math.round(r * 255),
            g: Math.round(g * 255),
            b: Math.round(b * 255)
        };
    }

    function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, v = max;
        const d = max - min;
        s = max === 0 ? 0 : d / max;
        if (max === min) {
            h = 0;
        } else {
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s, v: v };
    }

    function hexToRgb(hex) {
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        if (hex.length === 8) hex = hex.substring(0, 6);
        const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }

    function rgbToHex(r, g, b) {
        return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
    }

    function getCurrentRgb() {
        return hsvToRgb(state.hue, state.saturation, state.value);
    }

    function getColorString() {
        const rgb = getCurrentRgb();
        if (state.format === 'hex') {
            const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
            if (state.alpha < 1) {
                const alpha = Math.round(state.alpha * 255).toString(16).padStart(2, '0').toUpperCase();
                return hex + alpha;
            }
            return hex;
        } else {
            return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${state.alpha.toFixed(2)})`;
        }
    }

    function updatePreview() {
        const rgb = getCurrentRgb();
        const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
        cpPreview.style.backgroundColor = `rgba(${rgb.r},${rgb.g},${rgb.b},${state.alpha})`;
        cpValueHex.textContent = hex;
        cpValueRgba.textContent = `rgba(${rgb.r},${rgb.g},${rgb.b},${state.alpha.toFixed(2)})`;
        drawHexCursor();
    }

    // ===== ГЕКСАГОНАЛЬНЫЙ ПИКЕР =====
    const HEX_RADIUS = 130; // радиус гексагона
    const HEX_CENTER = 140; // центр canvas (280/2)

    function drawHexagon() {
        const ctx = cpHexCanvas.getContext('2d');
        const w = cpHexCanvas.width;
        const h = cpHexCanvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const r = HEX_RADIUS;

        ctx.clearRect(0, 0, w, h);

        // 6 углов гексагона (начиная с верхнего, по часовой)
        const corners = [];
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 2;
            corners.push({
                x: cx + r * Math.cos(angle),
                y: cy + r * Math.sin(angle)
            });
        }

        // Цвета углов (hue): 0°, 60°, 120°, 180°, 240°, 300°
        const cornerHues = [0, 60, 120, 180, 240, 300];

        // Рисуем 6 треугольников от центра к углам
        for (let i = 0; i < 6; i++) {
            const next = (i + 1) % 6;
            const hue1 = cornerHues[i];
            const hue2 = cornerHues[next];

            // Градиент от центра (белый) к середине стороны (чистый цвет между hue1 и hue2)
            const midX = (corners[i].x + corners[next].x) / 2;
            const midY = (corners[i].y + corners[next].y) / 2;
            const midHue = (hue1 + hue2) / 2;

            const grad = ctx.createLinearGradient(cx, cy, midX, midY);
            grad.addColorStop(0, '#FFFFFF');
            grad.addColorStop(1, `hsl(${midHue}, 100%, 50%)`);

            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(corners[i].x, corners[i].y);
            ctx.lineTo(corners[next].x, corners[next].y);
            ctx.closePath();
            ctx.fillStyle = grad;
            ctx.fill();
        }

        // Рисуем контур гексагона
        ctx.beginPath();
        ctx.moveTo(corners[0].x, corners[0].y);
        for (let i = 1; i < 6; i++) {
            ctx.lineTo(corners[i].x, corners[i].y);
        }
        ctx.closePath();
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    function drawHexCursor() {
        const cx = HEX_CENTER;
        const cy = HEX_CENTER;
        // Преобразуем HSV в декартовы координаты внутри гексагона
        // Упрощённо: используем полярные координаты
        const angleRad = (state.hue - 90) * Math.PI / 180;
        const maxR = HEX_RADIUS * state.saturation;
        const x = cx + maxR * Math.cos(angleRad);
        const y = cy + maxR * Math.sin(angleRad);

        const popupRect = cpPopup.getBoundingClientRect();
        const canvasRect = cpHexCanvas.getBoundingClientRect();
        // Позиционируем курсор относительно popup
        cpHexCursor.style.display = 'block';
        cpHexCursor.style.left = (canvasRect.left - popupRect.left + x * (canvasRect.width / cpHexCanvas.width)) + 'px';
        cpHexCursor.style.top = (canvasRect.top - popupRect.top + y * (canvasRect.height / cpHexCanvas.height)) + 'px';
        cpHexCursor.style.backgroundColor = `rgba(${getCurrentRgb().r},${getCurrentRgb().g},${getCurrentRgb().b},${state.alpha})`;
    }

    function handleHexClick(e) {
        const rect = cpHexCanvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const x = (clientX - rect.left) * (cpHexCanvas.width / rect.width);
        const y = (clientY - rect.top) * (cpHexCanvas.height / rect.height);
        const cx = cpHexCanvas.width / 2;
        const cy = cpHexCanvas.height / 2;

        const dx = x - cx;
        const dy = y - cy;
        let angle = Math.atan2(dy, dx) * 180 / Math.PI + 90;
        if (angle < 0) angle += 360;

        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxDist = HEX_RADIUS;
        const saturation = Math.min(1, dist / maxDist);

        state.hue = angle;
        state.saturation = saturation;
        updatePreview();
    }

    let isDraggingHex = false;
    cpHexCanvas.addEventListener('mousedown', (e) => {
        isDraggingHex = true;
        handleHexClick(e);
    });
    cpHexCanvas.addEventListener('touchstart', (e) => {
        isDraggingHex = true;
        handleHexClick(e);
    }, { passive: true });
    document.addEventListener('mousemove', (e) => {
        if (isDraggingHex) handleHexClick(e);
    });
    document.addEventListener('touchmove', (e) => {
        if (isDraggingHex) handleHexClick(e);
    }, { passive: true });
    document.addEventListener('mouseup', () => { isDraggingHex = false; });
    document.addEventListener('touchend', () => { isDraggingHex = false; });

    // ===== ВКЛАДКА ОТТЕНКОВ =====
    function buildShades() {
        shadesContainer.innerHTML = '';
        shadeFamilies.forEach(family => {
            const col = document.createElement('div');
            col.className = 'shade-column';
            
            const title = document.createElement('div');
            title.className = 'shade-column-title';
            title.textContent = family.name;
            col.appendChild(title);

            // 10 оттенков от светлого к тёмному
            for (let i = 0; i < 10; i++) {
                const lightness = 95 - i * 9; // 95%, 86%, 77%, ..., 14%
                const swatch = document.createElement('div');
                swatch.className = 'shade-swatch';
                
                let color;
                if (family.gray) {
                    color = `hsl(0, 0%, ${lightness}%)`;
                } else {
                    color = `hsl(${family.hue}, 70%, ${lightness}%)`;
                }
                swatch.style.backgroundColor = color;
                swatch.title = color;
                
                swatch.addEventListener('click', () => {
                    const rgb = hexToRgb(hslToHex(family.hue, family.gray ? 0 : 70, lightness));
                    if (rgb) {
                        const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
                        state.hue = hsv.h;
                        state.saturation = hsv.s;
                        state.value = hsv.v;
                        updatePreview();
                    }
                    shadesContainer.querySelectorAll('.shade-swatch').forEach(s => s.classList.remove('selected'));
                    swatch.classList.add('selected');
                });
                col.appendChild(swatch);
            }
            shadesContainer.appendChild(col);
        });
    }

    function hslToHex(h, s, l) {
        s /= 100;
        l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = n => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, '0');
        };
        return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
    }

    // ===== ВКЛАДКА ПАЛИТРА =====
    function buildPalette() {
        cpGrid.innerHTML = '';
        colorCollection.forEach(color => {
            const swatch = document.createElement('div');
            swatch.className = 'color-swatch';
            swatch.style.backgroundColor = color;
            swatch.title = color;
            swatch.addEventListener('click', () => {
                const rgb = hexToRgb(color);
                if (rgb) {
                    const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
                    state.hue = hsv.h;
                    state.saturation = hsv.s;
                    state.value = hsv.v;
                    updatePreview();
                }
                cpGrid.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
                swatch.classList.add('selected');
            });
            cpGrid.appendChild(swatch);
        });
    }

    function showPicker() {
        cpPopup.style.display = 'block';
        buildPalette();
        buildShades();
        drawHexagon();
        updatePreview();
    }

    function hidePicker() {
        cpPopup.style.display = 'none';
    }

    function insertColor() {
        const colorStr = getColorString();
        if (typeof area !== 'undefined' && area) {
            area.focus();
            document.execCommand('insertText', false, colorStr);
            if (typeof updateEditor === 'function') updateEditor();
            if (typeof save === 'function') save();
        }
        hidePicker();
    }

    // Переключение вкладок
    cpTabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            cpTabBtns.forEach(b => {
                b.classList.remove('active');
                b.style.borderBottom = '2px solid transparent';
                b.style.background = '#f0f0f0';
            });
            btn.classList.add('active');
            btn.style.borderBottom = '2px solid #007bff';
            btn.style.background = '#fff';
            
            const tab = btn.dataset.tab;
            state.activeTab = tab;
            cpTabPalette.style.display = 'none';
            cpTabPicker.style.display = 'none';
            cpTabShades.style.display = 'none';
            
            if (tab === 'palette') {
                cpTabPalette.style.display = 'block';
            } else if (tab === 'shades') {
                cpTabShades.style.display = 'block';
            } else {
                cpTabPicker.style.display = 'block';
                drawHexagon();
                updatePreview();
            }
        });
    });

    cpAlphaSlider.addEventListener('input', (e) => {
        state.alpha = e.target.value / 100;
        cpAlphaLabel.textContent = e.target.value + '%';
        updatePreview();
    });

    cpFormatBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            cpFormatBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.format = btn.dataset.format;
            updatePreview();
        });
    });

    cpBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (cpPopup.style.display === 'block') {
            hidePicker();
        } else {
            showPicker();
        }
    });

    cpCloseBtn.addEventListener('click', hidePicker);
    cpInsertBtn.addEventListener('click', insertColor);

    document.addEventListener('click', (e) => {
        if (cpPopup.style.display === 'block' && 
            !cpPopup.contains(e.target) && 
            e.target !== cpBtn) {
            hidePicker();
        }
    });

    if (typeof log === 'function') log("color-picker.js загружен (гексагон + оттенки + палитра)");
})();