import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { useI18n } from "../lib/i18n";
import { deletePost, firstUnseenIndex, markSeen } from "../lib/posts";
import { useSession } from "../lib/session";
import type { StoryGroup } from "../lib/types";
import { preloadImage, useSignedUrl } from "../lib/urls";
import { Avatar } from "./Avatar";
import { CalendarIcon, CloseIcon, PinIcon, TrashIcon } from "./Icons";

const STORY_SECONDS = 5;

type Props = {
  groups: StoryGroup[];
  startGroup: number;
  onClose: () => void;
  onChanged?: () => void; // a story was deleted
};

export function StoryViewer({ groups, startGroup, onClose, onChanged }: Props) {
  const { t, dir, relTime, fmtDate } = useI18n();
  const { me } = useSession();
  const [gi, setGi] = useState(startGroup);
  const [si, setSi] = useState(() => firstUnseenIndex(groups[startGroup]));
  const [paused, setPaused] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const press = useRef<{ x: number; y: number; time: number } | null>(null);

  const group = groups[gi];
  const story = group?.stories[si];
  const url = useSignedUrl(story?.image_path);

  // Lock page scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (!story) return;
    markSeen(story.id);
    setLoaded(false);
    const upcoming = group.stories[si + 1] ?? groups[gi + 1]?.stories[0];
    if (upcoming) preloadImage(upcoming.image_path);
  }, [story?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = useCallback(() => {
    if (si < group.stories.length - 1) setSi(si + 1);
    else if (gi < groups.length - 1) {
      setGi(gi + 1);
      setSi(firstUnseenIndex(groups[gi + 1]));
    } else onClose();
  }, [si, gi, group, groups, onClose]);

  const prev = useCallback(() => {
    if (si > 0) setSi(si - 1);
    else if (gi > 0) {
      setGi(gi - 1);
      setSi(groups[gi - 1].stories.length - 1);
    } else {
      setSi(0);
      setLoaded(false);
    }
  }, [si, gi, groups]);

  if (!group || !story) return null;
  const canDelete = me && (me.id === story.user_id || me.is_admin);

  function onPointerDown(e: PointerEvent) {
    press.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    setPaused(true);
  }

  function onPointerUp(e: PointerEvent) {
    setPaused(false);
    const p = press.current;
    press.current = null;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (dy > 80 && Math.abs(dy) > Math.abs(dx)) return onClose(); // swipe down
    if (Date.now() - p.time > 300 || Math.abs(dx) > 15) return; // was a hold, not a tap
    const w = window.innerWidth;
    const startSide = dir === "ltr" ? e.clientX < w * 0.33 : e.clientX > w * 0.67;
    if (startSide) prev();
    else next();
  }

  async function remove() {
    if (!story) return;
    setPaused(true);
    if (!confirm(t("confirmDelete"))) return setPaused(false);
    try {
      await deletePost(story);
      onChanged?.();
      onClose();
    } catch {
      alert(t("err_server"));
      setPaused(false);
    }
  }

  return (
    <div className="viewer" role="dialog">
      <div className="viewer-bars">
        {group.stories.map((s, i) => (
          <span key={s.id} className="bar">
            {i < si && <span className="fill full" />}
            {i === si && (
              <span
                key={story.id}
                className="fill run"
                style={{
                  animationDuration: `${STORY_SECONDS}s`,
                  animationPlayState: paused || !loaded ? "paused" : "running",
                }}
                onAnimationEnd={next}
              />
            )}
          </span>
        ))}
      </div>

      <div className="viewer-head">
        <Avatar path={group.profile.avatar_path} name={group.profile.username} size={32} />
        <b>{group.profile.username}</b>
        <span className="small">{relTime(story.created_at)}</span>
        <span className="spacer" />
        {canDelete && (
          <button className="icon-btn light" onClick={remove} aria-label={t("delete")}>
            <TrashIcon size={20} />
          </button>
        )}
        <button className="icon-btn light" onClick={onClose} aria-label={t("close")}>
          <CloseIcon size={26} />
        </button>
      </div>

      <div
        className="viewer-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => setPaused(false)}
        onContextMenu={(e) => e.preventDefault()}
      >
        {url && <img key={story.id} src={url} alt="" draggable={false} onLoad={() => setLoaded(true)} />}
      </div>

      {(story.caption || story.location || story.taken_at) && (
        <div className="viewer-foot">
          {story.caption && <p dir="auto">{story.caption}</p>}
          <div className="post-meta light">
            {story.location && (
              <span>
                <PinIcon size={14} /> {story.location}
              </span>
            )}
            {story.taken_at && (
              <span>
                <CalendarIcon size={14} /> {fmtDate(story.taken_at)}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
