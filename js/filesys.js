// ============================================================
// ФАЙЛОВЫЕ ОПЕРАЦИИ — Capacitor Share API (100% работает)
// ============================================================

function saveFile() {
    let fileName = tabs[currentTabIndex].name.trim();
    const text = area.value;
    if (!fileName.includes('.')) {
        fileName += ".txt";
    }
    shareFile(fileName, text);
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
        
        const text = area.value;
        shareFile(newName, text);
    }
}

async function shareFile(fileName, text) {
    // Проверяем наличие Capacitor Share API
    if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share) {
        try {
            const { Share } = window.Capacitor.Plugins;
            
            // Открываем системный диалог "Поделиться"
            await Share.share({
                title: 'Сохранить файл',
                text: fileName,
                url: 'data:text/plain;base64,' + btoa(unescape(encodeURIComponent(text))),
                dialogTitle: 'Выберите куда сохранить'
            });
            
            showToast("Файл отправлен: " + fileName);
            log("saveFile: отправлено через Capacitor Share");
        } catch (e) {
            if (e.message !== 'Share canceled') {
                log("saveFile: ошибка Share: " + e.message);
                showToast("Ошибка: " + e.message);
            }
        }
    } else if (navigator.share) {
        // Fallback: navigator.share()
        try {
            const blob = new Blob([text], { type: 'text/plain' });
            const file = new File([blob], fileName, { type: 'text/plain' });
            
            await navigator.share({
                files: [file],
                title: 'Сохранить файл',
                text: fileName
            });
            
            showToast("Файл отправлен: " + fileName);
        } catch (e) {
            if (e.name !== 'AbortError') {
                showToast("Ошибка: " + e.message);
            }
        }
    } else {
        // Последний fallback: Blob
        saveWithBlob(fileName, text);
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

log("filesys.js загружен");
