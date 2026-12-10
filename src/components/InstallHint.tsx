import { useState } from "react";
import { useI18n } from "../lib/i18n";
import { isAndroid, isIOS, isStandalone } from "../lib/platform";

/** Small banner nudging people who are still in a browser tab to install. */
export function InstallHint() {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem("installHintDismissed") === "1";
    } catch {
      return false;
    }
  });

  if (isStandalone || hidden || !(isIOS || isAndroid)) return null;

  function dismiss() {
    setHidden(true);
    try {
      localStorage.setItem("installHintDismissed", "1");
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="install-hint">
      <div>
        <b>{t("installHintTitle")}</b>
        <div className="small">{isIOS ? t("installHintIos") : t("installHintAndroid")}</div>
      </div>
      <button className="btn small" onClick={dismiss}>
        {t("gotIt")}
      </button>
    </div>
  );
}
