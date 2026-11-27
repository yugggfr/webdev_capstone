# Project Report: LearnHub LMS (Project B)

> **Course / Track:** B.Tech CSE — Full Stack Development (FSD)  
> **Submitted By:** Yug Verma  
> **Section:** Sec A  
> **Roll No:** 2501350004  
> **Project Title:** LearnHub — Full-Stack Learning Management System (LMS)  
> **Date:** November 27, 2026  

---

## 1. Executive Summary

**LearnHub LMS** is a full-stack, role-based Learning Management System built using the **MERN-style JavaScript stack** (MongoDB, Express.js, React, and Node.js) with **Vite** for frontend tooling. The platform supports three distinct user roles—**Student**, **Instructor**, and **Admin**—covering the complete lifecycle of online education: course authoring, modular curriculum design, administrative moderation, student enrollment, lesson progress tracking, server-graded assessments, and instructor analytics.

Rather than relying on heavy third-party UI kits or abstraction layers, the project implements clean, modular custom solutions across the stack, including custom CORS handling, JWT-based authentication middleware, resource-ownership authorization, server-side quiz grading, MongoDB aggregation pipelines for analytics, React Context state management, and a custom CSS design system.

---

## 2. Objectives

- Build a secure, RESTful backend API with **stateless JWT authentication** and **role-based access control (RBAC)**.
- Design a scalable **hybrid MongoDB schema** combining embedded subdocuments (course modules, quiz questions, attempt answers) with referenced collections (users, courses, lessons, enrollments, quizzes, attempts).
- Implement an **administrative moderation workflow** (`draft` → `pending` → `approved` / `blocked`) ensuring quality control before courses become visible to students.
- Provide an interactive **Course Player** with per-module and overall progress calculation, lesson completion toggling, and multi-format lesson support (`text`, `video`, `link`).
- Enforce **server-side quiz grading** with attempt limits, answer snapshots, score breakdowns, and protection against answer leakage to students.
- Deliver **real-time instructor analytics** powered by MongoDB aggregation pipelines (`$lookup`, `$group`, `$bucket`, `$project`).

---

## 3. Complete Technology Stack & Tools Used

Every package, runtime, API, and architectural tool used in the project is documented below based on the project manifests (`backend/package.json`, `frontend/package.json`) and lockfiles.

### 3.1 Runtime & Languages

| Category | Technology / Standard | Version / Details | Usage in Project |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | `v24.21.0` | Backend JavaScript runtime; native `--watch` mode for development |
| **Module System** | ECMAScript Modules (ESM) | `"type": "module"` | Used across both backend and frontend (`import`/`export`) |
| **Languages** | JavaScript (ES6+), JSX, HTML5, CSS3 | Standard Web Technologies | Application logic, React components, entry markup, and styling |

### 3.2 Backend Dependencies (`learnhub/backend`)

| Package | Declared Range | Resolved Version | Purpose |
| :--- | :--- | :--- | :--- |
| `express` | `^5.1.0` | `5.3.0` | HTTP server, modular routing, JSON body parsing (`express.json()`), and error middleware |
| `mongoose` | `^8.19.2` | `8.24.11` | MongoDB ODM, schema validation, indexing, `.populate()`, and aggregation pipelines |
| `bcrypt` | `^6.0.0` | `6.0.0` | Password hashing and verification using configurable salt rounds (`BCRYPT_SALT_ROUNDS`) |
| `jsonwebtoken` | `^9.0.2` | `9.0.3` | Signing and verifying Bearer JWT tokens (`JWT_SECRET`, `JWT_EXPIRES_IN`) |
| `dotenv` | `^17.2.3` | `17.4.2` | Loading environment variables from `backend/.env` |

### 3.3 Frontend Dependencies (`learnhub/frontend`)

| Package | Declared Range | Resolved Version | Purpose |
| :--- | :--- | :--- | :--- |
| `react` | `^19.0.0` | `19.3.1` | Component-based UI rendering, hooks (`useState`, `useEffect`, `useCallback`, `useContext`) |
| `react-dom` | `^19.0.0` | `19.3.1` | DOM mounting (`createRoot`) and `StrictMode` wrapper |
| `react-router-dom` | `^7.5.0` | `7.18.7` | Declarative SPA routing (`BrowserRouter`, `Routes`, `Route`, `Navigate`, `Outlet`, `NavLink`) |
| `vite` *(devDependency)* | `^6.2.0` | `6.4.6` | Fast HMR dev server, `esbuild` JSX automatic transform, and production bundle builder (`dist/`) |

### 3.4 Custom Built-In Utilities & Browser APIs (Zero Extra Bloat)

Instead of adding unnecessary external libraries, the project uses lightweight custom implementations and native browser/platform APIs:
- **HTTP Client (`frontend/src/api/http.js`)**: Custom wrapper around the native browser `fetch` API with automatic `Bearer` token injection, JSON serialization, and standardized error throwing.
- **Client Storage**: Browser `localStorage` under key `learnhub_token` for persistent session restoration via `GET /api/auth/me`.
- **State Management**: React Context API (`AuthContext.jsx` and `CourseContext.jsx`) instead of Redux or Zustand.
- **Styling (`frontend/src/index.css`)**: 1,124 lines of pure CSS with `:root` CSS custom properties (`--bg`, `--surface`, `--primary`, `--secondary`, `--danger`, `--success`, `--warning`, `--radius`, `--shadow`), CSS Grid/Flexbox layouts, sticky header, progress bars, and horizontal bar charts—without Tailwind CSS or third-party component kits.
- **Backend CORS (`cors.js`)**: Custom middleware configuring `Access-Control-Allow-Origin`, `Access-Control-Allow-Methods`, `Access-Control-Allow-Headers`, and `OPTIONS` preflight `204` responses.
- **Async Error Wrapper (`asyncHandler.js`)**: Lightweight promise wrapper replacing third-party async wrappers.

---

## 4. System Architecture

LearnHub follows a decoupled **Client–Server REST Architecture** where the React SPA communicates over HTTP/JSON with the Express API, which persists and aggregates data in MongoDB.

```mermaid
flowchart LR
    User["User Browser (Student / Instructor / Admin)"]
    SPA["React 19 + Vite SPA (react-router-dom, Context API, fetch)"]
    API["Express 5 REST API (CORS, JSON Parser, Error Handler)"]
    MW["Middleware Pipeline (auth, roles, courseOwnership)"]
    CTRL["Controllers & Utils (gradeQuiz, calculateProgress)"]
    DB[("MongoDB Database (Mongoose 8 ODM)")]

    User -->|"Interacts with UI"| SPA
    SPA -->|"HTTP + JSON + Bearer JWT"| API
    API --> MW
    MW --> CTRL
    CTRL -->|"Queries & Aggregations"| DB
```

### 4.1 Directory Structure

```text
learnhub/
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js                 # Express app setup, middleware, and route mounting
│       ├── server.js              # DB connection, initial admin seeding, HTTP listener
│       ├── config/
│       │   └── db.js              # Mongoose connection helper
│       ├── models/                # 6 Mongoose schemas (User, Course, Lesson, Enrollment, Quiz, Attempt)
│       ├── middleware/            # auth.js, cors.js, roles.js, courseOwnership.js, errorHandler.js
│       ├── controllers/           # 10 domain controllers
│       ├── routes/                # 10 modular Express routers
│       └── utils/                 # asyncHandler.js, calculateProgress.js, gradeQuiz.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── dist/                      # Production Vite build output
    └── src/
        ├── main.jsx               # React root entry
        ├── App.jsx                # Route definitions & role-based ProtectedRoute guards
        ├── index.css              # Design system tokens & responsive styles (1,124 lines)
        ├── api/
        │   └── http.js            # Native fetch HTTP client with JWT header injection
        ├── context/
        │   ├── AuthContext.jsx    # Auth state, login, register, logout, session restore
        │   └── CourseContext.jsx  # Course catalog, filters, pagination, enrollments
        ├── components/            # 13 reusable UI components
        └── pages/                 # 14 page views across Public, Student, Instructor, and Admin portals
```

---

## 5. Database Design & Data Modeling

LearnHub uses **MongoDB** via **Mongoose** with an intentional **Embedded vs. Referenced** strategy optimized for query performance and document size control.

```mermaid
erDiagram
    USER ||--o{ COURSE : "instructs"
    USER ||--o{ ENROLLMENT : "enrolls"
    USER ||--o{ ATTEMPT : "submits"
    COURSE ||--o{ MODULE_EMBEDDED : "embeds"
    MODULE_EMBEDDED ||--o{ LESSON : "references"
    COURSE ||--o{ LESSON : "owns"
    COURSE ||--o{ ENROLLMENT : "tracks"
    COURSE ||--o{ QUIZ : "contains"
    QUIZ ||--o{ QUESTION_EMBEDDED : "embeds"
    QUIZ ||--o{ ATTEMPT : "records"
    ATTEMPT ||--o{ ANSWER_EMBEDDED : "embeds"
```

### 5.1 Collections & Modeling Decisions

1. **`User` (`models/User.js`)**
   - Fields: `name`, `email` (unique, lowercase, trimmed), `password` (`select: false`, bcrypt-hashed), `role` (`admin` | `instructor` | `student`, default `student`), `isActive` (Boolean, default `true`), `timestamps`.
2. **`Course` (`models/Course.js`) — Embedded `moduleSchema`**
   - Fields: `title`, `description`, `category`, `level` (`beginner` | `intermediate` | `advanced`), `thumbnailUrl`, `instructor` (ref `User`), `status` (`draft` | `pending` | `approved` | `blocked`), `blockedReason`, `modules` (array of `{ title, order, lessons: [ObjectId ref Lesson] }`), `timestamps`.
   - **Indexes**: `title`, `category`, `status`, `instructor`.
   - **Why Embedded Modules**: Modules are lightweight structural subdocuments always fetched with the course outline and have no lifecycle outside their parent course.
3. **`Lesson` (`models/Lesson.js`) — Referenced Collection**
   - Fields: `course` (ref `Course`), `moduleId` (`ObjectId`), `title`, `contentType` (`text` | `video` | `link`), `content`, `durationMinutes` (min `0`), `order`, `timestamps`.
   - **Why Referenced Lessons**: Lessons can hold lengthy text content and are loaded individually inside the course player (`GET /api/lessons/:id`), preventing `Course` document bloat and enabling direct progress tracking.
4. **`Enrollment` (`models/Enrollment.js`)**
   - Fields: `student` (ref `User`), `course` (ref `Course`), `completedLessons` (array of `ObjectId` refs to `Lesson`), `progressPercentage` (`0–100`), `completedAt` (Date or `null`), `enrolledAt`.
   - **Compound Unique Index**: `{ student: 1, course: 1 }` prevents duplicate enrollments at the database level.
5. **`Quiz` (`models/Quiz.js`) — Embedded `questionSchema`**
   - Fields: `course` (ref `Course`), `moduleId` (optional `ObjectId`), `title`, `passPercentage` (default from `DEFAULT_PASS_PERCENTAGE` or `70`), `maxAttempts` (default `3`, `0` = unlimited), `questions` (`text`, `options` with minimum 2 options validator, `correctOptionIndex`, `points` min `1`), `timestamps`.
6. **`Attempt` (`models/Attempt.js`) — Embedded `answerSchema`**
   - Fields: `quiz` (ref `Quiz`), `course` (ref `Course`), `student` (ref `User`), `answers` (`questionId`, `selectedOptionIndex`, `isCorrect`, `pointsAwarded`), `score`, `totalPoints`, `percentage`, `passed`, `attemptNumber`, `submittedAt`.
   - **Compound Index**: `{ student: 1, quiz: 1 }`.

---

## 6. Course Lifecycle & Role-Based Access Control (RBAC)

### 6.1 Course Moderation Workflow

```mermaid
stateDiagram-v2
    [*] --> draft: "Instructor creates course"
    draft --> pending: "Instructor submits (requires >=1 module & >=1 lesson)"
    pending --> approved: "Admin approves course"
    pending --> blocked: "Admin blocks with reason"
    approved --> blocked: "Admin blocks for policy violation"
    blocked --> approved: "Admin re-approves & clears blockedReason"
```

### 6.2 Role Permissions Matrix

| Capability | Student | Instructor | Admin |
| :--- | :---: | :---: | :---: |
| Register publicly (`POST /api/auth/register`) | Yes | Yes | Seeded / Admin-created |
| Browse approved courses | Yes | Yes (+ own courses of any status) | Yes (all statuses) |
| Enroll, view full lesson content, track progress | Yes | No | No |
| Attempt quizzes & view own attempt history | Yes | No | No |
| Create/edit/submit own courses, modules, lessons, quizzes | No | Yes (own courses; rejected if `blocked`) | Read / Moderate only |
| View instructor analytics & student quiz attempts | No | Yes (own courses only) | Read quiz attempts |
| Approve or block courses (`blockedReason`) | No | No | Yes |
| Delete courses (only if zero enrollments exist) | No | Yes (own courses) | Yes |
| Manage users (list, create, edit, activate/deactivate) | No | No | Yes |

---

## 7. Security & Middleware Architecture

1. **Password Security**: Passwords must be at least 6 characters, are hashed with `bcrypt` (`BCRYPT_SALT_ROUNDS`), and `User.password` uses `select: false` so hashes are never returned in standard queries.
2. **JWT Authentication (`middleware/auth.js`)**: Extracts `Bearer <token>`, verifies signature with `JWT_SECRET`, fetches the user from MongoDB, and rejects deactivated accounts (`isActive: false`) with HTTP `403`.
3. **Role Enforcement (`middleware/roles.js`)**: Higher-order middleware (`roles(...allowedRoles)`) returning `403` if the authenticated user's role is unauthorized.
4. **Course Ownership Verification (`middleware/courseOwnership.js`)**: Validates `ObjectId` format, resolves the parent `Course` from a course, lesson, or quiz ID, enforces ownership for instructors, and restricts admins to `GET` (or `DELETE` when `allowAdminDelete: true`).
5. **Content & Answer Protection**:
   - Unenrolled students viewing `GET /api/courses/:id` receive curriculum metadata only—lesson `content` is stripped.
   - Students fetching quizzes (`GET /api/courses/:id/quizzes`, `GET /api/quizzes/:id`) have `correctOptionIndex` stripped via `stripCorrectAnswers()`.
   - Grading runs strictly server-side in `utils/gradeQuiz.js`.
6. **Centralized Error Handling (`middleware/errorHandler.js`)**: Maps Mongoose `CastError` (`400`), duplicate key `11000` (`409`), `ValidationError` (`400`), and `JsonWebTokenError` / `TokenExpiredError` (`401`) into clean JSON error messages.
7. **Self-Protection for Admins**: Admins cannot demote their own role or deactivate their own account (`userController.js`).

---

## 8. REST API Endpoints Summary

All routes are mounted in `backend/src/app.js` under `/api` (plus a health check at `GET /api/health`):

| Domain | Router File | Endpoints Implemented |
| :--- | :--- | :--- |
| **Health** | `app.js` | `GET /api/health` |
| **Auth** | `authRoutes.js` | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| **Users (Admin)** | `userRoutes.js` | `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `PATCH /api/users/:id/status` |
| **Courses** | `courseRoutes.js` | `GET /api/courses` (search, category, level, status, pagination), `GET /api/courses/mine`, `GET /api/courses/:id`, `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id`, `PATCH /api/courses/:id/submit` |
| **Modules** | `moduleRoutes.js` | `POST /api/courses/:id/modules`, `PUT /api/courses/:id/modules/:moduleId`, `DELETE /api/courses/:id/modules/:moduleId` (with cascading lesson & enrollment progress sync) |
| **Lessons** | `lessonRoutes.js` | `POST /api/courses/:id/modules/:moduleId/lessons`, `GET /api/lessons/:id`, `PUT /api/lessons/:id`, `DELETE /api/lessons/:id` (recalculates enrollments on add/delete) |
| **Enrollments & Progress** | `enrollmentRoutes.js` | `POST /api/enrollments`, `GET /api/enrollments/mine`, `POST /api/enrollments/:courseId/lessons/:lessonId/complete`, `DELETE /api/enrollments/:courseId/lessons/:lessonId/complete`, `GET /api/enrollments/:courseId/progress` |
| **Quizzes** | `quizRoutes.js` | `POST /api/courses/:id/quizzes`, `GET /api/courses/:id/quizzes`, `GET /api/quizzes/:id`, `PUT /api/quizzes/:id`, `DELETE /api/quizzes/:id` |
| **Quiz Attempts** | `attemptRoutes.js` | `GET /api/attempts/mine`, `POST /api/quizzes/:id/attempts`, `GET /api/quizzes/:id/attempts/mine`, `GET /api/quizzes/:id/attempts` (paginated) |
| **Instructor Analytics** | `analyticsRoutes.js` | `GET /api/analytics/instructor/summary`, `GET /api/analytics/instructor/enrollments-per-course`, `GET /api/analytics/instructor/quiz-scores`, `GET /api/analytics/instructor/course/:id/progress` |
| **Admin Moderation** | `adminRoutes.js` | `GET /api/admin/courses`, `PATCH /api/admin/courses/:id/approve`, `PATCH /api/admin/courses/:id/block`, `GET /api/admin/summary` |

---

## 9. Frontend Architecture, Pages & Components

### 9.1 Pages (`frontend/src/pages/` — 14 Pages)

- **Public & Shared**:
  - `Login.jsx` (`/login`) & `Register.jsx` (`/register`) — Authentication forms with role-based redirect (`getHomeRouteForRole`).
  - `Courses.jsx` (`/courses`) — Debounced (`350ms`) search, category filter, level selector, admin status filter, and paginated course grid.
  - `CourseDetail.jsx` (`/courses/:id`) — Curriculum preview, instructor info, and student enrollment trigger.
  - `NotFound.jsx` (`*`) — Fallback 404 page.
- **Student Portal** (`/student`, `/learn/:courseId`, `/quizzes/:quizId/attempt`):
  - `StudentDashboard.jsx` — Enrolled courses with progress bars (`Resume` / `Start Learning`) and recent quiz attempts table.
  - `Learn.jsx` — Interactive split-pane course player with module/lesson sidebar, `✓`/`○` completion ticks, `text`/`video`/`link` content rendering, `Previous`/`Next` lesson navigation, and quiz links.
  - `QuizAttempt.jsx` — Quiz runner showing remaining attempts, instant server-graded score/pass badge, question-by-question breakdown, and past attempt history.
- **Instructor Portal** (`/instructor`, `/instructor/courses/new`, `/instructor/courses/:id`, `/instructor/analytics`):
  - `InstructorDashboard.jsx` — Overview of instructor's courses, status badges, and quick management links.
  - `CreateCourse.jsx` — Draft course creation form.
  - `ManageCourse.jsx` — Full course studio: edit metadata, manage modules & lessons, build/edit quizzes, submit draft for approval, and inspect paginated student quiz attempts.
  - `InstructorAnalytics.jsx` — Summary KPI cards, CSS horizontal bar chart for enrollments & completion rates, quiz scores & pass-rate tables, and per-course student progress distribution buckets (`0-25%`, `26-50%`, `51-75%`, `76-99%`, `100%`).
- **Admin Portal** (`/admin`, `/admin/courses`, `/admin/users`):
  - `AdminDashboard.jsx` — Platform totals (`totalUsers`, `totalCourses`, `totalEnrollments`, `totalAttempts`), user role breakdown, and course status breakdown.
  - `AdminCourses.jsx` — Debounced moderation queue with `Approve` and `Block (with reason)` actions.
  - `ManageUsers.jsx` — Searchable, role-filterable, paginated user directory with create/edit user forms and activate/deactivate toggles.

### 9.2 Reusable Components (`frontend/src/components/` — 13 Components)

| Component | Purpose |
| :--- | :--- |
| `Navbar.jsx` | Sticky role-aware navigation bar with brand mark, active route links, user role pill, and logout |
| `ProtectedRoute.jsx` | Route guard checking authentication loading state and `allowedRoles` |
| `CourseCard.jsx` | Course preview card with thumbnail/placeholder, category & level pills, optional status badge |
| `CourseForm.jsx` | Reusable form for creating and editing course details |
| `ModuleEditor.jsx` | Nested module and lesson CRUD manager inside `ManageCourse` |
| `LessonForm.jsx` | Form for `text`, `video`, and `link` lessons with duration and ordering |
| `QuizForm.jsx` | Dynamic multi-question quiz builder with pass percentage, max attempts, options, and points |
| `QuizPlayer.jsx` | Interactive radio-button quiz form validating that all questions are answered before submission |
| `ProgressBar.jsx` | Accessible `role="progressbar"` indicator clamped between `0%` and `100%` |
| `DataTable.jsx` | Generic column-configurable responsive table with custom cell renderers |
| `Pagination.jsx` | Page number + Previous/Next pagination controls |
| `SearchBar.jsx` | Controlled search input with optional `Clear` button |
| `StatusBadge.jsx` | Color-coded status pill (`draft`, `pending`, `approved`, `blocked`) |

---

## 10. Environment Configuration & Startup Flow

### 10.1 Backend Environment (`backend/.env.example`)
- `PORT=5000`
- `MONGO_URI=mongodb://127.0.0.1:27017/learnhub`
- `JWT_SECRET=replace_with_a_strong_secret_key`
- `JWT_EXPIRES_IN=7d`
- `BCRYPT_SALT_ROUNDS=10`
- `ADMIN_EMAIL=admin@learnhub.local`
- `ADMIN_PASSWORD=AdminPassword123!`
- `DEFAULT_PASS_PERCENTAGE=70`
- `CORS_ORIGIN=http://localhost:5173`

### 10.2 Frontend Environment (`frontend/.env.example`)
- `VITE_API_URL=http://localhost:5000/api`

### 10.3 Automatic Startup Seeding (`backend/src/server.js`)
On startup, `startServer()` connects to MongoDB via `connectDB()`, checks `User.exists({ role: 'admin' })`, and automatically hashes `ADMIN_PASSWORD` with `bcrypt` to seed an initial **Platform Admin** account if none exists before binding Express on `PORT`.

---

## 11. Conclusion & Future Scope

**LearnHub LMS** demonstrates a complete, production-structured full-stack web application built with **Node.js, Express 5, Mongoose 8, MongoDB, React 19, React Router 7, and Vite 6**. Every core LMS capability—multi-role authentication, hybrid data modeling, administrative moderation, real-time progress recalculation, server-side quiz grading, and aggregation-driven analytics—is implemented cleanly with clear separation of concerns.

**Potential Future Enhancements:**
- Automated backend/frontend test suites (e.g., Jest/Supertest and Vitest/React Testing Library).
- Rich media uploads (cloud object storage for thumbnails and video lessons) and downloadable course completion certificates.
- Discussion threads / Q&A per lesson and email notifications for course approvals/blocks.
