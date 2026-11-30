import type { JobRow } from "../../types/database";

type JobCardProps = {
  job: JobRow;
  isSelected: boolean;
  isSaved: boolean;
  saveDisabled: boolean;
  onToggleSave: (jobId: string) => void;
  onSelect: (job: JobRow) => void;
};

function formatSalary(job: JobRow): string {
  if (job.salary_min === null && job.salary_max === null) {
    return "Salary not specified";
  }

  const formatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: job.salary_currency ?? "CAD",
    maximumFractionDigits: 0,
  });

  const min =
    job.salary_min !== null
      ? formatter.format(job.salary_min)
      : null;

  const max =
    job.salary_max !== null
      ? formatter.format(job.salary_max)
      : null;

  const range =
    min && max ? `${min} – ${max}` : min ?? max;

  const period =
    job.salary_period === "Hourly"
      ? "/hour"
      : job.salary_period === "Monthly"
        ? "/month"
        : job.salary_period === "Yearly"
          ? "/year"
          : "";

  return `${range}${period}`;
}

export default function JobCard({
  job,
  isSelected,
  onSelect,
  isSaved,
  saveDisabled,
  onToggleSave,
}: JobCardProps) {
  return (
    <article
      className={`job-card ${isSelected ? "job-card--selected" : ""}`}
    >
      <div className="job-card__header">
        <span className="job-card__company">
          {job.company_name}
        </span>

        <span className="job-card__date">
          {new Date(job.posted_at).toLocaleDateString("en-CA", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        <button
          type="button"
          className="job-card__heart"
          aria-label={`Save ${job.title}`}
          title={isSaved ? "Remove from Saved Jobs" : "Save job"}
          aria-pressed={isSaved}
          disabled={saveDisabled}
          onClick={() => onToggleSave(job.id)}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path
              d="M20.8 8.5c0 4.4-8.8 9.5-8.8 9.5S3.2 12.9 3.2 8.5a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z"
              fill={isSaved ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <h2 className="job-card__title">{job.title}</h2>

      <div className="job-card__metadata">
        <span>{job.location}</span>
        <span>{job.work_mode}</span>
        <span>{job.employment_type}</span>
      </div>

      <p className="job-card__summary">{job.summary}</p>

      <div className="job-card__footer">
        <strong>{formatSalary(job)}</strong>

        <button
          type="button"
          className="job-card__button"
          onClick={() => onSelect(job)}
          aria-pressed={isSelected}
        >
          {isSelected ? "Viewing details" : "View details"}
        </button>
      </div>
    </article>
  );
}
