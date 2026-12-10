import { useCallback, useEffect, useState } from "react";
import { InstallHint } from "../components/InstallHint";
import { InviteIcon } from "../components/Icons";
import { InviteSheet } from "../components/InviteSheet";
import { PostCard } from "../components/PostCard";
import { StoriesRow } from "../components/StoriesRow";
import { StoryViewer } from "../components/StoryViewer";
import { useI18n } from "../lib/i18n";
import { fetchFeed, fetchStoryGroups, PAGE_SIZE } from "../lib/posts";
import { useSession } from "../lib/session";
import type { Post, StoryGroup } from "../lib/types";

export function Home() {
  const { t } = useI18n();
  const { me } = useSession();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [viewer, setViewer] = useState<number | null>(null);
  const [inviting, setInviting] = useState(false);

  const loadStories = useCallback(async () => {
    try {
      setGroups(await fetchStoryGroups(me?.id));
    } catch {
      /* ignore */
    }
  }, [me?.id]);

  const loadFeed = useCallback(async () => {
    try {
      const page = await fetchFeed();
      setPosts(page);
      setHasMore(page.length === PAGE_SIZE);
    } catch {
      setPosts([]);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    loadStories();
  }, [loadFeed, loadStories]);

  // Refresh when coming back to the app
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        loadFeed();
        loadStories();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [loadFeed, loadStories]);

  async function loadMore() {
    if (!posts?.length) return;
    const page = await fetchFeed(posts[posts.length - 1].created_at);
    setPosts([...posts, ...page]);
    setHasMore(page.length === PAGE_SIZE);
  }

  return (
    <div className="page">
      <header className="topbar">
        <h1 className="logo">{t("appName")}</h1>
        {me?.is_admin && (
          <button className="btn small" onClick={() => setInviting(true)}>
            <InviteIcon size={18} /> {t("invite")}
          </button>
        )}
      </header>

      <InstallHint />
      <StoriesRow groups={groups} onOpen={setViewer} />

      <main className="feed">
        {posts === null && <div className="spinner" />}
        {posts?.length === 0 && <p className="empty">{t("noPosts")}</p>}
        {posts?.map((p) => (
          <PostCard key={p.id} post={p} onDeleted={(id) => setPosts((ps) => ps?.filter((x) => x.id !== id) ?? null)} />
        ))}
        {hasMore && (
          <button className="btn wide" onClick={loadMore}>
            {t("loadMore")}
          </button>
        )}
      </main>

      {viewer !== null && (
        <StoryViewer
          groups={groups}
          startGroup={viewer}
          onClose={() => {
            setViewer(null);
            loadStories(); // re-sort seen/unseen
          }}
          onChanged={loadStories}
        />
      )}
      {inviting && <InviteSheet onClose={() => setInviting(false)} />}
    </div>
  );
}
