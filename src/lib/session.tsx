import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import type { Profile } from "./types";

type Ctx = {
  session: Session | null | undefined; // undefined = still loading
  me: Profile | null;
  refreshMe: () => Promise<void>;
};

const SessionContext = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [me, setMe] = useState<Profile | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  const refreshMe = useCallback(async () => {
    if (!userId) {
      setMe(null);
      return;
    }
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    setMe((data as Profile) ?? null);
  }, [userId]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  // Once a day, clear out expired stories (and their photos).
  useEffect(() => {
    if (!userId) return;
    const today = new Date().toDateString();
    try {
      if (localStorage.getItem("lastCleanup") === today) return;
      localStorage.setItem("lastCleanup", today);
    } catch {
      /* ignore */
    }
    supabase.functions.invoke("cleanup-stories").catch(() => {});
  }, [userId]);

  return <SessionContext.Provider value={{ session, me, refreshMe }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession outside provider");
  return ctx;
}
