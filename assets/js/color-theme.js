(() => {
    const root = document.documentElement;
    const preference = window.matchMedia('(prefers-color-scheme: dark)');
    const key = 'homepage-color-theme';
    let saved;
    try {
        saved = localStorage.getItem(key);
    } catch {
        // The theme still works when browser storage is unavailable.
    }

    function applyTheme(theme) {
        root.dataset.theme = theme;
        document.querySelector('#theme-toggle')?.setAttribute('aria-pressed', String(theme === 'dark'));
    }

    function followSystem() {
        if (saved !== 'light' && saved !== 'dark') {
            applyTheme(preference.matches ? 'dark' : 'light');
        }
    }

    if (saved === 'light' || saved === 'dark') {
        applyTheme(saved);
    } else {
        followSystem();
    }
    preference.addEventListener('change', followSystem);

    document.addEventListener('DOMContentLoaded', () => {
        const button = document.querySelector('#theme-toggle');
        if (button) button.hidden = false;
        applyTheme(root.dataset.theme);
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest?.('#theme-toggle')) return;
        saved = root.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(saved);
        try {
            localStorage.setItem(key, saved);
        } catch {
            // Keep the choice for the current page.
        }
    });
})();
