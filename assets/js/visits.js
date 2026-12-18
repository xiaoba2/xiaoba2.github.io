(() => {
    const endpoint = document.currentScript.dataset.endpoint;

    function recordVisit() {
        const path = window.location.pathname;
        if (/^(?:\/zh)?\/write(?:\/|\.html|$)/.test(path)) return;

        fetch(endpoint, {
            method: "POST",
            body: path,
            credentials: "omit",
            keepalive: true,
            referrerPolicy: "no-referrer",
        }).catch(() => {
            // Analytics failures should not affect navigation.
        });
    }

    recordVisit();
})();
