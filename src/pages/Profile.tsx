import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { BackIcon } from "../components/Icons";
import { SignedImg } from "../components/SignedImg";
import { StoryViewer } from "../components/StoryViewer";
import { useI18n } from "../lib/i18n";
import { makeThumb } from "../lib/image";
import { fetchStoryGroups } from "../lib/posts";
import { useSession } from "../lib/session";
import { BUCKET, supabase } from "../lib/supabase";
import type { Post, Profile as ProfileT, StoryGroup } from "../lib/types";

export function Profile() {
  const { id: paramId } = useParams();
  const { t, toggleLang } = useI18n();
  const { me, refreshMe } = useSession();
  const navigate = useNavigate();
  const userId = paramId ?? me?.id;
  const isMe = !!me && userId === me.id;

  const [profile, setProfile] = useState<ProfileT | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [stories, setStories] = useState<StoryGroup[]>([]);
  const [viewing, setViewing] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    const [{ data: p }, { data: ps }, sg] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("posts").select("*").eq("user_id", userId).eq("kind", "post").order("created_at", { ascending: false }),
      fetchStoryGroups(me?.id, userId).catch(() => [] as StoryGroup[]),
    ]);
    setProfile((p as ProfileT) ?? null);
    setPosts((ps as Post[]) ?? []);
    setStories(sg);
  }, [userId, me?.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function onAvatar(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f || !me) return;
    setSavingAvatar(true);
    try {
      const blob = await makeThumb(f, 400);
      const path = `${me.id}/avatar_${Date.now()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
      if (error) throw error;
      const { error: e2 } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", me.id);
      if (e2) throw e2;
      if (me.avatar_path) await supabase.storage.from(BUCKET).remove([me.avatar_path]);
      await refreshMe();
      await load();
    } catch {
      alert(t("err_server"));
    } finally {
      setSavingAvatar(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  }

  if (!profile) return <div className="page"><div className="spinner" /></div>;
  const hasStory = stories.length > 0;

  return (
    <div className="page">
      <header className="topbar">
        {paramId ? (
          <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t("back")}>
            <BackIcon />
          </button>
        ) : (
          <span />
        )}
        <h1 className="title">{profile.username}</h1>
        <span />
      </header>

      <section className="profile-head">
        <button className="plain" onClick={() => hasStory && setViewing(true)} disabled={!hasStory}>
          <Avatar path={profile.avatar_path} name={profile.username} size={92} ring={hasStory ? "story" : "none"} />
        </button>
        <div className="profile-name">{profile.username}</div>
        <div className="muted small">
          {posts?.length ?? 0} {t("posts")}
          {hasStory && ` · ${stories[0].stories.length} ${t("activeStory")}`}
        </div>

        {isMe && (
          <div className="row gap wrap center">
            <button className="btn small" onClick={() => fileRef.current?.click()} disabled={savingAvatar}>
              {savingAvatar ? t("uploading") : t("changePhoto")}
            </button>
            <button className="btn small" onClick={toggleLang}>
              {t("language")}
            </button>
            <button className="btn small" onClick={logout}>
              {t("logout")}
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={onAvatar} />
          </div>
        )}
      </section>

      <div className="grid">
        {posts?.map((p) => (
          <Link key={p.id} to={`/p/${p.id}`} className="grid-item">
            <SignedImg path={p.thumb_path} />
          </Link>
        ))}
      </div>
      {posts?.length === 0 && <p className="empty">{t("noPosts")}</p>}

      {viewing && (
        <StoryViewer
          groups={stories}
          startGroup={0}
          onClose={() => {
            setViewing(false);
            load();
          }}
        />
      )}
    </div>
  );
}
