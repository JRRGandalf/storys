import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "./supabase";

// Letters in any language (Hebrew too), digits, space, _ . -
export const USERNAME_RE = /^[\p{L}\p{N}_.\- ]{2,15}$/u;

export function normalizeUsername(u: string) {
  return u.trim().replace(/\s+/g, " ");
}

// Logins are by username. Supabase needs an email, so we derive a hidden one.
// Must match supabase/functions/redeem-invite/index.ts
export function usernameToEmail(u: string) {
  const bytes = new TextEncoder().encode(normalizeUsername(u).toLowerCase());
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `u${hex}@rotems-posts.app`;
}

export function normalizeCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function formatCode(code: string) {
  const c = normalizeCode(code);
  return c.length > 4 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

export async function signIn(username: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(username),
    password,
  });
  if (error) throw new Error("wrong_login");
}

export async function redeemInvite(code: string, username: string, password: string) {
  const { error } = await supabase.functions.invoke("redeem-invite", {
    body: { code: normalizeCode(code), username: normalizeUsername(username), password },
  });
  if (error) {
    let reason = "server";
    if (error instanceof FunctionsHttpError) {
      try {
        const body = await error.context.json();
        reason = body?.error ?? reason;
      } catch {
        /* keep "server" */
      }
    }
    throw new Error(reason);
  }
  await signIn(username, password);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function randomCode(len = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}
