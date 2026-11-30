
export type ProfileRow = {
  id: string;
  full_name: string;
  account_type: "job-seeker" | "recruiter";
  headline: string;
  education: string;
  experience: string;
  skills: string;
  preferred_job_type:
    | ""
    | "Full-time"
    | "Internship"
    | "Contract"
    | "Part-time";
  preferred_location: string;
  recruiter_position: string | null;
  contact_phone: string | null;
  company_name: string | null;
  company_location: string | null;
  company_website: string | null;
  company_description: string | null;
  created_at: string;
  updated_at: string;
};

type ProfileInsert = {
  id: string;
  full_name?: string;
  account_type?: ProfileRow["account_type"];
  headline?: string;
  education?: string;
  experience?: string;
  skills?: string;
  preferred_job_type?: ProfileRow["preferred_job_type"];
  preferred_location?: string;
  recruiter_position?: string | null;
  contact_phone?: string | null;
  company_name?: string | null;
  company_location?: string | null;
  company_website?: string | null;
  company_description?: string | null;
  created_at?: string;
  updated_at?: string;
};

type ProfileUpdate = Partial<ProfileInsert>;

export type ResumeRow = {
  id: string;
  user_id: string;
  label: string;
  file_name: string;
  file_path: string;
  file_size: number;
  is_primary: boolean;
  created_at: string;
};

type ResumeInsert = {
  id?: string;
  user_id: string;
  label?: string;
  file_name: string;
  file_path: string;
  file_size?: number;
  is_primary?: boolean;
  created_at?: string;
};

type ResumeUpdate = Partial<ResumeInsert>;

export type JobRow = {
  id: string;
  title: string;
  company_name: string;
  location: string;
  work_mode: "Remote" | "Hybrid" | "On-site";
  category: string;
  employment_type:
    | "Full-time"
    | "Part-time"
    | "Contract"
    | "Internship"
    | "Temporary";
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string | null;
  salary_period: "Hourly" | "Monthly" | "Yearly" | null;
  summary: string;
  description: string;
  requirements: string | null;
  responsibilities: string | null;
  recruiter_id: string | null;
  posted_at: string;
  is_active: boolean;
  application_deadline: string | null;
  created_at: string;
};

export type JobInsert = Omit<
  JobRow,
  "id" | "created_at" | "posted_at" | "is_active" | "application_deadline"
> & {
  id?: string;
  created_at?: string;
  posted_at?: string;
  is_active?: boolean;
  application_deadline?: string | null;
};

export type JobUpdate = Partial<JobInsert>;

// ============================================================
// APPLICATIONS
// Matches the existing public.applications table in Supabase.
// ============================================================

export type ApplicationStatus =
  | "Applied"
  | "Under Review"
  | "Interview"
  | "Offered"
  | "Rejected";

export type ApplicationRow = {
  id: string;
  applicant_id: string;
  job_id: string;
  resume_id: string;
  status: ApplicationStatus;
  applied_at: string;
  updated_at: string;
  status_changed_at: string;
};

// Job seekers submit applications using their own user ID,
// a job ID, and one of their uploaded resumes.
// The database automatically generates the remaining values.
export type ApplicationInsert = {
  id?: string;
  applicant_id: string;
  job_id: string;
  resume_id: string;
  status?: "Applied";
  applied_at?: string;
  updated_at?: string;
  status_changed_at?: string;
};

// Recruiters are only allowed to change application status.
// Ownership restrictions are enforced through Supabase RLS.
export type ApplicationUpdate = {
  status?: ApplicationStatus;
};

// ============================================================
// SUPABASE DATABASE TYPES
// ============================================================

export type NotificationRow = {
  id: string;
  recipient_id: string;
  kind: "application_update" | "interview_invitation" | "deadline_reminder" | "new_application";
  job_id: string;
  job_title: string;
  application_status: ApplicationStatus | null;
  deadline: string | null;
  created_at: string;
  read_at: string | null;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: ProfileInsert;
        Update: ProfileUpdate;
        Relationships: [];
      };
      resumes: {
        Row: ResumeRow;
        Insert: ResumeInsert;
        Update: ResumeUpdate;
        Relationships: [];
      };
      saved_jobs: {
        Row: { user_id: string; job_id: string; created_at: string };
        Insert: { user_id: string; job_id: string };
        Update: never;
        Relationships: [{
          foreignKeyName: "saved_jobs_job_id_fkey";
          columns: ["job_id"];
          isOneToOne: false;
          referencedRelation: "jobs";
          referencedColumns: ["id"];
        }];
      };
      jobs: {
        Row: JobRow;
        Insert: JobInsert;
        Update: JobUpdate;
        Relationships: [];
      };
      notifications: {
        Row: NotificationRow;
        Insert: never;
        Update: Pick<NotificationRow, "read_at">;
        Relationships: [];
      };
      applications: {
        Row: ApplicationRow;
        Insert: ApplicationInsert;
        Update: ApplicationUpdate;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      refresh_deadline_reminders: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
  };
};
