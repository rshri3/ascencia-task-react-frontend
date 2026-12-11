# Ascencia Task Management System — React Frontend

Responsive SaaS web application built with React, Vite, React Router, Tailwind CSS, and Axios.

## Features & Pages
- **Login, Register & Forgot Password (`/login`, `/register`, `/forgot-password`)**: Client + server validation, remember-me token storage, and demo-only credential quick-fill buttons.
- **Admin Dashboard (`/dashboard`)**: Live KPI cards, status & priority breakdowns, overdue escalation table with one-click close, and recent projects/tasks.
- **Projects (`/projects`, `/projects/:id`)**: Search, status filtering, task count summaries, project details, and admin CRUD modals.
- **Tasks (`/tasks`, `/tasks/new`, `/tasks/:id`)**: Full filtering (search, status, priority, project, assignee, due date), task creation/editing, reassignment, closure of overdue tasks, and chronological status history.
- **My Tasks (`/my-tasks`)**: Scoped user view with All / Pending / In Progress / Done / Overdue tabs and strictly enforced status transitions (`PENDING -> IN_PROGRESS -> DONE`).
- **User Management (`/users`)**: Admin-only user listing, search, creation, role assignment, and activation/deactivation.

## Local Setup
```bash
cd react-frontend
npm install
cp .env.example .env
```

Ensure `.env` points to your Laravel API:
```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

Start the development server:
```bash
npm run dev
```

## Lint & Production Build
```bash
npm run lint
npm run build
```

Deploy the generated `dist/` directory behind Nginx or Apache with SPA fallback (`try_files $uri $uri/ /index.html;`) and configure `.env.production.example` with your production HTTPS API URL prior to running `npm run build`.
