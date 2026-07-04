# Corporate Learning Management System (LMS)

A premium, interactive MERN (MongoDB, Express, React, Node.js) web application designed for corporate training and regulatory compliance. It supports roles for **Learners** (subordinates) and **Managers** (supervisors), featuring secure authentication, progress tracking, and custom course creation.

---

## 🚀 Key Features

### 🔐 Security & Access Control
- **Secure Password Hashing**: Hashing raw passwords using `bcryptjs` before committing to MongoDB.
- **JSON Web Token (JWT) Sessions**: Session caching using localstorage tokens and verifying access via secure `Authorization: Bearer <token>` middleware.
- **Configurable Manager Access**: Toggled manager registration gating via the `MANAGER_SECRET_CODE` environment variable (defaults to `welcome_manager`).
- **Private CRUD Endpoints**: Role-based access control (RBAC) protecting course deployments and employee additions.

### 🎓 Learner Dashboard
- **Curriculum Player**: Browse modules, mark them completed, and track progress percentages in real-time.
- **Compliance Quizzes**: Interactive quizzes validating module understanding with a required $100\%$ pass threshold to unlock certificates.
- **Compliance Certificates**: Verified digital credentials generated automatically for courses passed.

### 📊 Manager Dashboard
- **Team Progress Metrics**: Live aggregate metrics showing individual subordinate progress and department completion percentages.
- **Course Deployer**: Create custom courses, designate categories/levels, define curriculum modules, and set compliance quiz criteria.
- **Team Admin**: Register new employees directly under your track and assign custom credentials.

---

## 🛠️ Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, Vanilla JS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose schemas)
- **Auth**: JWT (jsonwebtoken), Bcryptjs

---

## 💻 Setup & Installation

### 1. Prerequisite
Ensure you have **Node.js** and a local **MongoDB** server running (`mongodb://127.0.0.1:27017/corporate-lms`).

### 2. Configure Backend
Navigate to the `backend` directory, create a `.env` file, and specify configuration variables:
```env
PORT=5050
MONGO_URI=mongodb://127.0.0.1:27017/corporate-lms
JWT_SECRET=your_secret_jwt_key
MANAGER_SECRET_CODE=welcome_manager
```

### 3. Install Dependencies
Install modules for both workspace directories:
```bash
# In backend directory:
npm install

# In client directory:
npm install
```

### 4. Seed Database
Initialize courses, managers, and learner logs in MongoDB:
```bash
cd backend
npm run seed
```

### 5. Launch Development Servers
Run frontend and backend dev environments:
```bash
# In backend directory (runs API on http://localhost:5050):
npm run dev

# In client directory (runs UI on http://localhost:5174):
npm run dev
```

---

## 📁 Repository Structure
```
LMS/
├── backend/
│   ├── config/          # DB connection configuration
│   ├── controllers/     # Controller aggregation logic
│   ├── models/          # Mongoose Schemas (User, Course, Progress)
│   ├── routes/          # REST API Router endpoints
│   ├── seed.js          # MongoDB Database seeder utility
│   └── server.js        # Node.js Server entry
├── client/
│   ├── src/
│   │   ├── components/  # Reusable React components (Login, Dashboards)
│   │   ├── App.jsx      # Core UI state orchestrator
│   │   └── main.jsx     # Vite index compiler
```
