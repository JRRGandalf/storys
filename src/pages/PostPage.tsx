import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BackIcon } from "../components/Icons";
import { PostCard } from "../components/PostCard";
import { useI18n } from "../lib/i18n";
import { supabase } from "../lib/supabase";
import { POST_SELECT, type Post } from "../lib/types";

export function PostPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null | undefined>(undefined);

  useEffect(() => {
    supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("id", id!)
      .maybeSingle()
      .then(({ data }) => setPost((data as Post) ?? null));
  }, [id]);

  return (
    <div className="page">
      <header className="topbar">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t("back")}>
          <BackIcon />
        </button>
        <span />
        <span />
      </header>
      {post === undefined && <div className="spinner" />}
      {post === null && <p className="empty">404</p>}
      {post && <PostCard post={post} onDeleted={() => navigate(-1)} />}
    </div>
  );
}
