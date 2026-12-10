import { BUCKET, supabase } from "./supabase";
import { POST_SELECT, type Post, type StoryGroup } from "./types";

export const PAGE_SIZE = 20;

export async function fetchFeed(before?: string): Promise<Post[]> {
  let q = supabase
    .from("posts")
    .select(POST_SELECT)
    .eq("kind", "post")
    .order("created_at", { ascending: false })
    .limit(PAGE_SIZE);
  if (before) q = q.lt("created_at", before);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Post[];
}

/** Active stories (the database already hides expired ones), grouped by person. */
export async function fetchStoryGroups(myId?: string, onlyUserId?: string): Promise<StoryGroup[]> {
  let q = supabase.from("posts").select(POST_SELECT).eq("kind", "story").order("created_at", { ascending: true });
  if (onlyUserId) q = q.eq("user_id", onlyUserId);
  const { data, error } = await q;
  if (error) throw error;

  const map = new Map<string, StoryGroup>();
  for (const s of (data ?? []) as Post[]) {
    if (!s.profiles) continue;
    const g = map.get(s.user_id) ?? { profile: s.profiles, stories: [] };
    g.stories.push(s);
    map.set(s.user_id, g);
  }
  const groups = [...map.values()];
  const latest = (g: StoryGroup) => g.stories[g.stories.length - 1].created_at;
  groups.sort((a, b) => {
    if (a.profile.id === myId) return -1;
    if (b.profile.id === myId) return 1;
    const aSeen = allSeen(a) ? 1 : 0;
    const bSeen = allSeen(b) ? 1 : 0;
    if (aSeen !== bSeen) return aSeen - bSeen; // unseen first
    return latest(b).localeCompare(latest(a));
  });
  return groups;
}

export async function deletePost(post: Post) {
  await supabase.storage.from(BUCKET).remove([post.image_path, post.thumb_path]);
  const { error } = await supabase.from("posts").delete().eq("id", post.id);
  if (error) throw error;
}

// "Seen" stories are remembered on this phone only.
const SEEN_KEY = "seenStories";
function readSeen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]"));
  } catch {
    return new Set();
  }
}
export function markSeen(id: string) {
  const s = readSeen();
  if (s.has(id)) return;
  s.add(id);
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-500)));
  } catch {
    /* ignore */
  }
}
export function allSeen(g: StoryGroup) {
  const s = readSeen();
  return g.stories.every((x) => s.has(x.id));
}
export function firstUnseenIndex(g: StoryGroup) {
  const s = readSeen();
  const i = g.stories.findIndex((x) => !s.has(x.id));
  return i === -1 ? 0 : i;
}
