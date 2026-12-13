/**
 * Marks the navigation link that matches the current URL with `aria-current="page"`.
 * Keeps the mobile menu's expanded state, label, and icons in sync with its visibility.
 */
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;

    document.querySelectorAll('#nav-links a[id^="nav-"]').forEach(link => {
        const href = new URL(link.href).pathname;
        const isActive = link.dataset.navMatch === 'exact' ? path === href : path.startsWith(href);
        if (isActive) {
            link.setAttribute('aria-current', 'page');
        }
    });

    const toggle = document.getElementById('nav-toggle');
    const nav = document.getElementById('nav-links');
    toggle.addEventListener('click', () => {
        const isOpen = nav.toggleAttribute('data-open');
        toggle.setAttribute('aria-expanded', isOpen);
        toggle.setAttribute('aria-label', isOpen ? 'Menü schließen' : 'Menü öffnen');
        toggle.querySelector('[data-menu-icon="open"]').classList.toggle('hidden', isOpen);
        toggle.querySelector('[data-menu-icon="close"]').classList.toggle('hidden', !isOpen);
    });
});