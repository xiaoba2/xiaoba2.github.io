document.querySelectorAll('[data-music-bar]').forEach((bar) => {
    const audio = bar.querySelector('audio');
    const button = bar.querySelector('.music-button');
    const title = bar.querySelector('.music-title');
    const titleText = title.querySelector('.music-title-text');
    const nextButton = bar.querySelector('.music-next');
    const status = bar.querySelector('[role="status"]');
    let tracks = Array.from(bar.querySelector('[data-playlist]').content.querySelectorAll('[data-src]'));
    const storageKey = 'homepage-music';
    let currentIndex = 0;
    let resumeTime = null;
    let wantsPlayback = false;
    let playRequest = 0;
    let savedForNavigation = false;

    function updateTitleOverflow() {
        const distance = Math.ceil(titleText.getBoundingClientRect().width - title.clientWidth);
        title.classList.toggle('is-overflowing', distance > 0);
        title.style.setProperty('--title-overflow', `${Math.max(0, distance)}px`);
        title.style.setProperty('--title-scroll-time', `${Math.max(5, distance / 24 + 3)}s`);
    }

    function updateTitle() {
        const name = tracks[currentIndex].textContent;
        titleText.textContent = name;
        title.title = name;
        title.classList.remove('is-overflowing');
        requestAnimationFrame(updateTitleOverflow);
        button.setAttribute('aria-label', `${button.dataset.playLabel}: ${name}`);
    }

    function updateState() {
        button.setAttribute('aria-pressed', String(!audio.paused && !audio.ended));
    }

    async function play(restoring = false) {
        const request = ++playRequest;
        wantsPlayback = true;
        status.hidden = true;
        try {
            await audio.play();
        } catch (error) {
            if (request !== playRequest) return;
            // Browser autoplay policy can require another click after navigation.
            if (error.name !== 'AbortError' && !(restoring && error.name === 'NotAllowedError')) {
                status.hidden = false;
            }
            updateState();
        }
    }

    function selectTrack(index, time = 0) {
        playRequest++;
        currentIndex = index;
        resumeTime = time > 0 ? time : null;
        audio.src = tracks[currentIndex].dataset.src;
        audio.load();
        updateTitle();
        updateState();
    }

    function advance(keepPlaying) {
        status.hidden = true;
        selectTrack((currentIndex + 1) % tracks.length);
        if (keepPlaying) void play();
    }

    function savePlayback() {
        try {
            sessionStorage.setItem(storageKey, JSON.stringify({
                src: tracks[currentIndex].dataset.src,
                time: resumeTime ?? audio.currentTime,
                playing: wantsPlayback,
            }));
        } catch {
            // Playback still works when session storage is unavailable.
        }
    }

    function restorePlayback() {
        try {
            const state = JSON.parse(sessionStorage.getItem(storageKey));
            if (!state) return;
            const index = tracks.findIndex((track) => track.dataset.src === state.src);
            if (index === -1) return;
            selectTrack(index, Number.isFinite(state.time) ? state.time : 0);
            wantsPlayback = state.playing === true;
            if (wantsPlayback) void play(true);
        } catch {
            // Ignore unavailable storage or invalid saved data.
        }
    }

    audio.addEventListener('loadedmetadata', () => {
        if (resumeTime !== null) {
            // A saved position at the end should replay the track from the start.
            if (resumeTime < audio.duration - 0.25) audio.currentTime = resumeTime;
            resumeTime = null;
        }
    });
    for (const event of ['playing', 'pause', 'emptied']) {
        audio.addEventListener(event, updateState);
    }
    audio.addEventListener('ended', () => advance(true));
    button.addEventListener('click', () => {
        if (audio.paused) {
            if (audio.error) audio.load();
            void play();
        } else {
            playRequest++;
            wantsPlayback = false;
            audio.pause();
        }
    });
    nextButton?.addEventListener('click', () => advance(wantsPlayback));
    const playerScript = document.currentScript.getAttribute('src');
    const localPages = new Set([location.pathname]);
    const rememberLinks = () => {
        document.querySelectorAll('a[data-music-navigation]').forEach((link) => {
            if (link.origin === location.origin) localPages.add(link.pathname);
        });
    };
    rememberLinks();
    let currentPath = location.pathname;
    let navigationRequest;

    async function navigate(url, pushHistory) {
        navigationRequest?.abort();
        const request = new AbortController();
        navigationRequest = request;
        try {
            const response = await fetch(url, { signal: request.signal });
            if (!response.ok) throw new Error('Page unavailable');
            const page = new DOMParser().parseFromString(await response.text(), 'text/html');
            const main = page.querySelector('main');
            const nav = page.querySelector('nav.navbar');
            const incomingBar = main?.querySelector('[data-music-bar]');
            const incomingScript = page.querySelector('script[src="' + playerScript + '"]');
            if (!nav || !incomingBar || !incomingScript) throw new Error('Player unavailable');

            const incomingTracks = Array.from(incomingBar.querySelector('[data-playlist]').content.querySelectorAll('[data-src]'));
            if (incomingTracks.length !== tracks.length ||
                incomingTracks.some((track, index) => track.dataset.src !== tracks[index].dataset.src)) {
                throw new Error('Playlist changed');
            }
            tracks = incomingTracks;
            button.dataset.playLabel = incomingBar.querySelector('.music-button').dataset.playLabel;
            if (nextButton) {
                const label = incomingBar.querySelector('.music-next').title;
                nextButton.title = label;
                nextButton.setAttribute('aria-label', label);
            }
            status.textContent = incomingBar.querySelector('[role="status"]').textContent;
            incomingBar.replaceWith(bar);
            incomingScript.remove();
            document.querySelector('main').replaceWith(main);
            document.querySelector('nav.navbar').replaceWith(nav);
            rememberLinks();
            for (const attribute of ['data-spy', 'data-target', 'data-offset']) {
                const value = page.body.getAttribute(attribute);
                if (value === null) document.body.removeAttribute(attribute);
                else document.body.setAttribute(attribute, value);
            }
            document.documentElement.lang = page.documentElement.lang;
            document.title = page.title;
            document.querySelector('#theme-toggle')?.removeAttribute('hidden');
            document.querySelector('#theme-toggle')?.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));
            updateTitle();

            savedForNavigation = false;
            if (pushHistory) history.pushState({ musicNavigation: true }, '', url);
            currentPath = location.pathname;
            localPages.add(currentPath);
            window.scrollTo(0, 0);
            main.tabIndex = -1;
            main.focus({ preventScroll: true });
            window.dispatchEvent(new Event('music-navigation'));
        } catch (error) {
            if (error.name !== 'AbortError') {
                if (pushHistory) location.assign(url);
                else location.reload();
            }
        }
    }

    document.addEventListener('click', (event) => {
        const link = event.target.closest?.('a[href]');
        if (!link || link.origin !== location.origin || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (link.pathname === location.pathname && link.search === location.search && link.hash) return;
        savePlayback();
        savedForNavigation = true;
        if (!wantsPlayback || !localPages.has(link.pathname) || link.hash || link.search || link.href === location.href) return;
        event.preventDefault();
        navigate(link.href, true);
    });
    window.addEventListener('popstate', () => {
        if (location.pathname === currentPath) return;
        if (localPages.has(location.pathname)) navigate(location.href, false);
        else location.reload();
    });
    window.addEventListener('pagehide', () => {
        if (!savedForNavigation) savePlayback();
    });
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            savedForNavigation = false;
            restorePlayback();
        }
    });

    // Keep the media element mounted while the visible player moves between pages.
    audio.hidden = true;
    document.body.append(audio);
    updateTitle();
    restorePlayback();
    bar.hidden = false;
    const observer = new ResizeObserver(updateTitleOverflow);
    observer.observe(title);
    observer.observe(titleText);
});
