import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { TabBar } from "./components/TabBar";
import { useI18n } from "./lib/i18n";
import { isStandalone } from "./lib/platform";
import { useSession } from "./lib/session";
import { isConfigured } from "./lib/supabase";
import { Home } from "./pages/Home";
import { Join } from "./pages/Join";
import { Login } from "./pages/Login";
import { NewPost } from "./pages/NewPost";
import { PostPage } from "./pages/PostPage";
import { Profile } from "./pages/Profile";

function LoggedIn() {
  const { pathname } = useLocation();
  const showTabs = pathname !== "/new";
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/new" element={<NewPost />} />
        <Route path="/me" element={<Profile />} />
        <Route path="/u/:id" element={<Profile />} />
        <Route path="/p/:id" element={<PostPage />} />
        <Route path="/join/:code?" element={<Join />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showTabs && <TabBar />}
    </>
  );
}

function LoggedOut() {
  // Opened from the Home Screen for the first time → go straight to "join with code"
  const fallback = isStandalone ? "/join" : "/login";
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/join/:code?" element={<Join />} />
      <Route path="*" element={<Navigate to={fallback} replace />} />
    </Routes>
  );
}

export function App() {
  const { session } = useSession();
  const { t } = useI18n();

  if (!isConfigured) return <p className="empty">{t("notConfigured")}</p>;
  if (session === undefined) return <div className="splash"><div className="spinner" /></div>;

  return <BrowserRouter>{session ? <LoggedIn /> : <LoggedOut />}</BrowserRouter>;
}
