// Supabase Edge Function: redeem-invite
// Creates an account from a valid invite code. Called before the user has an
// account, so "Verify JWT" must be OFF for this function.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const USERNAME_RE = /^[\p{L}\p{N}_.\- ]{2,15}$/u;

function normalizeUsername(u: string) {
  return u.trim().replace(/\s+/g, " ");
}

// Must match src/lib/auth.ts
function usernameToEmail(u: string) {
  const bytes = new TextEncoder().encode(normalizeUsername(u).toLowerCase());
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `u${hex}@rotems-posts.app`;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  let body: { code?: string; username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const code = String(body.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const username = normalizeUsername(String(body.username ?? ""));
  const password = String(body.password ?? "");

  if (!code) return json({ error: "invalid_code" }, 400);
  if (!USERNAME_RE.test(username)) return json({ error: "invalid_username" }, 400);
  if (password.length < 6) return json({ error: "weak_password" }, 400);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SERVICE_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  // 1. Check the invite
  const { data: invite } = await admin
    .from("invites")
    .select("token, make_admin, expires_at, used_by")
    .eq("token", code)
    .maybeSingle();

  if (!invite || invite.used_by || new Date(invite.expires_at) < new Date()) {
    return json({ error: "invalid_code" }, 400);
  }

  // 2. Username free?
  const { data: taken } = await admin
    .from("profiles")
    .select("id")
    .ilike("username", username.replace(/[\\%_]/g, "\\$&"))
    .maybeSingle();
  if (taken) return json({ error: "username_taken" }, 409);

  // 3. Create the login
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: usernameToEmail(username),
    password,
    email_confirm: true,
    user_metadata: { username },
  });
  if (createErr || !created.user) {
    const msg = createErr?.message ?? "";
    if (/already/i.test(msg)) return json({ error: "username_taken" }, 409);
    return json({ error: "server", detail: msg }, 500);
  }
  const userId = created.user.id;

  // 4. Profile + mark invite used
  const { error: profErr } = await admin
    .from("profiles")
    .insert({ id: userId, username, is_admin: invite.make_admin });
  if (profErr) {
    await admin.auth.admin.deleteUser(userId);
    const taken = profErr.code === "23505";
    return json({ error: taken ? "username_taken" : "server" }, taken ? 409 : 500);
  }

  await admin
    .from("invites")
    .update({ used_by: userId, used_at: new Date().toISOString() })
    .eq("token", code);

  return json({ ok: true });
});
