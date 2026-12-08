# Health Care

A scalable backend API for managing healthcare services including patients, doctors, AI doctors suggestion, appointments, authentication, and medical data.

Built with Node.js, Express, Prisma, and PostgreSQL.

---

## 📌 Table of Contents

- Project Overview
- Tech Stack
- Features
- System Architecture
- Folder Structure
- Environment Variables
- Installation & Setup
- Running the Project
- API Documentation
- Authentication
- Database Schema Overview
- Error Handling
- Rate Limiting
- Security Practices
- Deployment
- Future Improvements

---

# 1. Project Overview

Health Care API is a backend system designed to manage healthcare services such as:

- Patient registration
- Schedule management
- Doctor management
- AI doctor suggestion
- Doctor schedule management
- Appointment booking
- Medical records
- Authentication & authorization
- Admin management

The system follows a scalable modular architecture suitable for production SaaS applications.

---

# 2. Tech Stack

- **Node.js**
- **Express.js**
- **TypeScript**
- **PostgreSQL**
- **Prisma ORM**
- **Redis** (for rate limiting / caching)
- **JWT Authentication**
- **Zod / Validation**
- **Cloudinary**

---

# 3. Features

### Authentication

- User Registration
- Login
- JWT Access Token
- Refresh Token
- Role-based access control

### Patient Management

- Create patient profile
- Update health data
- View medical history

### Doctor Management

- Doctor profiles
- Specialization
- Availability

### Appointment System

- Book appointment
- Appointment status
- Appointment history

### Admin Features

- Manage users
- Manage doctors
- Manage appointments

---

# 4. System Architecture

The project follows a **Modular Layered Architecture**

---

# 5. Environment Variables

Create a `.env` file:

```env
NODE_ENV=
PORT=
DATABASE_URL=

BCRYPT_SALT =

# TOKEN
JWT_ACCESS_TOKEN_SECRET =
JWT_ACCESS_TOKEN_EXPIRESIN =
JWT_REFRESH_TOKEN_SECRET =
JWT_REFRESH_TOKEN_EXPIRESIN =

# OPENAI
OPEN_AI_API_KEY =

#STRIPE
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_SUCCESS_URL=
STRIPE_CANCEL_URL=

# Google Calendar OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:5000/api/v1/auth/google-calendar/callback
GOOGLE_REFRESH_TOKEN=
GOOGLE_CALENDAR_ID=primary

# CLOUDINAY
CLOUD_NAME =
CLOUD_API_KEY =
CLOUD_API_SECRET =
```

# 6. Installation & Setup

Clone the repository

```bash
git clone https://github.com/asrafulsgit/health-care-server.git
```

Install dependencies

```bash
pnpm install
```

Generate Prisma Client

```bash
npx prisma generate
```

Run migrations

```bash
npx prisma migrate dev
```

Running the project

```bash
pnpm  dev
```

To obtain a Google Calendar refresh token, configure the same
`GOOGLE_REDIRECT_URI` in the Google Cloud OAuth client, sign in as an admin,
then open `GET /api/v1/auth/google-calendar/authorize`. After approving access,
the callback returns the refresh token once. Copy it to `GOOGLE_REFRESH_TOKEN`
and keep it secret.


Set up this app on Neon.
1. `npm i -g neon@latest`. If that fails, use `npx neon@latest` in place of `neon`.
   If a neon command opens a browser sign-in, tell me to finish it there. If that times out or fails, ask me to run `neon login`, then retry.
2. In the project root:
   neon init -y --org-id org-damp-meadow-47157101 --project-id rapid-queen-74686771 --branch production --services postgres
3. `neon deploy`. It provisions the services in neon.ts and pulls their env vars into `.env.local` (or `.env` if it exists).
4. Wire each service into the app's code using those env vars. Consult the installed Neon agent skills for best practices, e.g., what database driver to use given the app architecture and hosting runtime.
5. Prove it works: `npm run build` must pass, then start the app, each wired service must be tested to prove it works end to end.
6. Report what changed, the command output that proves step 5, and anything that failed.