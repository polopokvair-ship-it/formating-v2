function showBlock() {
    document.querySelectorAll('.dropdown-content').forEach(dc => {
        dc.classList.remove('show');
    });
    const div = document.getElementById('resultBlock');
    div.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
        hideBlock();
    }, 10000);
}

function hideBlock() {
    const div = document.getElementById('resultBlock');
    div.classList.remove('show');
    clearTimeout(hideTimer);
}

function toggleResultBlock() {
    const div = document.getElementById('resultBlock');
    if (div.classList.contains('show')) {
        hideBlock();
    } else {
        showBlock();
    }
}