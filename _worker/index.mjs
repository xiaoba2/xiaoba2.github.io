export default {
    async fetch(request, env) {
        const origin = request.headers.get("Origin");
        if (origin !== env.SITE_ORIGIN) return new Response(null, { status: 403 });

        const headers = {
            "Access-Control-Allow-Origin": origin,
            "Cache-Control": "no-store",
            "Vary": "Origin",
        };

        const route = new URL(request.url).pathname;
        if (route !== "/visit" && route !== "/blog-click") {
            return new Response(null, { status: 404, headers });
        }
        if (request.method !== "POST") {
            return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
        }
        if (!request.headers.get("Content-Type")?.startsWith("text/plain")) {
            return new Response(null, { status: 415, headers });
        }

        const reader = request.body?.getReader();
        const decoder = new TextDecoder();
        let path = "";
        let size = 0;
        if (reader) {
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.byteLength;
                if (size > 1024) {
                    await reader.cancel();
                    return new Response(null, { status: 413, headers });
                }
                path += decoder.decode(value, { stream: true });
            }
            path += decoder.decode();
        }

        if (!/^\/(?!\/)[^?#\\\s\x00-\x1f\x7f]*$/u.test(path) || /^(?:\/zh)?\/write(?:\/|\.html|$)/.test(path)) {
            return new Response(null, { status: 400, headers });
        }

        console.log({
            event: route === "/visit" ? "page_view" : "blog_click",
            path,
            visitor_ip: request.headers.get("CF-Connecting-IP"),
            city: request.cf?.city ?? null,
            region: request.cf?.region ?? null,
            country: request.cf?.country ?? null,
        });
        return new Response(null, { status: 204, headers });
    },
};
