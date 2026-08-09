// Thin fetch wrapper around the FastAPI backend. All calls go through the Vite
// /api proxy, so URLs are relative and the backend host lives only in vite.config.js.

async function request(path, options) {
  const res = await fetch(path, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.detail) detail = body.detail;
    } catch {
      /* non-JSON error body — keep the generic message */
    }
    throw new Error(detail);
  }
  return res.json();
}

const get = (path) => request(path);

export function fetchBuffett(start, end) {
  const params = new URLSearchParams({ start });
  if (end) params.set("end", end);
  return get(`/api/buffett?${params}`);
}

export function fetchStock(ticker, start, end) {
  const params = new URLSearchParams({ start });
  if (end) params.set("end", end);
  return get(`/api/stocks/${encodeURIComponent(ticker)}?${params}`);
}

// Wipe the backend's on-disk cache so the next fetch re-downloads from source.
// Pass "fred" or "stock" to clear one source; omit to clear everything.
export function clearCache(source) {
  const qs = source ? `?source=${encodeURIComponent(source)}` : "";
  return request(`/api/cache/clear${qs}`, { method: "POST" });
}
