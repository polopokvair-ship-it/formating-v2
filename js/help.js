// === СПРАВКА: АККОРДЕОН ===

const HELP_DATA = [
    {
        title: 'Работа с файлами',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>',
        body: `<ul>
            <li><strong>Сохранить</strong> — сохраняет текущий файл в папку <code>Documents</code> устройства</li>
            <li><strong>Сохранить как...</strong> — запрашивает имя файла и сохраняет в <code>Documents</code></li>
            <li><strong>Загрузить</strong> — открывает файл с устройства через системный диалог</li>
        </ul>`
    },
    {
        title: 'Вкладки',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
        body: `<ul>
            <li><strong>Добавить вкладку</strong> — кнопка <code>+</code> справа от вкладок</li>
            <li><strong>Закрыть вкладку</strong> — кнопка <code>×</code> на вкладке</li>
            <li><strong>Переименовать</strong> — двойной клик по вкладке</li>
            <li><strong>Переключиться</strong> — клик по вкладке</li>
            <li>Содержимое вкладок сохраняется автоматически</li>
        </ul>`
    },
    {
        title: 'Редактирование',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
        body: `<ul>
            <li><strong>Отмена / Повтор</strong> — кнопки ↶ и ↷ в верхней панели</li>
            <li><strong>Вырезать / Копировать / Вставить</strong> — кнопки ✂ 📋 📄</li>
            <li><strong>Автоформатирование</strong> — при нажатии <code>Enter</code> код автоматически выравнивается по отступам</li>
            <li><strong>Автоотступы</strong> — при вставке большого кода он форматируется автоматически</li>
            <li><strong>Tab</strong> — вставляет 4 пробела</li>
            <li><strong>Автопары</strong> — при вводе <code>" ' ( { [</code> автоматически добавляется закрывающий символ</li>
        </ul>`
    },
    {
        title: 'Сворачивание кода',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
        body: `<ul>
            <li>Слева от номеров строк видны треугольники <strong>▼</strong></li>
            <li><strong>Клик по ▼</strong> — сворачивает блок кода (между открывающим и закрывающим тегом/скобкой)</li>
            <li><strong>Клик по ▶</strong> — разворачивает блок обратно</li>
            <li>Работает для HTML-тегов, CSS-блоков <code>{...}</code> и JS-блоков</li>
            <li>При редактировании свёрнутого блока он разворачивается автоматически</li>
        </ul>`
    },
    {
        title: 'Номера строк и курсор',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
        body: `<ul>
            <li>Слева отображаются номера строк, синхронизированные со скроллом</li>
            <li>Текущая строка подсвечивается оранжевым</li>
            <li>Номера строк идут на всю высоту документа</li>
        </ul>`
    },
    {
        title: 'Цвет',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="10.5" r="2.5"/><circle cx="8.5" cy="7.5" r="2.5"/><circle cx="6.5" cy="12.5" r="2.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
        body: `<ul>
            <li>Кнопка палитры в верхней панели открывает выбор цвета</li>
            <li>Доступны: гексагональная палитра, оттенки, готовые цвета</li>
            <li>Выбранный цвет вставляется в код как <code>#rrggbb</code></li>
        </ul>`
    },
    {
        title: 'Клавиатура',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/></svg>',
        body: `<ul>
            <li>Кнопка клавиатуры в верхней панели — показывает/скрывает клавиатуру</li>
            <li>Нижняя панель символов — быстрый ввод HTML-тегов и спецсимволов</li>
            <li>Панель быстрого доступа — часто используемые теги</li>
        </ul>`
    },
    {
        title: 'Предпросмотр',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
        body: `<ul>
            <li><strong>Предпросмотр</strong> — открывает HTML в режиме просмотра</li>
            <li>Можно вернуться к редактированию кнопкой «Назад»</li>
        </ul>`
    },
    {
        title: 'Лог и отладка',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
        body: `<ul>
            <li><strong>Скопировать лог</strong> — копирует журнал работы приложения в буфер обмена</li>
            <li>Лог содержит все действия: загрузку, сохранение, ошибки</li>
            <li>Полезно при обращении за помощью — показывает, что произошло</li>
        </ul>`
    },
    {
        title: 'Горячие клавиши',
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="#454545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
        body: `<ul>
            <li><code>Tab</code> — вставить отступ (4 пробела)</li>
            <li><code>Enter</code> — новая строка с автоотступом и форматированием</li>
            <li><code>Backspace</code> — удаляет парные скобки/кавычки вместе</li>
            <li>Двойной клик по вкладке — переименовать</li>
        </ul>`
    }
];

function initHelp() {
    const content = document.getElementById('help-content');
    if (!content) return;

    content.innerHTML = '';

    HELP_DATA.forEach((item, idx) => {
        const section = document.createElement('div');
        section.className = 'help-section';
        section.innerHTML = `
            <div class="help-section-title" data-idx="${idx}">
                <div class="help-section-icon">${item.icon}</div>
                <span>${item.title}</span>
                <div class="help-arrow">▶</div>
            </div>
            <div class="help-section-body">
                <div class="help-section-body-inner">${item.body}</div>
            </div>
        `;
        content.appendChild(section);
    });

    content.querySelectorAll('.help-section-title').forEach(title => {
        title.addEventListener('click', () => {
            const section = title.parentElement;
            const wasOpen = section.classList.contains('open');
            // Закрыть все
            content.querySelectorAll('.help-section').forEach(s => s.classList.remove('open'));
            // Открыть текущую, если была закрыта
            if (!wasOpen) section.classList.add('open');
        });
    });
}

function openHelp() {
    const overlay = document.getElementById('help-overlay');
    if (overlay) {
        overlay.classList.add('active');
        if (typeof hideAllDropdowns === 'function') hideAllDropdowns();
    }
}

function closeHelp() {
    const overlay = document.getElementById('help-overlay');
    if (overlay) overlay.classList.remove('active');
}

// Закрытие по клику на фон
document.addEventListener('click', (e) => {
    const overlay = document.getElementById('help-overlay');
    if (overlay && e.target === overlay) closeHelp();
});

log("help.js загружен");
