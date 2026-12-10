import { useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { deletePost } from "../lib/posts";
import { useSession } from "../lib/session";
import type { Post } from "../lib/types";
import { Avatar } from "./Avatar";
import { CalendarIcon, PinIcon, TrashIcon } from "./Icons";
import { SignedImg } from "./SignedImg";

export function PostCard({ post, onDeleted }: { post: Post; onDeleted?: (id: string) => void }) {
  const { t, relTime, fmtDate } = useI18n();
  const { me } = useSession();
  const [busy, setBusy] = useState(false);
  const author = post.profiles;
  const canDelete = me && (me.id === post.user_id || me.is_admin);

  async function remove() {
    if (!confirm(t("confirmDelete"))) return;
    setBusy(true);
    try {
      await deletePost(post);
      onDeleted?.(post.id);
    } catch {
      alert(t("err_server"));
      setBusy(false);
    }
  }

  return (
    <article className={`post ${busy ? "busy" : ""}`}>
      <header className="post-head">
        <Link to={`/u/${post.user_id}`} className="post-author">
          <Avatar path={author?.avatar_path} name={author?.username ?? "?"} size={34} />
          <span className="name">{author?.username}</span>
        </Link>
        <span className="muted small">{relTime(post.created_at)}</span>
        {canDelete && (
          <button className="icon-btn" onClick={remove} aria-label={t("delete")}>
            <TrashIcon size={18} />
          </button>
        )}
      </header>

      <SignedImg path={post.image_path} className="post-img" />

      <div className="post-body">
        {(post.location || post.taken_at) && (
          <div className="post-meta">
            {post.location && (
              <span>
                <PinIcon size={14} /> {post.location}
              </span>
            )}
            {post.taken_at && (
              <span>
                <CalendarIcon size={14} /> {fmtDate(post.taken_at)}
              </span>
            )}
          </div>
        )}
        {post.caption && (
          <p className="caption" dir="auto">
            <b>{author?.username}</b> {post.caption}
          </p>
        )}
      </div>
    </article>
  );
}
