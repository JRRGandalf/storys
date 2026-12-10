import { NavLink } from "react-router-dom";
import { useI18n } from "../lib/i18n";
import { HomeIcon, PlusIcon, UserIcon } from "./Icons";

export function TabBar() {
  const { t } = useI18n();
  return (
    <nav className="tabbar">
      <NavLink to="/" end className="tab">
        <HomeIcon />
        <span>{t("home")}</span>
      </NavLink>
      <NavLink to="/new" className="tab tab-new" aria-label={t("newPost")}>
        <span className="tab-plus">
          <PlusIcon size={26} />
        </span>
      </NavLink>
      <NavLink to="/me" className="tab">
        <UserIcon />
        <span>{t("profile")}</span>
      </NavLink>
    </nav>
  );
}
