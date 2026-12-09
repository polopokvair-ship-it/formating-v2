const popup = document.getElementById('tagPopup');
const tagListContainer = document.getElementById('tagListContainer');
const voidTags = ['br', 'hr', 'img', 'input', 'link', 'meta', 'source', 'wbr', 'col', 'base'];
const allTags = [
    'div', 'span', 'p', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6','section',
    'button', 'ul', 'li', 'ol', 'script', 'style',
    'form', 'label', 'select', 'option', 'textarea', 'fieldset', 'legend',
    'table', 'tr', 'td', 'th', 'thead', 'tbody', 'tfoot',
    'iframe', 'canvas', 'svg', 'video', 'audio', 'picture', 'figure', 'figcaption',
    'header', 'footer', 'main', 'nav', 'aside', 'article', 'details', 'summary',
    'strong', 'em', 'code', 'pre', 'small', 'blockquote', 'cite',
    ...voidTags
].sort();
const attributes = [
    'class= " "', 'id= " "', 'style= " "', 'title= " "', 'src= " "', 'alt= " "', 'type= " "',
    'width= " "', 'width= "100% "', 'width= "300px "', 'width= " "',
    'height= " "', 'height= "100% "', 'height= "300px "', 'height= "500px "',
    'target= "_blank "', 'rel= "noopener "', 'method= "POST "', 'type= "button "', 'type= "text "'
];
const cssProps = [
    'color:', 'background:', 'margin:', 'padding:', 'font-size:', 'border:', 'position:', 'flex:',
    'display: flex', 'display: block', 'display: none', 'display: grid',
    'position: absolute', 'position: relative', 'position: fixed',
    'width: 100%', 'height: 100%', 'cursor: pointer', 'border: 1px solid #000'
];
const tagConfig = {
    'a':      { attr: ' href=""', offset: 9 },
    'img':    { attr: ' src=""',  offset: 10 },
    'div':    { attr: ' ', offset: 6 },
    'input':  { attr: ' type="text"', offset: 13 }
};
const hidePopup = () => { popup.style.display = 'none'; };
const showPopup = () => {
    popup.style.display = 'flex';
    area.readOnly = true;
    area.blur();
    setTimeout(() => { area.readOnly = false; }, 100);
};

// Универсальная вставка (используется из попапа подсказок)
const insertItem = (item, type) => {
    area.focus();
    const start = area.selectionStart;
    const textBefore = area.value.substring(0, start);
    
    let wordMatch;
    if (type === 'tag') wordMatch = textBefore.match(/<([a-z0-9]*)$/i);
    else if (type === 'attr') wordMatch = textBefore.match(/\s+([a-z0-9]*)$/i);
    else if (type === 'css') wordMatch = textBefore.match(/[:;"]\s*([a-z-]*)$/i);
    
    const wordStartIndex = wordMatch ? start - wordMatch[1].length : start;
    const replaceStartIndex = (type === 'tag') ? wordStartIndex - 1 : wordStartIndex;
    
    let insertText = item;
    let cursorOffset = item.length;
    
    if (type === 'tag') {
        const conf = tagConfig[item] || { attr: '', offset: item.length + 2 };
        if (voidTags.includes(item)) {
            insertText = `<${item}${conf.attr}>`;
            cursorOffset = conf.offset;
        } else {
            insertText = `<${item}${conf.attr}></${item}>`;
            cursorOffset = conf.offset;
        }
    } else if (item.includes('""')) {
        cursorOffset = item.indexOf('"') + 1;
    } else if (item.endsWith(':')) {
        insertText += ' ';
        cursorOffset = insertText.length;
    }
    
    area.setRangeText(insertText, replaceStartIndex, start, 'end');
    area.setSelectionRange(replaceStartIndex + cursorOffset, replaceStartIndex + cursorOffset);
    
    // Обновляем подсветку синтаксиса
    if (typeof updateEditor === 'function') updateEditor();
    
    hidePopup();
    if (typeof save === 'function') save();
};

// ДОБАВЛЕНО: функция-обёртка для кнопок на панели quick-panel
// Вызывается как onclick="insertTag('div')"
function insertTag(tagName) {
    insertItem(tagName, 'tag');
}

area.addEventListener('input', (e) => {
    const start = area.selectionStart;
    const textBefore = area.value.substring(0, start);
    const cssMatch = textBefore.match(/style="[^"]*?\b([a-z-]*)$/i);
    const attrMatch = textBefore.match(/<[a-z0-9]+[^>]*\s+([a-z0-9]*)$/i);
    const tagMatch = textBefore.match(/<([a-z0-9]+)$/i);
    
    if (cssMatch) {
        const query = cssMatch[1].toLowerCase();
        const filtered = cssProps.filter(c => c.startsWith(query));
        if (filtered.length > 0) return renderAndShow(filtered, 'css');
    } 
    if (attrMatch) {
        const query = attrMatch[1].toLowerCase();
        const filtered = attributes.filter(a => a.startsWith(query));
        if (filtered.length > 0) return renderAndShow(filtered, 'attr');
    } 
    if (tagMatch) {
        const query = tagMatch[1].toLowerCase();
        const filtered = allTags.filter(t => t.startsWith(query));
        if (filtered.length > 0) return renderAndShow(filtered, 'tag');
    }
    hidePopup();
});

function renderAndShow(list, type) {
    const tagListContainer = document.getElementById('tagListContainer');
    tagListContainer.innerHTML = '';
    list.forEach(item => {
        const div = document.createElement('div');
        div.className = 'tag-item';
        div.textContent = item;
        div.addEventListener('click', (e) => {
            insertItem(item, type);
        });
        tagListContainer.appendChild(div);
    });
    popup.style.display = 'flex';
    showPopup();
}

document.getElementById('closePopupBtn').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    hidePopup();
    area.focus();
});

document.addEventListener('pointerdown', (e) => {
    if (popup.style.display === 'flex' || popup.style.display === 'block') {
        if (e.target !== area && !popup.contains(e.target)) {
            hidePopup();
        }
    }
});