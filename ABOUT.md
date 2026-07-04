# About Corporate LMS Architecture

This document details the software design, database schemas, security flows, and component configurations for the Corporate Learning Management System (LMS).

---

## 🏗️ System Architecture

The application is split into a decoupled **MERN client-server model**:

```
[React Client (5174)] ──(HTTPS/JSON)──> [Express Gateway (5050)] ──> [Mongoose (MongoDB)]
```

### 1. Client-Side Orchestration (`/client`)
Built on React (Vite) and Tailwind CSS with a modularized component architecture:
- **`App.jsx`**: Central controller maintaining state for session tracking (`isLoggedIn`, `selectedUser`), data cache, loading blocks, and fetch requests.
- **`LoginScreen.jsx`**: Handles authentication toggles. Encapsulates form states to keep the app orchestrator clean.
- **`LearnerDashboard.jsx`**: Computes personal learning progress, renders courses, controls curriculum modules, handles compliance quizzes, and displays verified certificates.
- **`ManagerDashboard.jsx`**: Renders team completion metrics, deploys custom courses, lists direct reports, and handles direct report registration.
- **`Common.jsx`**: Holds reusable UI items, including loading skeletons and network error banners.

### 2. Backend Routing & Middleware (`/backend`)
Handles endpoints and authorization gates:
- **`server.js`**: Mounts Express CORS configurations, parses JSON requests, and registers API routers.
- **`routes/api.js`**: Declares API routes protected by role-based auth middleware.
- **`protect` (Auth Middleware)**: Reads the `Authorization` header, validates the JWT Bearer signature, and attaches the active Mongoose user profile to `req.user`.
- **`restrictTo` (RBAC Middleware)**: Ensures only specific roles (`manager` or `admin`) can access courses creation and employee onboarding.

---

## 🗄️ Database Schemas & Models

Three interconnected Mongoose schemas model the application data in MongoDB:

```
        ┌──────────────┐
        │     User     │
        └──────┬───────┘
               │ (1:many reports)
               ├───┐
               │   ▼
        ┌──────┴───────┐
        │   Progress   │
        └──────┬───────┘
               │
               │ (many:1 course)
               ▼
        ┌──────────────┐
        │    Course    │
        └──────────────┘
```

### 1. User Schema (`models/User.js`)
Stores user profiles and team linkages:
- `name` (String, required)
- `email` (String, unique, required)
- `password` (String, hashed using `bcryptjs`)
- `role` (String, enum: `["learner", "manager", "admin"]`)
- `manager` (ObjectId ref `"User"`, self-reference linking Learners to their Managers)
- `department` (String, trim)
- `isActive` (Boolean, default true)

### 2. Course Schema (`models/Course.js`)
Stores courses, curriculum modules, and quizzes:
- `title` (String, indexed)
- `description` (String)
- `category` (String, enum-like, indexed)
- `level` (String, enum: `["beginner", "intermediate", "advanced"]`)
- `modules` (Array of nested `ModuleSchema` containing `title`, `duration`, `order`, and `contentUrl`)
- `quizzes` (Array of nested `QuizQuestionSchema` containing `question`, `options` array, `correctOptionIndex`, and `points`)

### 3. Progress Schema (`models/Progress.js`)
Tracks personal course progress, module completions, and quiz attempts:
- `user` (ObjectId ref `"User"`, indexed)
- `course` (ObjectId ref `"Course"`, indexed)
- `completedModules` (Array of ObjectId representing completed modules)
- `completionPercentage` (Number, computed dynamically as $\frac{\text{completed modules}}{\text{total course modules}} \times 100$)
- `quizAttempts` (Array of attempt objects logging `score`, `totalPoints`, `passed` boolean, and `attemptedAt` timestamp)

---

## 🔒 Security Operations

### Password Encryption Cycle
1. During signup (`POST /api/auth/register`) or subordinate creation (`POST /api/users`), a user document is saved.
2. Mongoose pre-save middleware (`UserSchema.pre("save")`) intercepts the hook, checks if the password field is modified, and hashes it:
   $$\text{Hash} = \text{Bcrypt}(\text{Raw Password}, \text{Salt=10})$$
3. During signin (`POST /api/auth/login`), the server compares the incoming plaintext password against the database hash using the schema helper:
   $$\text{Match} = \text{Bcrypt.compare}(\text{Candidate Password}, \text{Stored Hash})$$

### JWT Verification Cycle
1. On successful login or signup, the backend signs a JSON Web Token containing the user's `id` and `role`:
   $$\text{Token} = \text{JWT.sign}(\{\text{id}, \text{role}\}, \text{SECRET}, \text{expiresIn="30d"})$$
2. The client cache-stores this token.
3. For protected routes, the client includes the header:
   `Authorization: Bearer <TOKEN>`
4. The `protect` middleware decodes this token and retrieves the user profile, blocking any unauthorized access.
