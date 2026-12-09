const savedTabs = localStorage.getItem('offline_tabs');
const savedIndex = localStorage.getItem('offline_current_index');
let tabs = [
    { name: "Html.html", content: "", cursorPos: 0, folds: [] },
    { name: "Css.css", content: "", cursorPos: 0, folds: [] },
    { name: "Js.js", content: "", cursorPos: 0, folds: [] }
];
let currentTabIndex = 0;
if (savedTabs) {
    tabs = JSON.parse(savedTabs);
    currentTabIndex = savedIndex ? parseInt(savedIndex) : 0;
    tabs.forEach(t => { if (!t.folds) t.folds = []; });
}

function scrollTabIntoView(index) {
    const container = document.querySelector('.tabs-container');
    if (!container) return;
    const tabEls = container.querySelectorAll('.tab');
    if (tabEls[index]) {
        const tab = tabEls[index];
        const tabLeft = tab.offsetLeft;
        const tabWidth = tab.offsetWidth;
        const containerWidth = container.clientWidth;
        const scrollLeft = container.scrollLeft;
        if (tabLeft < scrollLeft || tabLeft + tabWidth > scrollLeft + containerWidth) {
            container.scrollTo({
                left: tabLeft - containerWidth / 2 + tabWidth / 2,
                behavior: 'smooth'
            });
        }
    }
}

window.addEventListener('load', () => {
    const t = tabs[currentTabIndex];
    area.value = (typeof buildVisible === 'function') ? buildVisible(t.content, t.folds || []) : t.content;
    renderTabs();
    if (typeof updateEditor === 'function') updateEditor();
    setTimeout(() => scrollTabIntoView(currentTabIndex), 50);
    log("tab.js load, вкладка: " + t.name);
});

document.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.getElementById('addTabBtn');
    if (addBtn) {
        addBtn.onclick = (e) => {
            e.preventDefault();
            addTab();
        };
    }
});

function switchTab(index, element) {
    if (element.querySelector('input')) return;
    // сохраняем полный текст текущей вкладки
    tabs[currentTabIndex].content = (typeof reconstruct === 'function' && tabs[currentTabIndex].folds && tabs[currentTabIndex].folds.length)
        ? reconstruct() : area.value;
    tabs[currentTabIndex].cursorPos = area.selectionStart;

    currentTabIndex = index;
    const t = tabs[index];
    area.value = (typeof buildVisible === 'function') ? buildVisible(t.content, t.folds || []) : t.content;

    document.querySelectorAll('.tab').forEach(tb => tb.classList.remove('active'));
    element.classList.add('active');
    area.focus();
    const savedPos = t.cursorPos || 0;
    area.setSelectionRange(savedPos, savedPos);
    if (typeof updateEditor === 'function') updateEditor();
    scrollTabIntoView(index);
    log("switchTab -> " + t.name);
}

function renameTab(element, index) {
    const span = element.querySelector('span');
    const currentName = tabs[index].name;
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentName;
    input.className = 'tab-edit-input';
    span.replaceWith(input);
    input.focus();
    input.select();
    const saveName = () => {
        const newName = input.value.trim() || currentName;
        tabs[index].name = newName;
        renderTabs();
    };
    input.onblur = saveName;
    input.onkeydown = (e) => {
        if (e.key === 'Enter') input.blur();
        if (e.key === 'Escape') { input.value = currentName; input.blur(); }
    };
}

function renderTabs() {
    const container = document.querySelector('.tabs-container');
    if (!container) return;
    container.querySelectorAll('.tab').forEach(t => t.remove());
    tabs.forEach((tab, index) => {
        const tabDiv = document.createElement('div');
        tabDiv.className = `tab ${index === currentTabIndex ? 'active' : ''}`;
        tabDiv.innerHTML = `
            <span>${tab.name}</span>
            <span class="close-tab">&times;</span>
        `;
        tabDiv.onclick = (e) => {
            if (e.target.classList.contains('close-tab')) return;
            if (tabDiv.querySelector('input')) return;
            switchTab(index, tabDiv);
        };
        tabDiv.querySelector('.close-tab').onclick = (e) => {
            e.stopPropagation();
            removeTab(index);
        };
        tabDiv.ondblclick = () => renameTab(tabDiv, index);
        container.appendChild(tabDiv);
    });
}

function removeTab(index) {
    if (tabs.length <= 1) {
        alert("Нельзя закрыть последнюю вкладку");
        return;
    }
    tabs.splice(index, 1);
    if (currentTabIndex >= index) {
        currentTabIndex = Math.max(0, currentTabIndex - 1);
    }
    const t = tabs[currentTabIndex];
    area.value = (typeof buildVisible === 'function') ? buildVisible(t.content, t.folds || []) : t.content;
    renderTabs();
    if (typeof updateEditor === 'function') updateEditor();
    setTimeout(() => scrollTabIntoView(currentTabIndex), 50);
    
    // === СОХРАНЯЕМ ПОСЛЕ УДАЛЕНИЯ ===
    if (typeof saveToLocalStorage === 'function') saveToLocalStorage();
    if (typeof save === 'function') save();
    
    log("removeTab index=" + index);
}

function addTab() {
    tabs[currentTabIndex].content = (typeof reconstruct === 'function' && tabs[currentTabIndex].folds && tabs[currentTabIndex].folds.length)
        ? reconstruct() : area.value;
    tabs[currentTabIndex].cursorPos = area.selectionStart;

    const newIndex = tabs.length;
    tabs.push({
        name: "file.txt",
        content: "",
        cursorPos: 0,
        folds: []
    });
    currentTabIndex = newIndex;
    area.value = "";
    renderTabs();
    area.focus();
    if (typeof updateEditor === 'function') updateEditor();
    const container = document.querySelector('.tabs-container');
    if (container) {
        setTimeout(() => {
            container.scrollTo({
                left: container.scrollWidth,
                behavior: 'smooth'
            });
        }, 50);
    }
    log("addTab");
}

log("tab.js загружен");
