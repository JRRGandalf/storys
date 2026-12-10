import { useEffect, useRef, useState } from "react";
import { formatCode, randomCode } from "../lib/auth";
import { useI18n } from "../lib/i18n";
import { useSession } from "../lib/session";
import { supabase } from "../lib/supabase";
import { CloseIcon, ShareIcon } from "./Icons";

export function InviteSheet({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { me } = useSession();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!me || started.current) return;
    started.current = true;
    const token = randomCode();
    supabase
      .from("invites")
      .insert({ token, created_by: me.id })
      .then(({ error }) => (error ? setError(true) : setCode(token)));
  }, [me]);

  const link = code ? `${location.origin}/join/${code}` : "";

  async function share() {
    const text = `${t("inviteMessage")}\n${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* cancelled — fall through to copy */
      }
    }
    copy();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{t("inviteTitle")}</h2>
          <button className="icon-btn" onClick={onClose} aria-label={t("close")}>
            <CloseIcon />
          </button>
        </div>
        <p className="muted">{t("inviteDesc")}</p>

        {error && <p className="error">{t("err_server")}</p>}
        {!code && !error && <p className="muted">{t("creating")}</p>}

        {code && (
          <>
            <div className="code-box">{formatCode(code)}</div>
            <div className="link-box" dir="ltr">{link}</div>
            <div className="row gap">
              <button className="btn primary grow" onClick={share}>
                <ShareIcon size={18} /> {t("share")}
              </button>
              <button className="btn grow" onClick={copy}>
                {copied ? t("copied") : t("copy")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
