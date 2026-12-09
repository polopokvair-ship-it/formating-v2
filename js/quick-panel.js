function modifyIndents(isRemoval = false) {
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const value = area.value;
    const before = value.substring(0, start).lastIndexOf('\n') + 1;
    const after = value.indexOf('\n', end);
    const finalEnd = (after === -1) ? value.length : after;
    const selectedText = value.substring(before, finalEnd);
    let newText = '';
    if (isRemoval) {
        newText = selectedText.split('\n')
            .map(line => line.replace(/^\t/, ''))
            .join('\n');
    } else {
        newText = selectedText.split('\n')
            .map(line => '\t' + line)
            .join('\n');
    }
    area.focus();
    area.setSelectionRange(before, finalEnd);
    document.execCommand('insertText', false, newText);
    area.setSelectionRange(before, before + newText.length);
}

function commentSelectedText() {
    const textarea = area;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    if (selectedText.length > 0) {
        const newContent = `<!-- ${selectedText} -->`;
        textarea.focus();
        textarea.setRangeText(newContent, start, end, 'select');
        textarea.setSelectionRange(start, start + newContent.length);
        if (typeof updateEditor === 'function') updateEditor();
        if (typeof save === 'function') save();
    }
}

function removeComments() {
    const textarea = area;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    if (!selectedText) return;
    const cleanedText = selectedText.replace(/<!--\s?|\s?-->/g, '');
    if (cleanedText !== selectedText) {
        textarea.focus();
        textarea.setRangeText(cleanedText, start, end, 'select');
        textarea.setSelectionRange(start, start + cleanedText.length);
        if (typeof updateEditor === 'function') updateEditor();
        if (typeof save === 'function') save();
    }
}

function toggleComment() {
    const textarea = area;
    const text = textarea.value;
    let start = textarea.selectionStart;
    let end = textarea.selectionEnd;
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = text.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = text.length;
    const selectedLines = text.substring(lineStart, lineEnd);
    const isCommented = selectedLines.trim().startsWith('<!--') &&
                        selectedLines.trim().endsWith('-->');
    let newText;
    if (isCommented) {
        newText = selectedLines.replace(/^\s*<!--\s?/, '')
                               .replace(/\s?-->\s*$/, '');
    } else {
        newText = `<!-- ${selectedLines} -->`;
    }
    textarea.focus();
    textarea.setSelectionRange(lineStart, lineEnd);
    textarea.setRangeText(newText, lineStart, lineEnd, 'select');
    if (typeof updateEditor === 'function') updateEditor();
    localStorage.setItem('offline_text', textarea.value);
    if (typeof save === 'function') save();
}