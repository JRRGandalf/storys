import { useEffect, useState } from "react";
import { BUCKET, supabase } from "./supabase";

// Photos are private, so we ask Supabase for short-lived links.
// Requests made in the same moment are batched into one call and cached.
const cache = new Map<string, { url: string; exp: number }>();
let queue = new Map<string, Array<(url: string) => void>>();
let scheduled = false;

async function flush() {
  scheduled = false;
  const batch = queue;
  queue = new Map();
  const paths = [...batch.keys()];
  const resolved = new Set<string>();
  try {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
    for (const item of data ?? []) {
      const signedUrl = item.signedUrl;
      if (item.path && signedUrl) {
        cache.set(item.path, { url: signedUrl, exp: Date.now() + 50 * 60 * 1000 });
        batch.get(item.path)?.forEach((r) => r(signedUrl));
        resolved.add(item.path);
      }
    }
  } finally {
    for (const [p, rs] of batch) if (!resolved.has(p)) rs.forEach((r) => r(""));
  }
}

export function getSignedUrl(path: string): Promise<string> {
  const hit = cache.get(path);
  if (hit && hit.exp > Date.now()) return Promise.resolve(hit.url);
  return new Promise((resolve) => {
    const list = queue.get(path) ?? [];
    list.push(resolve);
    queue.set(path, list);
    if (!scheduled) {
      scheduled = true;
      setTimeout(flush, 0);
    }
  });
}

export function useSignedUrl(path: string | null | undefined) {
  const cached = path ? cache.get(path) : undefined;
  const [url, setUrl] = useState<string | undefined>(cached && cached.exp > Date.now() ? cached.url : undefined);

  useEffect(() => {
    if (!path) {
      setUrl(undefined);
      return;
    }
    let alive = true;
    getSignedUrl(path).then((u) => alive && setUrl(u || undefined));
    return () => {
      alive = false;
    };
  }, [path]);

  return url;
}

/** Warm the browser cache so the next story appears instantly. */
export function preloadImage(path: string) {
  getSignedUrl(path).then((u) => {
    if (u) new Image().src = u;
  });
}
