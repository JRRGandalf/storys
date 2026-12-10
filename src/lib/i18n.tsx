import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Lang = "he" | "en";

const STRINGS = {
  appName: { he: "Rotem's Posts", en: "Rotem's Posts" },
  home: { he: "בית", en: "Home" },
  profile: { he: "פרופיל", en: "Profile" },
  newPost: { he: "חדש", en: "New" },
  you: { he: "את/ה", en: "You" },
  yourStory: { he: "הסטורי שלך", en: "Your story" },
  invite: { he: "הזמנה", en: "Invite" },
  noPosts: { he: "עדיין אין פוסטים. תהיו הראשונים!", en: "No posts yet. Be the first!" },
  loadMore: { he: "טען עוד", en: "Load more" },
  delete: { he: "מחיקה", en: "Delete" },
  confirmDelete: { he: "למחוק?", en: "Delete this?" },
  cancel: { he: "ביטול", en: "Cancel" },
  share: { he: "שיתוף", en: "Share" },
  camera: { he: "מצלמה", en: "Camera" },
  gallery: { he: "גלריה", en: "Gallery" },
  pickPhoto: { he: "בחרו תמונה", en: "Pick a photo" },
  caption: { he: "כתבו כיתוב…", en: "Write a caption…" },
  location: { he: "מיקום", en: "Location" },
  locationPh: { he: "לדוגמה: חוף גורדון, תל אביב", en: "e.g. Gordon Beach, Tel Aviv" },
  date: { he: "תאריך", en: "Date" },
  shareAs: { he: "לשתף בתור", en: "Share as" },
  post: { he: "פוסט", en: "Post" },
  story: { he: "סטורי (24 שעות)", en: "Story (24h)" },
  uploading: { he: "מעלה…", en: "Uploading…" },
  uploadFailed: { he: "ההעלאה נכשלה, נסו שוב", en: "Upload failed, try again" },
  posts: { he: "פוסטים", en: "posts" },
  activeStory: { he: "סטורי פעיל", en: "active story" },
  logout: { he: "התנתקות", en: "Log out" },
  language: { he: "English", en: "עברית" },
  changePhoto: { he: "החלפת תמונה", en: "Change photo" },
  back: { he: "חזרה", en: "Back" },
  // Login / join
  username: { he: "שם משתמש", en: "Username" },
  usernameHint: { he: "2–15 תווים, אפשר בעברית", en: "2–15 characters, Hebrew is fine" },
  password: { he: "סיסמה", en: "Password" },
  passwordHint: { he: "לפחות 6 תווים — תישמר בטלפון", en: "At least 6 characters — your phone saves it" },
  login: { he: "כניסה", en: "Log in" },
  haveCode: { he: "יש לי קוד הזמנה", en: "I have an invite code" },
  haveAccount: { he: "כבר יש לי חשבון", en: "I already have an account" },
  inviteCode: { he: "קוד הזמנה", en: "Invite code" },
  join: { he: "הצטרפות", en: "Join" },
  youreInvited: { he: "הוזמנת ל-Rotem's Posts", en: "You're invited to Rotem's Posts" },
  addPhoto: { he: "הוספת תמונת פרופיל", en: "Add profile photo" },
  installTitle: { he: "קודם מוסיפים למסך הבית", en: "First, add it to your Home Screen" },
  installStep1: { he: "לחצו על כפתור השיתוף ⬆︎ למטה בספארי", en: "Tap the Share button ⬆︎ at the bottom of Safari" },
  installStep2: { he: "בחרו \"הוספה למסך הבית\"", en: "Choose \"Add to Home Screen\"" },
  installStep3: { he: "פתחו את האפליקציה מהמסך הבית והדביקו את הקוד", en: "Open the app from your Home Screen and paste the code" },
  installNotSafari: { he: "פתחו את הקישור הזה בספארי (לא מתוך וואטסאפ/אינסטגרם)", en: "Open this link in Safari (not inside WhatsApp/Instagram)" },
  yourCode: { he: "הקוד שלך", en: "Your code" },
  copy: { he: "העתקה", en: "Copy" },
  copied: { he: "הועתק ✓", en: "Copied ✓" },
  paste: { he: "הדבקה", en: "Paste" },
  installAndroid: { he: "טיפ: אחרי ההצטרפות, בתפריט ⋮ של כרום בחרו \"הוספה למסך הבית\"", en: "Tip: after joining, open Chrome's ⋮ menu and choose \"Add to Home screen\"" },
  installHintTitle: { he: "הוסיפו למסך הבית", en: "Add to your Home Screen" },
  installHintIos: { he: "בספארי: שיתוף ⬆︎ ← \"הוספה למסך הבית\"", en: "In Safari: Share ⬆︎ → \"Add to Home Screen\"" },
  installHintAndroid: { he: "בכרום: תפריט ⋮ ← \"הוספה למסך הבית\"", en: "In Chrome: ⋮ menu → \"Add to Home screen\"" },
  gotIt: { he: "הבנתי", en: "Got it" },
  // Invite sheet
  inviteTitle: { he: "הזמנת חבר/ה", en: "Invite someone" },
  inviteDesc: { he: "קישור לשימוש חד-פעמי, בתוקף ל-7 ימים", en: "One-time link, valid for 7 days" },
  inviteMessage: { he: "הוזמנת ל-Rotem's Posts 💗", en: "You're invited to Rotem's Posts 💗" },
  creating: { he: "יוצר…", en: "Creating…" },
  close: { he: "סגירה", en: "Close" },
  // Errors
  err_invalid_code: { he: "הקוד לא תקין, כבר נוצל או פג תוקפו", en: "Code is invalid, used, or expired" },
  err_invalid_username: { he: "שם משתמש לא תקין", en: "Invalid username" },
  err_username_taken: { he: "שם המשתמש תפוס", en: "Username is taken" },
  err_weak_password: { he: "הסיסמה קצרה מדי", en: "Password is too short" },
  err_wrong_login: { he: "שם משתמש או סיסמה שגויים", en: "Wrong username or password" },
  err_server: { he: "משהו השתבש, נסו שוב", en: "Something went wrong, try again" },
  notConfigured: { he: "חסרים פרטי Supabase בקובץ ‎.env", en: "Supabase settings are missing in .env" },
} as const;

export type StringKey = keyof typeof STRINGS;

type Ctx = {
  lang: Lang;
  dir: "rtl" | "ltr";
  t: (k: StringKey) => string;
  toggleLang: () => void;
  relTime: (iso: string) => string;
  fmtDate: (isoDate: string) => string;
};

const I18nContext = createContext<Ctx | null>(null);

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "he" || saved === "en") return saved;
  } catch {
    /* ignore */
  }
  return navigator.language?.toLowerCase().startsWith("he") ? "he" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const dir = lang === "he" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem("lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang, dir]);

  const t = useCallback((k: StringKey) => STRINGS[k][lang], [lang]);
  const toggleLang = useCallback(() => setLang((l) => (l === "he" ? "en" : "he")), []);

  const relTime = useCallback(
    (iso: string) => {
      const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" });
      const secs = (new Date(iso).getTime() - Date.now()) / 1000;
      const abs = Math.abs(secs);
      if (abs < 60) return rtf.format(Math.round(secs), "second");
      if (abs < 3600) return rtf.format(Math.round(secs / 60), "minute");
      if (abs < 86400) return rtf.format(Math.round(secs / 3600), "hour");
      if (abs < 86400 * 7) return rtf.format(Math.round(secs / 86400), "day");
      return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" }).format(new Date(iso));
    },
    [lang],
  );

  const fmtDate = useCallback(
    (isoDate: string) =>
      new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(
        new Date(isoDate + "T12:00:00"),
      ),
    [lang],
  );

  const value = useMemo(() => ({ lang, dir, t, toggleLang, relTime, fmtDate }), [lang, dir, t, toggleLang, relTime, fmtDate]) as Ctx;
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside provider");
  return ctx;
}

export function errorText(t: Ctx["t"], reason: string) {
  const key = `err_${reason}` as StringKey;
  return key in STRINGS ? t(key) : t("err_server");
}
