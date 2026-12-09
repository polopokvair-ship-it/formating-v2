// ============================================================
// ФАЙЛОВЫЕ ОПЕРАЦИИ — только Filesystem.writeFile (без Share)
// Цепочка: DOCUMENTS -> DOWNLOADS -> DATA -> Blob
// ============================================================

function saveFile() {
    let fileName = tabs[currentTabIndex].name.trim();
    const text = area.value;
    if (!fileName.includes('.')) {
        fileName += ".txt";
    }
    saveFileChain(fileName, text);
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
        saveFileChain(newName, area.value);
    }
}

/**
 * Пробует сохранить в несколько папок по очереди.
 * Первая успешная — та, куда файл реально записался.
 */
async function saveFileChain(fileName, text) {
    const fs = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Filesystem;

    if (!fs) {
        log("saveFileChain: Capacitor Filesystem недоступен -> Blob");
        saveWithBlob(fileName, text);
        saveToLocalStorage();
        return;
    }

    const attempts = [
        { dir: 'DOCUMENTS', label: 'Documents' },
        { dir: 'DOWNLOADS', label: 'Download' },
        { dir: 'DATA',      label: 'папка приложения' }
    ];

    for (const a of attempts) {
        try {
            const result = await fs.writeFile({
                path: fileName,
                data: text,
                directory: a.dir,
                recursive: true
            });
            log("saveFileChain: УСПЕХ в " + a.label + ", uri=" + (result && result.uri ? result.uri : 'нет'));
            showToast("Сохранено: " + a.label + "/" + fileName);
            saveToLocalStorage();
            return;
        } catch (e) {
            log("saveFileChain: " + a.label + " не сработал: " + e.message);
        }
    }

    // Если ничего из Filesystem не сработал — Blob
    log("saveFileChain: Filesystem полностью не сработал -> Blob");
    saveWithBlob(fileName, text);
    saveToLocalStorage();
}

/**
 * Fallback для браузера / если Capacitor недоступен
 */
function saveWithBlob(fileName, text) {
    try {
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
        log("saveWithBlob: OK");
    } catch (e) {
        log("saveWithBlob: ошибка: " + e.message);
        showToast("Ошибка сохранения: " + e.message);
    }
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

log("filesys.js загружен (Filesystem chain, без Share)");
