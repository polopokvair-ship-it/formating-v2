// ============================================================
// ФАЙЛОВЫЕ ОПЕРАЦИИ — Filesystem + Share (рабочий способ)
// ============================================================

function saveFile() {
    let fileName = tabs[currentTabIndex].name.trim();
    const text = area.value;
    if (!fileName.includes('.')) {
        fileName += ".txt";
    }
    saveViaShare(fileName, text);
}

function showModal() {
    const currentName = tabs[currentTabIndex].name;
    let newName = prompt("Введите имя файла:", currentName);
    
    if (newName !== null && newName.trim() !== "") {
        if (!newName.includes('.')) {
            newName += ".txt";
        }
        tabs[currentTabIndex].name = newName;
        renderTabs();
        saveToLocalStorage();
        saveViaShare(newName, area.value);
    }
}

/**
 * Рабочий способ: пишем файл в Cache, потом открываем Share с file:// URI
 */
async function saveViaShare(fileName, text) {
    // Проверяем Capacitor
    if (!window.Capacitor || !window.Capacitor.Plugins || !window.Capacitor.Plugins.Filesystem) {
        saveWithBlob(fileName, text);
        return;
    }

    try {
        const { Filesystem, Directory } = window.Capacitor.Plugins;

        // 1. Пишем файл во временную папку Cache
        const writeResult = await Filesystem.writeFile({
            path: fileName,
            data: text,
            directory: Directory.Cache,
            recursive: true
        });

        // 2. Получаем file:// URI и открываем системный диалог "Поделиться"
        if (window.Capacitor.Plugins.Share && writeResult.uri) {
            try {
                await window.Capacitor.Plugins.Share.share({
                    title: fileName,
                    url: writeResult.uri,
                    dialogTitle: 'Сохранить как...'
                });
                showToast("Отправлено: " + fileName);
                log("saveViaShare: Share открыт с uri=" + writeResult.uri);
            } catch (shareErr) {
                if (shareErr.message && shareErr.message.indexOf('canceled') !== -1) {
                    // Пользователь закрыл диалог — сохраняем напрямую в Documents
                    await saveToDocuments(fileName, text);
                } else {
                    throw shareErr;
                }
            }
        } else {
            // Share недоступен — сохраняем напрямую в Documents
            await saveToDocuments(fileName, text);
        }
    } catch (e) {
        log("saveViaShare: ошибка: " + e.message);
        // Fallback: прямое сохранение в Documents
        await saveToDocuments(fileName, text);
    }

    saveToLocalStorage();
}

/**
 * Резервный вариант: прямое сохранение в Documents/FormatingV/
 */
async function saveToDocuments(fileName, text) {
    try {
        const { Filesystem, Directory } = window.Capacitor.Plugins;

        // Создаём папку FormatingV (если ещё нет)
        try {
            await Filesystem.mkdir({
                path: 'FormatingV',
                directory: Directory.Documents,
                recursive: true
            });
        } catch (mkdirErr) {
            // Папка уже существует — это нормально
        }

        // Пишем файл
        await Filesystem.writeFile({
            path: 'FormatingV/' + fileName,
            data: text,
            directory: Directory.Documents,
            recursive: true
        });

        showToast("Сохранено: Documents/FormatingV/" + fileName);
        log("saveToDocuments: файл сохранён в Documents/FormatingV/" + fileName);
    } catch (e) {
        log("saveToDocuments: ошибка: " + e.message);
        showToast("Ошибка сохранения: " + e.message);
    }
}

/**
 * Fallback для браузера (без Capacitor)
 */
function saveWithBlob(fileName, text) {
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, 1000);

    showToast("Скачано: " + fileName);
    saveToLocalStorage();
}

function triggerLoad() {
    document.getElementById('fileInput').click();
}

function handleFileSelect(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const content = e.target.result;
        tabs.push({
            name: file.name,
            content: content,
            cursorPos: 0,
            folds: []
        });
        currentTabIndex = tabs.length - 1;
        area.value = content;
        renderTabs();
        if (typeof updateEditor === 'function') updateEditor();
        input.value = "";
        log("handleFileSelect: " + file.name);
    };
    reader.readAsText(file);
}

log("filesys.js загружен (Filesystem + Share)");
