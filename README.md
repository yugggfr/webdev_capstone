# LearnHub LMS

LearnHub is a full-stack Learning Management System built with Node.js, Express, Mongoose, and React (Vite).

## Project Structure

- `backend/` — Express + Mongoose REST API (ES modules)
- `frontend/` — React + React Router + Context API SPA styled with plain CSS

## Setup & Running

### 1. Backend

```bash
cd learnhub/backend
cp .env.example .env
npm install
npm run dev
```

On startup, the backend connects to MongoDB and seeds an initial `admin` user from `ADMIN_EMAIL` and `ADMIN_PASSWORD` if no admin account exists.

### 2. Frontend

```bash
cd learnhub/frontend
cp .env.example .env
npm install
npm run dev
```

To create a production bundle:

```bash
npm run build
```

## Deployment

LearnHub supports two deployment modes:

### Option A: Split Deployment (Recommended — Frontend on Vercel + Backend on Render)
1. **MongoDB Atlas**: Create a free cluster on MongoDB Atlas and copy your `MONGO_URI`.
2. **Backend on Render**:
   - Create a New Web Service (or use `render.yaml` Blueprint) pointing to your GitHub repo.
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_ENV=production`, `SERVE_FRONTEND=false`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `BCRYPT_SALT_ROUNDS=10`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEFAULT_PASS_PERCENTAGE=70`, `CORS_ORIGIN=https://<your-vercel-app>.vercel.app` (or `*` initially).
3. **Frontend on Vercel**:
   - Import the GitHub repo in Vercel.
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite` (`npm run build`, output `dist`)
   - **Environment Variable**: `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - SPA routing is pre-configured via `frontend/vercel.json`.

### Option B: Single-Service Full-Stack Deployment (Render / Railway / Docker)
Express serves the built React `frontend/dist` bundle automatically when `NODE_ENV=production` and `SERVE_FRONTEND=true`:
- **Build Command**: `npm run install:all && npm run build`
- **Start Command**: `npm start`
- **Docker**: `docker build -t learnhub . && docker run -p 5000:5000 --env-file backend/.env learnhub`

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
| --- | --- |
| `PORT` | HTTP server port (default `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key used to sign JWT tokens |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `BCRYPT_SALT_ROUNDS` | Salt rounds for password hashing (e.g. `10`) |
| `ADMIN_EMAIL` | Seed admin email |
| `ADMIN_PASSWORD` | Seed admin password |
| `DEFAULT_PASS_PERCENTAGE` | Default quiz passing percentage (e.g. `70`) |
| `CORS_ORIGIN` | Allowed frontend origin (default `*`) |

### Frontend (`frontend/.env`)

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL for the backend API (e.g. `http://localhost:5000/api`) |

## Embedded vs Referenced Data Modeling

- **Course -> Modules (Embedded)**: Course modules (`title`, `order`, `lessons`) are small subdocuments that are always loaded together with the course and have no lifecycle outside their parent course. Embedding them keeps course outline queries fast and atomic.
- **Course/Module -> Lessons (Referenced)**: Lesson documents can hold lengthy text content and are loaded individually in the course player. Storing lessons in their own collection and referencing their `ObjectId` inside each embedded module avoids bloating the `Course` document and supports direct lesson queries (`GET /api/lessons/:id`) and progress tracking.
- **Quiz -> Questions (Embedded) & Attempt -> Answers (Embedded)**: Questions belong strictly to a quiz and answers belong strictly to an attempt snapshot, so embedding preserves exact quiz/attempt structure and simplifies grading.

## Role Permissions

| Capability | Student | Instructor | Admin |
| --- | --- | --- | --- |
| Browse approved courses | Yes | Yes (+ own drafts/pending/blocked) | Yes (all statuses) |
| Enrol, learn lessons, mark complete | Yes | No | No |
| Take quizzes & view own attempts | Yes | No | No |
| Create/edit/submit own courses, modules, lessons, quizzes | No | Yes (own courses only) | Read/moderate only |
| View instructor analytics | No | Yes (own courses only) | No |
| Approve or block courses | No | No | Yes |
| Delete courses without enrollments | No | Yes (own courses) | Yes |
| Manage users & platform summary | No | No | Yes |

## API Endpoints

### Auth
- `POST /api/auth/register` — Public registration (`student` or `instructor`)
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user

### Courses, Modules & Lessons
- `GET /api/courses` — Paginated, filterable course catalog (`search`, `category`, `level`, `status`, `page`, `limit`)
- `GET /api/courses/mine` — Instructor's own courses
- `GET /api/courses/:id` — Course details and curriculum (lesson content hidden for unenrolled students)
- `POST /api/courses` — Create draft course (instructor)
- `PUT /api/courses/:id` — Update course details (owner; blocked courses rejected)
- `DELETE /api/courses/:id` — Delete course if no enrollments exist (owner/admin)
- `PATCH /api/courses/:id/submit` — Submit draft for approval (owner; requires >= 1 module with >= 1 lesson)
- `POST /api/courses/:id/modules` — Add module (owner)
- `PUT /api/courses/:id/modules/:moduleId` — Update/reorder module (owner)
- `DELETE /api/courses/:id/modules/:moduleId` — Delete module and its lessons (owner)
- `POST /api/courses/:id/modules/:moduleId/lessons` — Create lesson and attach to module (owner)
- `GET /api/lessons/:id` — Fetch single lesson (owner, admin, or enrolled student)
- `PUT /api/lessons/:id` — Update/reorder lesson (owner)
- `DELETE /api/lessons/:id` — Delete lesson, remove from module & enrollments, recalculate progress (owner)

### Enrollments & Progress
- `POST /api/enrollments` — Enrol in an approved course (student)
- `GET /api/enrollments/mine` — Student's enrollments with progress
- `POST /api/enrollments/:courseId/lessons/:lessonId/complete` — Mark lesson complete and recalculate progress
- `DELETE /api/enrollments/:courseId/lessons/:lessonId/complete` — Unmark lesson completion and recalculate progress
- `GET /api/enrollments/:courseId/progress` — Per-module and overall progress plus next lesson

### Quizzes & Attempts
- `POST /api/courses/:id/quizzes` — Create quiz (owner)
- `GET /api/courses/:id/quizzes` — List course quizzes (correct answers stripped for students)
- `GET /api/quizzes/:id` — Get single quiz (correct answers stripped for students)
- `PUT /api/quizzes/:id` — Update quiz (owner)
- `DELETE /api/quizzes/:id` — Delete quiz and attempts (owner)
- `POST /api/quizzes/:id/attempts` — Submit quiz answers and grade server-side (student)
- `GET /api/quizzes/:id/attempts/mine` — Student's attempts for a quiz
- `GET /api/attempts/mine` — All attempts for current student
- `GET /api/quizzes/:id/attempts` — Paginated attempts for a quiz (owner/admin)

### Instructor Analytics
- `GET /api/analytics/instructor/summary` — Instructor summary metrics
- `GET /api/analytics/instructor/enrollments-per-course` — Enrollments and completion rates per course
- `GET /api/analytics/instructor/quiz-scores` — Per-quiz and per-course score aggregations
- `GET /api/analytics/instructor/course/:id/progress` — Student progress distribution buckets (`0-25%`, `26-50%`, `51-75%`, `76-99%`, `100%`)

### Admin & User Management
- `GET /api/admin/courses` — Paginated moderation queue
- `PATCH /api/admin/courses/:id/approve` — Approve course
- `PATCH /api/admin/courses/:id/block` — Block course with `{ reason }`
- `GET /api/admin/summary` — Platform totals by role and status
- `GET /api/users` — Paginated, filterable user list
- `POST /api/users` — Create user
- `PUT /api/users/:id` — Update user
- `PATCH /api/users/:id/status` — Activate or deactivate user
