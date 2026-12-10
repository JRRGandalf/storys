import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { signIn } from "../lib/auth";
import { errorText, useI18n } from "../lib/i18n";

export function Login() {
  const { t, toggleLang } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(username, password); // the app switches to Home automatically
    } catch {
      setError("wrong_login");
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

      <form className="card form" onSubmit={submit}>
        <label className="field">
          <span>{t("username")}</span>
          <input
            dir="auto"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>{t("password")}</span>
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="error">{errorText(t, error)}</p>}
        <button className="btn primary wide" disabled={busy}>
          {busy ? "…" : t("login")}
        </button>
        <Link to="/join" className="link-btn small">
          {t("haveCode")}
        </Link>
      </form>
    </div>
  );
}
