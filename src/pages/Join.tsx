import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { formatCode, normalizeCode, redeemInvite, USERNAME_RE, normalizeUsername } from "../lib/auth";
import { errorText, useI18n } from "../lib/i18n";
import { makeThumb } from "../lib/image";
import { isAndroid, isInAppBrowser, isIOS, isStandalone } from "../lib/platform";
import { useSession } from "../lib/session";
import { BUCKET, supabase } from "../lib/supabase";

export function Join() {
  const { code: codeParam } = useParams();
  const { t, toggleLang } = useI18n();
  const { session } = useSession();

  const [code, setCode] = useState(formatCode(codeParam ?? ""));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // iPhone in Safari: install first, then join inside the installed app
  const [forceForm, setForceForm] = useState(false);

  if (session && !busy) return <Navigate to="/" replace />;

  const needsInstallFirst = isIOS && !isStandalone && !forceForm;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(normalizeCode(code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  async function pasteCode() {
    try {
      const text = await navigator.clipboard.readText();
      const match = text.match(/join\/([A-Za-z0-9-]+)/);
      setCode(formatCode(match ? match[1] : text));
    } catch {
      /* ignore */
    }
  }

  function onAvatar(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setAvatar(f);
    setAvatarPreview(URL.createObjectURL(f));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!USERNAME_RE.test(normalizeUsername(username))) return setError("invalid_username");
    if (password.length < 6) return setError("weak_password");
    setBusy(true);
    try {
      await redeemInvite(code, username, password);
      if (avatar) {
        try {
          const { data } = await supabase.auth.getUser();
          const uid = data.user!.id;
          const path = `${uid}/avatar_${Date.now()}.jpg`;
          const blob = await makeThumb(avatar, 400);
          const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
          if (!up.error) await supabase.from("profiles").update({ avatar_path: path }).eq("id", uid);
        } catch {
          /* avatar is optional — can be added later from the profile */
        }
      }
      window.location.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "server");
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <button className="lang-btn" onClick={toggleLang}>
        {t("language")}
      </button>
      <img className="auth-logo" src="/icons/icon-192.png" alt="" />
      <h1 className="logo">{t("appName")}</h1>
      <p className="muted">{t("youreInvited")}</p>

      {needsInstallFirst ? (
        <div className="card">
          {isInAppBrowser && <p className="warn">{t("installNotSafari")}</p>}
          <h2>{t("installTitle")}</h2>
          <ol className="steps">
            <li>{t("installStep1")}</li>
            <li>{t("installStep2")}</li>
            <li>{t("installStep3")}</li>
          </ol>
          {code && (
            <>
              <div className="muted small">{t("yourCode")}</div>
              <div className="code-box">{code}</div>
              <button className="btn primary wide" onClick={copyCode}>
                {copied ? t("copied") : t("copy")}
              </button>
            </>
          )}
          <button className="link-btn small" onClick={() => setForceForm(true)}>
            {t("join")} →
          </button>
        </div>
      ) : (
        <form className="card form" onSubmit={submit}>
          <label className="avatar-pick">
            <input type="file" accept="image/*" hidden onChange={onAvatar} />
            <span className="avatar" style={{ width: 84, height: 84 }}>
              {avatarPreview ? <img src={avatarPreview} alt="" /> : <span>+</span>}
            </span>
            <span className="small muted">{t("addPhoto")}</span>
          </label>

          <label className="field">
            <span>{t("inviteCode")}</span>
            <div className="row gap">
              <input
                dir="ltr"
                className="grow code-input"
                value={code}
                onChange={(e) => setCode(formatCode(e.target.value))}
                placeholder="XXXX-XXXX"
                autoCapitalize="characters"
                autoComplete="off"
                required
              />
              {"readText" in (navigator.clipboard ?? {}) && (
                <button type="button" className="btn" onClick={pasteCode}>
                  {t("paste")}
                </button>
              )}
            </div>
          </label>

          <label className="field">
            <span>{t("username")}</span>
            <input
              dir="auto"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={15}
              required
            />
            <small className="muted">{t("usernameHint")}</small>
          </label>

          <label className="field">
            <span>{t("password")}</span>
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <small className="muted">{t("passwordHint")}</small>
          </label>

          {error && <p className="error">{errorText(t, error)}</p>}

          <button className="btn primary wide" disabled={busy}>
            {busy ? "…" : t("join")}
          </button>
          {isAndroid && !isStandalone && <p className="small muted">{t("installAndroid")}</p>}
          <Link to="/login" className="link-btn small">
            {t("haveAccount")}
          </Link>
        </form>
      )}
    </div>
  );
}
