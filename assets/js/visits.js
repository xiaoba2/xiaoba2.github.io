(() => {
    const endpoint = document.currentScript.dataset.endpoint;

    function recordEvent(url) {
        const path = window.location.pathname;
        if (/^(?:\/zh)?\/write(?:\/|\.html|$)/.test(path)) return;

        fetch(url, {
            method: "POST",
            body: path,
            credentials: "omit",
            keepalive: true,
            referrerPolicy: "no-referrer",
        }).catch(() => {
            // Analytics failures should not affect navigation.
        });
    }

    recordEvent(endpoint);

    const blogClickEndpoint = new URL("blog-click", endpoint);
    document.addEventListener("click", (event) => {
        if (event.target.closest?.("a[data-blog-entry]")) {
            recordEvent(blogClickEndpoint);
        }
    }, true);
})();
