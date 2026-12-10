import { useNavigate } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { allSeen } from "../lib/posts";
import { useSession } from "../lib/session";
import type { StoryGroup } from "../lib/types";
import { Avatar } from "./Avatar";

type Props = { groups: StoryGroup[]; onOpen: (groupIndex: number) => void };

export function StoriesRow({ groups, onOpen }: Props) {
  const { t } = useI18n();
  const { me } = useSession();
  const navigate = useNavigate();
  if (!me) return null;

  const myIndex = groups.findIndex((g) => g.profile.id === me.id);

  return (
    <div className="stories-row">
      <button
        className="story-bubble"
        onClick={() => (myIndex >= 0 ? onOpen(myIndex) : navigate("/new?kind=story"))}
      >
        <span className="bubble-wrap">
          <Avatar path={me.avatar_path} name={me.username} size={62} ring={myIndex >= 0 ? "story" : "none"} />
          {myIndex < 0 && <span className="bubble-plus">+</span>}
        </span>
        <span className="bubble-name">{myIndex >= 0 ? t("yourStory") : t("you")}</span>
      </button>

      {groups.map((g, i) =>
        g.profile.id === me.id ? null : (
          <button key={g.profile.id} className="story-bubble" onClick={() => onOpen(i)}>
            <Avatar path={g.profile.avatar_path} name={g.profile.username} size={62} ring={allSeen(g) ? "seen" : "story"} />
            <span className="bubble-name">{g.profile.username}</span>
          </button>
        ),
      )}
    </div>
  );
}
