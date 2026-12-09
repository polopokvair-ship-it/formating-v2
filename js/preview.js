function showPreview() {
    if (arrow) arrow.style.display = 'none';
    const previewOverlay = document.getElementById('previewOverlay');
    const frame = document.getElementById('previewFrame');
    previewOverlay.style.display = 'flex';
    const content = area.value;
    const frameDoc = frame.contentDocument || frame.contentWindow.document;
    frameDoc.open();
    frameDoc.write(`
        <style>
            body { font-family: monospace; word-wrap: break-word; }
        </style>
        ${content}
    `);
    frameDoc.close();
}

function hidePreview() {
    document.getElementById('previewOverlay').style.display = 'none';
    if (arrow) arrow.style.display = 'flex';
}