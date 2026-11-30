import { createClient } from "npm:@supabase/supabase-js@2.116.0";
import { generatePracticeReply, generateQuickReview, isPracticeHistory } from "./practice.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const respond = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return respond({ error: "Method not allowed." }, 405);

  const token = request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return respond({ error: "Sign in to practice." }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const aiKey = Deno.env.get("GEMINI_API_KEY");
  if (!url || !anonKey || !aiKey) return respond({ error: "Interview Practice has not been configured." }, 503);

  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return respond({ error: "Sign in again to practice." }, 401);

    const body = await request.json().catch(() => null);
    const { applicationId, savedJobId, history, mode = "practice" } = body ?? {};
    const validId = (id: unknown): id is string =>
      typeof id === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
    const isSaved = validId(savedJobId) && applicationId === undefined;
    const isApplied = validId(applicationId) && savedJobId === undefined;
    if ((!isSaved && !isApplied) || (mode !== "practice" && mode !== "quick-review") ||
      (mode === "practice" && !isPracticeHistory(history))) {
      return respond({ error: "Select an eligible job and enter a valid practice answer." }, 400);
    }

    const [profile, selection] = await Promise.all([
      supabase.from("profiles").select("account_type").eq("id", user.id).maybeSingle(),
      isSaved
        ? supabase.from("saved_jobs").select("job_id").eq("job_id", savedJobId).eq("user_id", user.id).maybeSingle()
        : supabase.from("applications").select("job_id").eq("id", applicationId).eq("applicant_id", user.id).maybeSingle(),
    ]);
    if (profile.error || selection.error) return respond({ error: "Couldn't look up your selected job." }, 502);
    if (profile.data?.account_type !== "job-seeker" || !selection.data) {
      return respond({ error: isSaved ? "This job is no longer in your Saved Jobs." : "Choose one of your own job applications." }, 403);
    }

    const { data: job, error: jobError } = await supabase.from("jobs")
      .select("title,company_name,description,requirements,responsibilities")
      .eq("id", selection.data.job_id).maybeSingle();
    if (jobError) return respond({ error: "Couldn't load the job posting." }, 502);
    if (!job) return respond({ error: "This job posting is no longer available for practice." }, 404);

    const { data: allowed, error: quotaError } = await supabase.rpc("claim_interview_practice_request");
    if (quotaError) return respond({ error: "Couldn't start Interview Practice. Try again later." }, 503);
    if (allowed !== true) return respond({ error: "You've reached today's 40-request practice limit. Try again tomorrow (UTC)." }, 429);

    const posting = Object.fromEntries(Object.entries(job).map(([key, value]) =>
      [key, typeof value === "string" ? value.slice(0, 4000) : value]
    ));
    const model = Deno.env.get("GEMINI_MODEL") || "gemini-3.5-flash-lite";
    if (mode === "quick-review") return respond({ questions: await generateQuickReview(posting, aiKey, model) });
    return respond(await generatePracticeReply(posting, history, aiKey, model));
  } catch {
    return respond({ error: "Couldn't generate an interview response. Try again in a moment." }, 502);
  }
});
