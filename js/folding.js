const FOLD_LINE_HEIGHT = 21;
const FOLD_PADDING_TOP = 3;
const VOID_TAGS = ['br','hr','img','input','link','meta','source','wbr','col','base','area','embed','param','track'];

function getFolds() {
    const tab = tabs[currentTabIndex];
    if (!tab) return [];
    if (!tab.folds) tab.folds = [];
    return tab.folds;
}

function sortFolds(folds) {
    return folds.slice().sort((a, b) => a.openOrig - b.openOrig);
}

function reconstruct() {
    const vis = area.value.split('\n');
    const f = sortFolds(getFolds());
    const out = [];
    let orig = 1, fi = 0;
    for (let i = 0; i < vis.length; i++) {
        out.push(vis[i]);
        if (fi < f.length && f[fi].openOrig === orig) {
            out.push(f[fi].hiddenText);
            orig = f[fi].closeOrig + 1;
            fi++;
        } else {
            orig++;
        }
    }
    return out.join('\n');
}

function buildVisible(content, folds) {
    const lines = content.split('\n');
    const hidden = new Set();
    for (const f of folds) {
        for (let n = f.openOrig + 1; n <= f.closeOrig; n++) hidden.add(n);
    }
    return lines.filter((_, idx) => !hidden.has(idx + 1)).join('\n');
}

function getOrigNums() {
    const vis = area.value.split('\n');
    const f = sortFolds(getFolds());
    const nums = [];
    let orig = 1, fi = 0;
    for (let i = 0; i < vis.length; i++) {
        nums.push(orig);
        if (fi < f.length && f[fi].openOrig === orig) {
            orig = f[fi].closeOrig + 1;
            fi++;
        } else {
            orig++;
        }
    }
    return nums;
}

function visibleIndexForOrig(openOrig, folds) {
    let hiddenBefore = 0;
    for (const f of folds) {
        if (f.openOrig < openOrig) hiddenBefore += (f.closeOrig - f.openOrig);
    }
    return openOrig - 1 - hiddenBefore;
}

function parseBlocks(content, tabName) {
    const lines = content.split('\n');
    const blocks = [];
    const stack = [];
    const isHtml = !tabName.toLowerCase().endsWith('.css') && !tabName.toLowerCase().endsWith('.js');

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNumber = i + 1;

        if (isHtml) {
            const tagRegex = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;
            let match;
            while ((match = tagRegex.exec(line)) !== null) {
                const fullTag = match[0];
                const tagName = match[1].toLowerCase();
                const isClosing = fullTag.startsWith('</');
                const isSelfClosing = fullTag.endsWith('/>') || VOID_TAGS.includes(tagName);

                if (!isClosing && !isSelfClosing) {
                    stack.push({ tag: tagName, line: lineNumber, level: stack.length });
                } else if (isClosing && stack.length > 0) {
                    for (let j = stack.length - 1; j >= 0; j--) {
                        if (stack[j].tag === tagName) {
                            const openBlock = stack.splice(j, 1)[0];
                            if (lineNumber - openBlock.line >= 1) {
                                blocks.push({
                                    openOrig: openBlock.line,
                                    closeOrig: lineNumber,
                                    tag: openBlock.tag,
                                    level: openBlock.level
                                });
                            }
                            break;
                        }
                    }
                }
            }
        } else {
            for (let ch = 0; ch < line.length; ch++) {
                if (line[ch] === '{') {
                    stack.push({ line: lineNumber, level: stack.length });
                } else if (line[ch] === '}' && stack.length > 0) {
                    const openBlock = stack.pop();
                    if (lineNumber - openBlock.line >= 1) {
                        blocks.push({
                            openOrig: openBlock.line,
                            closeOrig: lineNumber,
                            tag: '{...}',
                            level: openBlock.level
                        });
                    }
                }
            }
        }
    }
    log("parseBlocks: найдено блоков=" + blocks.length + ", строк=" + lines.length);
    return blocks;
}

function foldBlock(openOrig, closeOrig, tag) {
    const tab = tabs[currentTabIndex];
    
    const internalFolds = tab.folds.filter(f => f.openOrig > openOrig && f.openOrig < closeOrig);
    if (internalFolds.length > 0) {
        internalFolds.sort((a, b) => b.openOrig - a.openOrig);
        for (const f of internalFolds) {
            unfoldBlock(f.openOrig);
        }
    }
    
    const content = reconstruct();
    const lines = content.split('\n');

    const curVisPos = area.selectionStart;
    const curVisLine = curVisPos === 0 ? 0 : area.value.substring(0, curVisPos).split('\n').length - 1;
    const curOrigLine = getOrigNums()[curVisLine] || 1;

    const hiddenText = lines.slice(openOrig, closeOrig).join('\n');
    if (!hiddenText) return;

    tab.folds = tab.folds.filter(f => !(f.openOrig > openOrig && f.closeOrig <= closeOrig));
    tab.folds.push({ openOrig, closeOrig, tag, hiddenText });

    tab.content = content;
    area.value = buildVisible(content, tab.folds);

    const newVisLine = visibleIndexForOrig(openOrig, tab.folds);
    const linesArr = area.value.split('\n');
    let newVisPos = 0;
    for (let i = 0; i < newVisLine && i < linesArr.length; i++) {
        newVisPos += linesArr[i].length + 1;
    }
    if (linesArr[newVisLine]) {
        newVisPos += linesArr[newVisLine].length;
    }
    newVisPos = Math.max(0, Math.min(newVisPos, area.value.length));
    area.setSelectionRange(newVisPos, newVisPos);

    log(`foldBlock: orig=${openOrig}-${closeOrig} tag=<${tag}> folds=${tab.folds.length} cursorVis=${newVisPos}`);
    updateEditor();
    if (typeof save === 'function') save();
}

function unfoldBlock(openOrig) {
    const tab = tabs[currentTabIndex];
    const content = reconstruct();

    const curVisPos = area.selectionStart;
    const curVisLine = curVisPos === 0 ? 0 : area.value.substring(0, curVisPos).split('\n').length - 1;
    const curOrigLine = getOrigNums()[curVisLine] || 1;

    tab.folds = tab.folds.filter(f => f.openOrig !== openOrig);
    tab.content = content;
    area.value = buildVisible(content, tab.folds);

    const newVisLine = visibleIndexForOrig(curOrigLine, tab.folds);
    const linesArr = area.value.split('\n');
    let newVisPos = 0;
    for (let i = 0; i < newVisLine && i < linesArr.length; i++) {
        newVisPos += linesArr[i].length + 1;
    }
    newVisPos = Math.max(0, Math.min(newVisPos, area.value.length));
    area.setSelectionRange(newVisPos, newVisPos);

    log(`unfoldBlock: orig=${openOrig} folds=${tab.folds.length} cursorVis=${newVisPos}`);
    updateEditor();
    if (typeof save === 'function') save();
}

function removeFoldAtVisibleLine(visualIndex) {
    const tab = tabs[currentTabIndex];
    if (!tab || !tab.folds || tab.folds.length === 0) return;
    const nums = getOrigNums();
    const origNum = nums[visualIndex];
    if (origNum === undefined) return;
    const idx = tab.folds.findIndex(f => f.openOrig === origNum);
    if (idx !== -1) {
        tab.folds.splice(idx, 1);
        log(`removeFoldAtVisibleLine: vIdx=${visualIndex} orig=${origNum} удалён, folds=${tab.folds.length}`);
    }
}

function unfoldBlockAtVisibleLine(visualIndex) {
    const tab = tabs[currentTabIndex];
    if (!tab || !tab.folds || tab.folds.length === 0) return false;
    const nums = getOrigNums();
    const origNum = nums[visualIndex];
    if (origNum === undefined) return false;
    const fold = tab.folds.find(f => f.openOrig === origNum);
    if (fold) {
        unfoldBlock(origNum);
        return true;
    }
    return false;
}

function renderFoldingTriangles() {
    const gutter = document.getElementById('folding-gutter');
    if (!gutter) return;

    const tab = tabs[currentTabIndex];
    if (!tab) return;

    // Динамическая высота gutter'а
    const linesCount = area.value.split('\n').length;
    gutter.style.height = (linesCount * FOLD_LINE_HEIGHT) + 'px';

    const content = tab.content || reconstruct();
    const blocks = parseBlocks(content, tab.name);
    const folds = getFolds();

    gutter.innerHTML = '';

    blocks.forEach(block => {
        const insideFolded = folds.some(f => block.openOrig > f.openOrig && block.openOrig <= f.closeOrig);
        if (insideFolded) return;

        const isFolded = !!folds.find(f => f.openOrig === block.openOrig);
        const triangle = document.createElement('div');
        triangle.className = 'fold-triangle' + (isFolded ? ' folded' : '');
        triangle.textContent = isFolded ? '▶' : '▼';
        const vIdx = visibleIndexForOrig(block.openOrig, folds);
        triangle.style.top = (vIdx * FOLD_LINE_HEIGHT + FOLD_PADDING_TOP) + 'px';
        triangle.style.left = '2px';
        triangle.title = '<' + block.tag + '>';

        triangle.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            if (isFolded) {
                unfoldBlock(block.openOrig);
            } else {
                foldBlock(block.openOrig, block.closeOrig, block.tag);
            }
        });

        gutter.appendChild(triangle);
    });
}

function expandAll() {
    const tab = tabs[currentTabIndex];
    if (!tab || !tab.folds || tab.folds.length === 0) return;
    const content = reconstruct();
    tab.folds = [];
    tab.content = content;
    area.value = content;
    log("expandAll");
    updateEditor();
    if (typeof save === 'function') save();
    area.focus();
}

function collapseAll() {
    const tab = tabs[currentTabIndex];
    const content = tab.content || reconstruct();
    const blocks = parseBlocks(content, tab.name);
    const lines = content.split('\n');
    const newFolds = [];

    blocks.forEach(block => {
        if (block.level !== 0) return;
        const hiddenText = lines.slice(block.openOrig, block.closeOrig).join('\n');
        if (!hiddenText) return;
        newFolds.push({ openOrig: block.openOrig, closeOrig: block.closeOrig, tag: block.tag, hiddenText });
    });

    tab.folds = newFolds;
    tab.content = content;
    area.value = buildVisible(content, newFolds);
    log(`collapseAll: свёрнуто ${newFolds.length} блоков`);
    updateEditor();
    if (typeof save === 'function') save();
    area.focus();
}

function updateFoldedLineHighlight(visualIndex) {
    const nums = getOrigNums();
    const origNum = nums[visualIndex];
    const folds = getFolds();
    const block = folds.find(f => f.openOrig === origNum);

    if (block) {
        lineMarker.style.height = FOLD_LINE_HEIGHT + 'px';
        lineMarker.style.background = 'rgba(255, 140, 0, 0.35)';
    } else {
        lineMarker.style.height = FOLD_LINE_HEIGHT + 'px';
        lineMarker.style.background = 'rgba(255, 165, 0, 0.1)';
    }
}

function unfoldAllOnEdit() {
    const tab = tabs[currentTabIndex];
    if (!tab || !tab.folds || tab.folds.length === 0) return;
    const content = reconstruct();
    tab.folds = [];
    tab.content = content;
    area.value = content;
    log("unfoldAllOnEdit: блоки развёрнуты при вводе");
}

log("folding.js загружен");
