import { useEffect, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Link, useOutletContext } from "react-router-dom";
import type { ApplicationOutletContext } from "../components/layout/ApplicationLayout";
import { supabase } from "../lib/supabase";
import {
  ANSWER_LIMIT, QUESTION_COUNT, type PracticeExchange, type PracticeReply, type QuickQuestion,
} from "../../supabase/functions/interview-practice/practice";
import "./ProfilePage.css";
import "./InterviewPracticePage.css";

type JobGroup = "Applied" | "Interviews" | "Saved";
type JobChoice = { id: string; label: string; available: boolean };
const groups: JobGroup[] = ["Applied", "Interviews", "Saved"];
const groupLabels: Record<JobGroup, string> = {
  Applied: "All Applications",
  Interviews: "Interview Stage",
  Saved: "Saved Jobs",
};
type ReviewedAnswer = PracticeExchange & { feedback: NonNullable<PracticeReply["feedback"]> };

export default function InterviewPracticePage() {
  const { user } = useOutletContext<ApplicationOutletContext>();
  const [lists, setLists] = useState<Record<JobGroup, JobChoice[]>>({ Applied: [], Interviews: [], Saved: [] });
  const [group, setGroup] = useState<JobGroup>("Applied");
  const [quickQuestions, setQuickQuestions] = useState<QuickQuestion[]>([]);
  const [pendingMode, setPendingMode] = useState<"practice" | "quick-review">("practice");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [reviewed, setReviewed] = useState<ReviewedAnswer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadApplications() {
      try {
        const [applications, saved] = await Promise.all([
          supabase.from("applications").select("id,job_id,status").eq("applicant_id", user.id)
            .order("applied_at", { ascending: false }),
          supabase.from("saved_jobs").select("job_id").eq("user_id", user.id)
            .order("created_at", { ascending: false }),
        ]);
        if (applications.error || saved.error) throw applications.error ?? saved.error;

        const ids = [...new Set([...applications.data, ...saved.data].map((item) => item.job_id))];
        const postings = ids.length
          ? await supabase.from("jobs").select("id,title,company_name").in("id", ids)
          : { data: [], error: null };
        if (postings.error) throw postings.error;

        const byId = new Map(postings.data.map((job) => [job.id, job]));
        function choice(id: string, jobId: string): JobChoice {
          const job = byId.get(jobId);
          return { id, label: job ? `${job.title} · ${job.company_name}` : "Unavailable posting", available: Boolean(job) };
        }
        if (active) {
          const applied = applications.data.map((app) => choice(app.id, app.job_id));
          setLists({
            Applied: applied,
            Interviews: applications.data.filter((app) => app.status === "Interview").map((app) => choice(app.id, app.job_id)),
            Saved: saved.data.map((item) => choice(item.job_id, item.job_id)),
          });
        }
      } catch {
        if (active) setLoadError("Couldn't load your applications. Reload this page to try again.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadApplications();
    return () => { active = false; };
  }, [user.id]);

  const choices = lists[group];
  const selectedId = choices.find((item) => item.id === applicationId && item.available)?.id
    ?? choices.find((item) => item.available)?.id ?? "";

  async function requestTurn(mode: "practice" | "quick-review" = "practice") {
    if (busy || !selectedId) return;
    const exchange = mode === "practice" && question ? { question, answer: answer.trim() } : null;
    if (exchange && !exchange.answer) return;
    const history = reviewed.map(({ question, answer }) => ({ question, answer }));
    if (exchange) history.push(exchange);
    setBusy(true);
    setPendingMode(mode);
    setError("");
    try {
      const { data, error: requestError } = await supabase.functions.invoke<PracticeReply & { questions?: QuickQuestion[] }>("interview-practice", {
        body: {
          ...(group === "Saved" ? { savedJobId: selectedId } : { applicationId: selectedId }),
          mode,
          ...(mode === "practice" ? { history } : {}),
        },
      });
      if (requestError instanceof FunctionsHttpError) {
        const body = await requestError.context.json().catch(() => null);
        throw new Error(typeof body?.error === "string" ? body.error : "Couldn't continue practice.");
      }
      if (mode === "quick-review") {
        if (requestError || !data?.questions?.length) throw new Error("Couldn't generate quick review. Try again.");
        setQuickQuestions(data.questions);
        return;
      }
      if (requestError || !data || (exchange && !data.feedback) ||
        (history.length < QUESTION_COUNT && !data.question)) {
        throw new Error("Couldn't get an interview response. Try again.");
      }
      if (exchange && data.feedback) {
        const feedback = data.feedback;
        setReviewed((previous) => [...previous, { ...exchange, feedback }]);
      }
      setQuestion(data.question);
      setAnswer("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Couldn't continue practice.");
    } finally {
      setBusy(false);
    }
  }

  function resetPractice() {
    setQuestion(null);
    setReviewed([]);
    setQuickQuestions([]);
    setAnswer("");
    setError("");
  }

  const complete = reviewed.length === QUESTION_COUNT;

  return (
    <main className="profile-main interview-practice">
      <header className="profile-heading">
        <h1>Interview Practice</h1>
        <p>Answer three interview questions and get feedback after each one, or review likely interview questions with sample answers.</p>
      </header>

      {loading && <p role="status">Loading your applications…</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && (
        <div className="interview-practice__groups" role="group" aria-label="Job lists">
          {groups.map((item) => (
            <button key={item} type="button" className={`button button--${group === item ? "primary" : "secondary"}`}
              aria-pressed={group === item} disabled={busy} onClick={() => {
                if (group === item) return;
                setGroup(item);
                setApplicationId("");
                resetPractice();
              }}>
              {groupLabels[item]} ({lists[item].length})
            </button>
          ))}
        </div>
      )}
      {!loading && !loadError && choices.length === 0 && (
        <section className="profile-card">
          <p>{group === "Saved" ? "You haven't saved any jobs yet." :
            group === "Interviews" ? "None of your applications are currently marked Interview." :
            "You haven't applied for any jobs yet."}</p>
          <Link to="/find-jobs">Find Jobs</Link>
        </section>
      )}
      {choices.length > 0 && (
        <section className="profile-card interview-practice__setup">
          <label htmlFor="practice-application">Job posting</label>
          <select id="practice-application" value={selectedId} disabled={busy || !selectedId} onChange={(event) => {
            setApplicationId(event.target.value);
            resetPractice();
          }}>
            {!selectedId && <option value="">No available postings</option>}
            {choices.map(({ id, label, available }) => <option key={id} value={id} disabled={!available}>{label}</option>)}
          </select>
          <p>Google Gemini receives the selected posting and any answers you submit during interactive practice. Avoid including contact details or confidential information. Results clear when you leave this page.</p>
          <div className="interview-practice__groups">
            {!question && !complete && (
              <button type="button" className="button button--primary" disabled={busy || !selectedId} onClick={() => void requestTurn()}>
                Start practice
              </button>
            )}
            <button type="button" className="button button--secondary" disabled={busy || !selectedId} onClick={() => void requestTurn("quick-review")}>
              {quickQuestions.length ? "Generate new quick review" : "Generate quick review"}
            </button>
          </div>
        </section>
      )}
      {quickQuestions.length > 0 && (
        <section className="profile-card interview-practice__review">
          <h2>Quick Review</h2>
          <p>Likely practice questions with sample answers you can adapt to your experience.</p>
          <ol className="interview-practice__questions">
            {quickQuestions.map(({ question, answer }) => (
              <li key={question}><strong>{question}</strong><p>{answer}</p></li>
            ))}
          </ol>
        </section>
      )}

      {reviewed.map(({ question, answer, feedback }, index) => (
        <section className="profile-card interview-practice__review" key={index}>
          <h2>Question {index + 1} feedback</h2>
          <p><strong>{question}</strong></p>
          <details><summary>Your answer</summary><p>{answer}</p></details>
          <dl>
            <dt>What worked</dt><dd>{feedback.strength}</dd>
            <dt>What to improve</dt><dd>{feedback.improvement}</dd>
            <dt>Example structure</dt><dd>{feedback.example}</dd>
          </dl>
        </section>
      ))}

      {question && (
        <form className="profile-card interview-practice__setup" onSubmit={(event) => {
          event.preventDefault();
          void requestTurn();
        }}>
          <h2>Question {reviewed.length + 1} of {QUESTION_COUNT}</h2>
          <p aria-live="polite">{question}</p>
          <label htmlFor="practice-answer">Your answer</label>
          <textarea id="practice-answer" rows={5} maxLength={ANSWER_LIMIT} disabled={busy}
            value={answer} onChange={(event) => setAnswer(event.target.value)} required />
          <button className="button button--primary" disabled={busy || !answer.trim()}>Get feedback</button>
        </form>
      )}
      {busy && <p role="status">{pendingMode === "quick-review" ? "Generating quick review…" : question ? "Reviewing your answer…" : "Preparing your first question…"}</p>}
      {error && <p role="alert">{error}</p>}
      {complete && (
        <section className="profile-card">
          <h2>Practice complete</h2>
          <p>Review the feedback above and rehearse your improved answers.</p>
          <button type="button" className="button button--secondary" disabled={busy} onClick={resetPractice}>Start over</button>
        </section>
      )}
    </main>
  );
}
