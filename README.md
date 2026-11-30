# Ctrl-Alt-Elite
### SOEN 341 - Software Process
### CareerConnect

---

## Team Members

**Full Name, ID:** Philopater Salama (40229661)  
**GitHub Username:** CodeVoyager9212

**Full Name, ID:** Peter Chababi (40283304)  
**GitHub Username:** PChababi

**Full Name, ID:** Alfred Zaid (40287593)  
**GitHub Username:** EngrAlfred

**Full Name, ID:** Arman Soheili (40299968)  
**GitHub Username:** arman-shl

**Full Name, ID:** Anas Lahna (40285401)  
**GitHub Username:** Lahanas

**Full Name, ID:** Omar El Akrae (40252799)  
**GitHub Username:** Omar01-E

---

## Project Description
## Project Description
CareerConnect is a website for finding jobs and tracking applications that helps job seekers manage their job search in one place. Users can create profiles, upload their resumes, search and save jobs, apply for positions, and track their applications through different statuses, including Applied, Under Review, Interview, Offered, and Rejected. Users can also receive notifications and view analytics related to their job applications. Recruiters can post and manage job listings, review applicants, and update application statuses. CareerConnect also includes Generative AI features for resume feedback and job matching suggestions.

---

## Identified Problem
Job seekers often use different websites and tools to search for jobs, manage their resumes, and keep track of their applications. As the number of applications increases, it can become difficult to remember which jobs were applied to, their current status, and what steps need to be taken next. Recruiters also need an organized way to post jobs and manage applicants.

---

## Proposed Solution
CareerConnect provides one platform where job seekers can manage their job search and applications. Users can create a profile, upload their resume, search and save jobs, apply for positions, and track the status of each application. Recruiters can post job opportunities and manage applicants. The platform also includes two Generative AI features to provide resume feedback and suggest relevant job matches.

---

## Proposed Features
### Main Features
- User registration and authentication
- User and recruiter profile management
- Resume upload and management
- Job posting and management
- Job search and filtering
- Job application submission
- Application status tracking
- Application history
- Recruiter dashboard and candidate management
- Notifications and reminders
- Application analytics dashboard
- Saved jobs

### AI-Enhanced Features
- AI-powered resume feedback
- AI-based job matching suggestions

### Team-Proposed Feature
- Mock Interview Practice
---

## Technologies
### Frontend
- **React:** Used to build the user interface and create the different pages and components of the website.
- **TypeScript:** Used to write and organize the frontend code.
- **HTML:** Used for the structure and content of the website.
- **CSS:** Used to style the website and design the user interface.

### Backend
- **Supabase:** Used to manage the backend of the application, including user authentication and application data.
- **SQL:** Used to manage and work with data stored in the database.

### Testing and Quality Assurance
- **Vitest:** Used to create and run unit tests.
- **ESLint:** Used to check code quality and coding standards.
- **Semgrep:** Used to perform static code analysis and identify potential code issues.
- **GitHub Actions:** Used to automate testing, code quality checks, static analysis, and production builds.

### Deployment
- **Vercel:** Used to deploy the CareerConnect website.
---

## Setup Instructions
To run CareerConnect, make sure Git, Node.js, and npm are installed. Clone the repository and open the project folder, then run `npm ci` to install the required dependencies. Create a `.env.local` file and add the Supabase URL and publishable key to connect the application to the backend. The required database setup is included in the Supabase migration file in the repository. Finally, run `npm run dev` and open the local address shown in the terminal to access CareerConnect.

---

## Repository Structure
The CareerConnect repository is organized into the following main directories:
- **`src/`** – Contains the frontend source code, including pages, components, services, and types.
- **`supabase/`** – Contains backend functions and database migrations.
- **`tests/`** – Contains unit tests for the application's functionality.
- **`Docs/`** – Contains sprint documentation, meeting minutes, contribution logs, and AI usage logs.
- **`.github/workflows/`** – Contains GitHub Actions workflows for Continuous Integration.
- **`public/`** – Contains public assets used by the application.

This structure separates application code, testing, documentation, and configuration files to keep the project organized and maintainable.

---

## Repository Link
GitHub Repository: [CareerConnect](https://github.com/CodeVoyager9212/Ctrl-Alt-Elite)
