// Supabase Edge Function: cleanup-stories
// Deletes expired stories and their photo files. The app calls this at most
// once a day from any logged-in member. Keep "Verify JWT" ON.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SERVICE_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const { data: expired, error } = await admin
    .from("posts")
    .select("id, image_path, thumb_path")
    .eq("kind", "story")
    .lt("expires_at", new Date().toISOString())
    .limit(500);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  let removed = 0;
  if (expired && expired.length) {
    const files = expired.flatMap((p) => [p.image_path, p.thumb_path]);
    await admin.storage.from("photos").remove(files);
    await admin.from("posts").delete().in("id", expired.map((p) => p.id));
    removed = expired.length;
  }

  return new Response(JSON.stringify({ removed }), {
    headers: { ...cors, "Content-Type": "application/json" },
  });
});
