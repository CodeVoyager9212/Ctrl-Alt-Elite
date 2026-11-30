
import { useEffect, useMemo, useState } from "react";

import { Link, useOutletContext } from "react-router-dom";
import type { ApplicationOutletContext } from "../components/layout/ApplicationLayout";
import { supabase } from "../lib/supabase";
import { getActiveJobs } from "../services/jobsService";
import type { JobRow } from "../types/database";

import JobList from "../components/jobs/JobList";
import JobDetailsPanel from "../components/jobs/JobDetailsPanel";
import JobSearchFilters from "../components/jobs/JobSearchFilters";
import AiJobMatches from "../components/jobs/AiJobMatches";
import {
  defaultJobFilters,
  type JobFilters,
} from "../components/jobs/jobFilters";

import "./FindJobsPage.css";

type SavedJob = { job_id: string; jobs: JobRow | null };

function isAvailable(job: JobRow | null, today: string): job is JobRow {
  return Boolean(job?.is_active && (!job.application_deadline || job.application_deadline >= today));
}

export default function FindJobsPage({ savedOnly = false }: { savedOnly?: boolean }) {
  const { user } = useOutletContext<ApplicationOutletContext>();
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [savedReady, setSavedReady] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveConfirmation, setSaveConfirmation] = useState<{ message: string } | null>(null);

  useEffect(() => {
    if (!saveConfirmation) return;
    const timer = window.setTimeout(() => setSaveConfirmation(null), 3000);
    return () => window.clearTimeout(timer);
  }, [saveConfirmation]);

  const [savingJobIds, setSavingJobIds] = useState<Set<string>>(new Set());
  const savedJobIds = useMemo(() => new Set(savedJobs.map(({ job_id }) => job_id)), [savedJobs]);

  useEffect(() => {
    let active = true;
    async function loadSavedJobs() {
      const { data, error } = await supabase
        .from("saved_jobs")
        .select("job_id,jobs(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        setSaveError(`Could not load saved jobs. ${error.message}`);
        return;
      }

      setSavedJobs(data ?? []);
      setSavedReady(true);
    }

    void loadSavedJobs();
    return () => { active = false; };
  }, [user.id]);

  async function toggleSavedJob(jobId: string) {
    if (!savedReady || savingJobIds.has(jobId)) return;

    const isSaved = savedJobIds.has(jobId);
    setSavingJobIds((pending) => new Set(pending).add(jobId));
    setSaveError("");
    setSaveConfirmation(null);

    try {
      const result = isSaved
        ? await supabase.from("saved_jobs").delete().eq("user_id", user.id).eq("job_id", jobId)
        : await supabase.from("saved_jobs").insert({ user_id: user.id, job_id: jobId });

      // Another tab may already have saved this job.
      if (result.error && (isSaved || result.error.code !== "23505")) {
        throw new Error(result.error.message);
      }

      setSaveConfirmation({ message: isSaved ? "Removed from Saved Jobs" : "Job saved" });
      setSavedJobs((current) => {
        const remaining = current.filter((saved) => saved.job_id !== jobId);
        if (isSaved) return remaining;
        return [{ job_id: jobId, jobs: jobs.find((job) => job.id === jobId) ?? null }, ...remaining];
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Could not update saved jobs.");
    } finally {
      setSavingJobIds((pending) => {
        const remaining = new Set(pending);
        remaining.delete(jobId);
        return remaining;
      });
    }
  }

  // Jobs retrieved from Supabase
  const [jobs, setJobs] = useState<JobRow[]>([]);

  // Currently selected job
  const [selectedJobId, setSelectedJobId] = useState<string | null>(
    null
  );

  // Search, filtering, and sorting settings
  const [filters, setFilters] = useState<JobFilters>({
    ...defaultJobFilters,
  });

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load jobs from Supabase
  useEffect(() => {
    if (savedOnly) return;
    let cancelled = false;

    async function loadJobs() {
      try {
        setLoading(true);
        setError(null);

        const data = await getActiveJobs();

        if (!cancelled) {
          setJobs(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load jobs."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadJobs();

    return () => {
      cancelled = true;
    };
  }, [savedOnly]);

  // Apply searching, filtering, and sorting
  const filteredJobs = useMemo(() => {
    const keyword = filters.keyword.trim().toLowerCase();
    const location = filters.location.trim().toLowerCase();

    const results = jobs.filter((job) => {
      // Keyword search
      const searchableText = [
        job.title,
        job.company_name,
        job.category,
        job.summary,
        job.description,
        job.requirements ?? "",
        job.responsibilities ?? "",
      ]
        .join(" ")
        .toLowerCase();

      const matchesKeyword =
        !keyword || searchableText.includes(keyword);

      // Location search
      const matchesLocation =
        !location ||
        job.location.toLowerCase().includes(location);

      // Category
      const matchesCategory =
        !filters.category ||
        job.category === filters.category;

      // Work mode
      const matchesWorkMode =
        !filters.workMode ||
        job.work_mode === filters.workMode;

      // Employment type
      const matchesEmploymentType =
        !filters.employmentType ||
        job.employment_type === filters.employmentType;

      return (
        matchesKeyword &&
        matchesLocation &&
        matchesCategory &&
        matchesWorkMode &&
        matchesEmploymentType
      );
    });

    // Sort the filtered results
    results.sort((a, b) => {
      switch (filters.sortBy) {
        case "oldest":
          return (
            new Date(a.posted_at).getTime() -
            new Date(b.posted_at).getTime()
          );

        case "title-asc":
          return a.title.localeCompare(b.title);

        case "title-desc":
          return b.title.localeCompare(a.title);

        case "newest":
        default:
          return (
            new Date(b.posted_at).getTime() -
            new Date(a.posted_at).getTime()
          );
      }
    });

    return results;
  }, [jobs, filters]);

  const today = new Date().toISOString().slice(0, 10);
  const availableSavedJobs = savedJobs.flatMap(({ jobs: job }) => isAvailable(job, today) ? [job] : []);
  const unavailableSavedJobs = savedJobs.filter(({ jobs: job }) => !isAvailable(job, today));
  const displayedJobs = savedOnly ? availableSavedJobs : filteredJobs;
  const detailsJobs = savedOnly ? availableSavedJobs : jobs;

  // Recommendations can open an eligible job even when search filters hide it.
  const selectedJob =
    detailsJobs.find((job) => job.id === selectedJobId) ??
    null;

  function handleSelectJob(job: JobRow) {
    setSelectedJobId(job.id);
  }

  function handleCloseDetails() {
    setSelectedJobId(null);
  }

  return (
    <main className="find-jobs-page" aria-label={savedOnly ? "Saved Jobs" : "Find Jobs"}>
      <div className="find-jobs-page__container">
        {savedOnly ? (
          savedJobs.length === 0 && (
            <header className="find-jobs-page__message">
              <h1>Saved Jobs</h1>
              <Link to="/find-jobs">Find Jobs</Link>
            </header>
          )
        ) : (
          <>
            <AiJobMatches onViewJob={handleSelectJob} />
            <JobSearchFilters filters={filters} onChange={setFilters} jobs={jobs} />
          </>
        )}

        <div role="status" aria-atomic="true">
          {saveConfirmation && <p className="saved-jobs__confirmation">{saveConfirmation.message}</p>}
        </div>

        {saveError && <p className="find-jobs-page__message find-jobs-page__message--error" role="alert">{saveError}</p>}
        {savedOnly && !savedReady && !saveError && <p role="status">Loading saved jobs…</p>}
        {savedOnly && savedReady && savedJobs.length === 0 && (
          <p className="find-jobs-page__message" role="status">No saved jobs yet. Select the heart on a job in Find Jobs to save it.</p>
        )}
        {savedOnly && unavailableSavedJobs.length > 0 && (
          <section className="find-jobs-page__message">
            <h2>Unavailable postings</h2>
            <ul className="saved-jobs__unavailable">
              {unavailableSavedJobs.map(({ job_id, jobs: job }) => (
                <li key={job_id}>
                  <span>{job?.title ?? "Unavailable posting"}</span>
                  <button type="button" className="job-card__button" disabled={savingJobIds.has(job_id)} onClick={() => void toggleSavedJob(job_id)}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Loading state */}
        {!savedOnly && loading && (
          <div
            className="find-jobs-page__message"
            role="status"
          >
            <p>Loading available jobs...</p>
          </div>
        )}

        {/* Error state */}
        {!savedOnly && !loading && error && (
          <div
            className="find-jobs-page__message find-jobs-page__message--error"
            role="alert"
          >
            <h2>Unable to load jobs</h2>
            <p>{error}</p>
          </div>
        )}

        {/* Job results and detail panel */}
        {(savedOnly ? availableSavedJobs.length > 0 : !loading && !error) && (
          <div className="find-jobs-page__layout">
            <JobList
              jobs={displayedJobs}
              savedOnly={savedOnly}
              savedJobIds={savedJobIds}
              savingJobIds={savingJobIds}
              canSave={savedReady}
              onToggleSave={(jobId) => void toggleSavedJob(jobId)}
              selectedJobId={selectedJob?.id ?? null}
              onSelectJob={handleSelectJob}
            />

            <JobDetailsPanel
              job={selectedJob}
              onClose={handleCloseDetails}
            />
          </div>
        )}
      </div>
    </main>
  );
}
