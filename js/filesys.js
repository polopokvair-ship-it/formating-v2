// ============================================================
// ФАЙЛОВЫЕ ОПЕРАЦИИ — множественные fallback'ы с логированием
// ============================================================

function saveFile() {
    let fileName = tabs[currentTabIndex].name.trim();
    const text = area.value;
    if (!fileName.includes('.')) {
        fileName += ".txt";
    }
    trySaveFile(fileName, text);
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
        trySaveFile(newName, area.value);
    }
}

async function trySaveFile(fileName, text) {
    log("=== НАЧАЛО СОХРАНЕНИЯ: " + fileName + " ===");
    let success = false;
    
    // Способ 1: navigator.share() — нативный диалог Android
    try {
        log("Способ 1: navigator.share()");
        const blob = new Blob([text], { type: 'text/plain' });
        const file = new File([blob], fileName, { type: 'text/plain' });
        
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: fileName });
            log("✓ Способ 1 успешен");
            showToast("Сохранено через системный диалог");
            success = true;
        } else {
            log("✗ navigator.share() недоступен");
        }
    } catch (e) {
        log("✗ Способ 1 ошибка: " + e.message);
    }
    
    if (success) return;
    
    // Способ 2: Capacitor Filesystem в DOCUMENTS
    try {
        log("Способ 2: Filesystem.writeFile в DOCUMENTS");
        const fs = window.Capacitor?.Plugins?.Filesystem;
        if (fs) {
            await fs.writeFile({
                path: fileName,
                data: text,
                directory: 'DOCUMENTS',
                recursive: true
            });
            log("✓ Способ 2 успешен");
            showToast("Сохранено в Documents/" + fileName);
            success = true;
        } else {
            log("✗ Filesystem недоступен");
        }
    } catch (e) {
        log("✗ Способ 2 ошибка: " + e.message);
    }
    
    if (success) return;
    
    // Способ 3: Capacitor Filesystem в DATA (приватная папка приложения)
    try {
        log("Способ 3: Filesystem.writeFile в DATA");
        const fs = window.Capacitor?.Plugins?.Filesystem;
        if (fs) {
            const result = await fs.writeFile({
                path: fileName,
                data: text,
                directory: 'DATA',
                recursive: true
            });
            log("✓ Способ 3 успешен, uri=" + result.uri);
            showToast("Сохранено в приватную папку");
            success = true;
        } else {
            log("✗ Filesystem недоступен");
        }
    } catch (e) {
        log("✗ Способ 3 ошибка: " + e.message);
    }
    
    if (success) return;
    
    // Способ 4: Blob fallback (для браузера)
    try {
        log("Способ 4: Blob fallback");
        saveWithBlob(fileName, text);
        log("✓ Способ 4 успешен");
        showToast("Скачано через браузер");
        success = true;
    } catch (e) {
        log("✗ Способ 4 ошибка: " + e.message);
    }
    
    if (!success) {
        log("=== ВСЕ СПОСОБЫ НЕ СРАБОТАЛИ ===");
        showToast("Ошибка сохранения. Смотри лог.");
    }
    
    saveToLocalStorage();
}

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

log("filesys.js загружен (множественные fallback'ы)");
