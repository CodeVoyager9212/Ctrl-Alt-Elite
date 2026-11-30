
import type { JobRow } from "../../types/database";
import JobCard from "./JobCard";

type JobListProps = {
  jobs: JobRow[];
  selectedJobId: string | null;
  savedJobIds: ReadonlySet<string>;
  savingJobIds: ReadonlySet<string>;
  savedOnly: boolean;
  canSave: boolean;
  onToggleSave: (jobId: string) => void;
  onSelectJob: (job: JobRow) => void;
};

export default function JobList({
  jobs,
  selectedJobId,
  onSelectJob,
  savedJobIds,
  savingJobIds,
  savedOnly,
  canSave,
  onToggleSave,
}: JobListProps) {
  if (jobs.length === 0 && savedOnly) return null;

  if (jobs.length === 0) {
    return (
      <div className="job-list__empty" role="status">
        <h2>No matching jobs</h2>
        <p>
          We couldn't find any jobs matching your search.
          Try changing your search or filters.
        </p>
      </div>
    );
  }

  return (
    <section
      className="job-list"
      aria-label={savedOnly ? "Saved jobs" : "Available job opportunities"}
    >
      <div className="job-list__header">
        <p>
          <strong>{jobs.length}</strong>{" "}
          {jobs.length === 1 ? "job" : "jobs"} {savedOnly ? "saved" : "available"}
        </p>
      </div>

      <div className="job-list__items">
        {jobs.map((job) => (
          <JobCard
            key={job.id}
            job={job}
            isSelected={selectedJobId === job.id}
            onSelect={onSelectJob}
            isSaved={savedJobIds.has(job.id)}
            saveDisabled={!canSave || savingJobIds.has(job.id)}
            onToggleSave={onToggleSave}
          />
        ))}
      </div>
    </section>
  );
}
