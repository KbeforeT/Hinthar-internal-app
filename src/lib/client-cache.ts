const cache = new Map<string, { data: unknown; ts: number }>();

export async function cachedFetchJson<T>(
  url: string,
  opts?: { ttlMs?: number; force?: boolean }
): Promise<{ ok: boolean; status: number; data: T }> {
  const ttlMs = opts?.ttlMs ?? 60_000;
  if (!opts?.force) {
    const hit = cache.get(url);
    if (hit && Date.now() - hit.ts < ttlMs) {
      return { ok: true, status: 200, data: hit.data as T };
    }
  }
  const res = await fetch(url, { cache: "no-store" });
  const data = (await res.json().catch(() => ({}))) as T;
  if (res.ok) {
    cache.set(url, { data, ts: Date.now() });
  }
  return { ok: res.ok, status: res.status, data };
}

export function invalidateClientCache(prefix?: string) {
  if (!prefix) {
    cache.clear();
    return;
  }
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) cache.delete(key);
  }
}
