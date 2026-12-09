function toggleDropdown(btn) {
    const content = btn.nextElementSibling;
    document.querySelectorAll('.dropdown-content').forEach(dc => {
        if (dc !== content) dc.classList.remove('show');
    });
    console.log('нажато');
    content.classList.toggle('show');
}

function hideAllDropdowns() {
    document.querySelectorAll('.dropdown-content').forEach(dc => {
        dc.classList.remove('show');
    });
}

window.onclick = function(event) {
    if (!event.target.matches('.dropbtn')) {
        document.querySelectorAll('.dropdown-content').forEach(dc => {
            dc.classList.remove('show');
        });
    }
}