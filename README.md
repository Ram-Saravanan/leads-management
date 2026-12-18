# Mini CRM: Sales Lead Management (MERN)

A small full-stack app for managing sales leads from first contact to conversion, with login and role-based access (Admin, Manager, Employee).

**Stack:** MongoDB (Atlas) · Express · React (Vite) · Node.js · Mongoose · JWT · bcrypt

## Features

- Login with hashed passwords (bcrypt) and signed, expiring JWTs
- Role-based access control, enforced on the **backend** (the React UI only hides things for convenience)
- Lead CRUD, assignment to staff, status flow: New, Contacted, Converted, Lost
- Search, status filter, sort and pagination
- Dashboard counts by status
- Admin creates staff accounts and changes roles

## Roles

| Action | Admin | Manager | Employee |
|---|---|---|---|
| Manage staff and roles | Yes | No | No |
| View all leads | Yes | Yes | No (assigned only) |
| Create leads | Yes | Yes | Yes (auto-assigned to self) |
| Assign / reassign leads | Yes | Yes | No |
| Edit leads | Yes | Yes | Assigned only |
| Delete leads | Yes | No | No |
| Dashboard | Yes | Yes | No |

## Architecture

```
React (Vite, Router, Context)
   -> REST API (HTTP/JSON)
   -> Express -> protect (JWT) -> allowRoles / record check -> handler
   -> Mongoose -> MongoDB Atlas
```

```
backend/
  server.js        routes and middleware
  models/          Lead.js, Staff.js (Mongoose schemas)
  seed.js          demo staff and leads
frontend/src/
  api.js           fetch helper (adds the JWT header)
  AuthContext.jsx  login state shared through Context
  App.jsx          routes, role-based navigation
  pages/           Login, Leads, Dashboard, Staff
```

## API

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/login` | public |
| GET | `/api/auth/me` | logged in |
| GET, POST | `/api/staff` | Admin (GET also Manager) |
| PATCH | `/api/staff/:id` | Admin |
| GET, POST | `/api/leads` | logged in (GET is filtered by role) |
| PATCH | `/api/leads/:id` | Admin, Manager, or the assigned Employee |
| PATCH | `/api/leads/:id/assign` | Admin, Manager |
| DELETE | `/api/leads/:id` | Admin |
| GET | `/api/dashboard` | Admin, Manager |

`GET /api/leads` accepts `q`, `status`, `sort`, `page` and `limit`.

## Run locally

Needs Node.js 18+ and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

1. Create `backend/.env`:
   ```
   MONGO_URI=your-atlas-connection-string
   JWT_SECRET=a-long-random-string
   ```
2. Start the backend:
   ```
   cd backend
   npm install
   node seed.js          # optional: demo staff and leads (see the file for the accounts)
   node --watch server.js
   ```
3. Start the frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```
4. Open the URL Vite prints (usually `http://localhost:5173`).

There is no public sign-up route on purpose. `node seed.js` creates the first Admin (and a Manager and Employees); after that, the Admin creates accounts from the Staff page. Check `seed.js` for the demo logins and change them before deploying.

## Deploy on Vercel (two projects from this repo)

1. **Backend:** New Project, import the repo, set **Root Directory** to `backend`. Environment variables: `MONGO_URI`, `JWT_SECRET`, `FRONTEND_URL` (the frontend's URL, no trailing slash).
2. **Frontend:** New Project, same repo, **Root Directory** `frontend`, framework Vite. Environment variable: `VITE_API_URL` = `https://<backend-url>/api`.
3. In Atlas, Network Access must allow Vercel's changing IPs (`0.0.0.0/0`), so use a strong DB password.
4. Set `FRONTEND_URL` after the frontend is deployed, then redeploy the backend.

## Security notes

- Passwords are stored as bcrypt hashes and never returned by the API.
- Login returns the same error for a wrong email and a wrong password.
- Lead updates accept only a whitelist of fields, so clients cannot set `assignedTo` or `createdBy` themselves.
- `.env` is git-ignored. Never commit it.

## Known limitations

- CORS is open to all origins and the API URL is hard-coded to `localhost:3000`. Restrict both before deploying.
- JWT is kept in `localStorage` (simple, but readable by XSS). An httpOnly cookie would be safer.
- No refresh tokens, password reset, rate limiting or automated tests yet.
- Only the Admin and Employee flows have been checked in the browser.
