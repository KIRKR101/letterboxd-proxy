export default {
    async fetch(
        request: Request,
        env: unknown,
        ctx: ExecutionContext,
    ): Promise<Response> {
        if (request.method === "OPTIONS") {
            return new Response(null, {
                headers: {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "GET, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type",
                    "Access-Control-Max-Age": "86400",
                },
            });
        }

        if (request.method !== "GET") {
            return new Response("Method Not Allowed", { status: 405 });
        }

        const TARGET_URL = "https://letterboxd.com/kirkr101/rss/";

        const cacheUrl = new URL(request.url);
        const cacheKey = new Request(cacheUrl.toString(), request);
        const cache = caches.default;

        let response = await cache.match(cacheKey);

        if (!response) {
            const lbxResponse = await fetch(TARGET_URL, {
                headers: {
                    "User-Agent": "Cloudflare-Worker",
                },
            });

            if (!lbxResponse.ok) {
                return new Response(
                    `Failed to fetch RSS feed: ${lbxResponse.status}`,
                    {
                        status: lbxResponse.status,
                    },
                );
            }

            const xmlData = await lbxResponse.text();

            response = new Response(xmlData, {
                status: 200,
                headers: {
                    "Content-Type": "application/rss+xml; charset=utf-8",
                    "Access-Control-Allow-Origin": "*",
                    "Cache-Control": "public, max-age=7200, s-maxage=7200",
                },
            });

            ctx.waitUntil(cache.put(cacheKey, response.clone()));
        }

        return response;
    },
};
