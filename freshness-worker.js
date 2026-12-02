// The registration scope is the calculator directory, including in local previews.
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

async function revalidate(request) {
  const response = await fetch(request, { cache: "no-cache" });
  if (response.status === 0) return response; // Preserve opaque redirects.

  // The HTTP cache can reuse a validated response. The renderer must ask again on the next visit.
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  // Fetch exposes the decoded body, even when the server compressed it.
  headers.delete("Content-Encoding");
  headers.delete("Content-Length");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method === "GET" && request.url.startsWith(self.registration.scope)) {
    event.respondWith(revalidate(request));
  }
});
