# DoctorSheba Backend

DoctorSheba is the backend API for a healthcare platform that connects patients with doctors. It supports profiles, doctor discovery, appointment booking and online consultations, payments, prescriptions, medical reports, reviews, and health tips. The frontend is a separate project with its own README.

![Node.js 22](https://img.shields.io/badge/Node.js-22-green) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue) ![Express](https://img.shields.io/badge/Express-5.1-lightgrey) ![Prisma](https://img.shields.io/badge/Prisma-7.1-2D3748) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-database-4169E1)

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [System Architecture](#3-system-architecture)
4. [Folder Structure](#4-folder-structure)
5. [Getting Started](#5-getting-started)
6. [Database Design](#6-database-design)
7. [Authentication and Authorization](#7-authentication-and-authorization)
8. [Feature Guide](#8-feature-guide)
9. [Complete API Reference](#9-complete-api-reference)
10. [Middleware](#10-middleware)
11. [Validation and Error Handling](#11-validation-and-error-handling)
12. [Security Measures](#12-security-measures)
13. [Third-Party Integrations](#13-third-party-integrations)
14. [Testing](#14-testing)
15. [Deployment](#15-deployment)
16. [Common Issues and Troubleshooting](#16-common-issues-and-troubleshooting)
17. [Possible Future Improvements](#17-possible-future-improvements)
18. [Author and License](#18-author-and-license)

## 1. Project Overview

DoctorSheba provides the server-side workflows needed by a patient and doctor portal. Patients can create accounts, find doctors, keep health information and reports, book consultations, pay by Stripe Checkout, and view prescriptions. Doctors can manage profiles and availability, consult with patients, issue prescriptions, and review earnings. Administrators manage schedules, specialties, users, payments, and dashboard data.

The API is intended for the separate DoctorSheba frontend and trusted integrations. It is written in TypeScript and exposes versioned routes below `/api/v1`.

### Backend features in the code

- Patient, doctor, and administrator account creation and profile management.
- Email/password and Firebase-backed Google sign-in, email verification, password reset, JWT access/refresh tokens, and role checks.
- Public doctor and specialty browsing, filtering, pagination, and AI-assisted specialty/doctor suggestions.
- Shared schedule creation and doctor-specific availability assignment.
- Appointment booking, attendance tracking, Google Meet creation, cancellation, and automated unpaid/missed appointment handling.
- Stripe Checkout, payment and refund processing, payment reviews, earnings summaries, and PDF invoices.
- Prescriptions with medication lists and downloadable PDF documents.
- Patient health data and Cloudinary-hosted medical reports and profile photos.
- Appointment reviews and doctor rating aggregates.
- Doctor-authored health tips with publication state and one-count-per-user views.
- Application, patient, doctor, and administrator dashboard summaries.
- Redis-backed rate limiting and background queues for meeting and refund jobs.

## 2. Tech Stack

| Technology | Why it is used here |
| --- | --- |
| Node.js 22 | Runs the TypeScript backend; the Dockerfile uses the Node 22 Alpine image. |
| TypeScript 5.9 | Adds static types to request handlers, services, and shared code. |
| Express 5 | Provides HTTP routing, middleware, request parsing, and response handling. |
| PostgreSQL | Stores accounts, profiles, schedules, appointments, payments, and clinical records. |
| Prisma 7 | Defines the relational schema and provides typed database access and migrations. |
| Zod 4 | Validates selected request bodies, query strings, and route parameters. |
| Redis | Supports request-rate counters, email OTP expiry, and BullMQ queues. |
| BullMQ | Runs appointment meeting and Stripe refund jobs in background workers. |
| JWT and bcryptjs | Signs access/refresh tokens and hashes passwords. |
| Stripe | Creates card Checkout sessions, receives payment webhooks, and processes refunds. |
| Google APIs | Performs Calendar OAuth and creates Google Calendar events with Meet links. |
| Firebase Admin | Verifies Firebase ID tokens used by the Google sign-in endpoint. |
| Cloudinary and Multer | Accepts profile/report uploads and stores their hosted URLs. |
| Nodemailer and EJS | Sends OTP and password-reset messages using HTML templates. |
| OpenAI SDK with Groq-compatible base URL | Generates cautious health guidance and relevant specialty suggestions. |
| PDFKit | Generates prescription and invoice PDF downloads. |
| date-fns | Handles schedule and appointment date calculations and formatting. |

## 3. System Architecture

The API uses a modular layered structure. Express routes select the operation; middleware handles access checks and selected input validation; controllers translate HTTP requests into service calls; services contain workflow rules; Prisma models those workflows in PostgreSQL.

```mermaid
flowchart LR
  Client[Frontend or integration] --> Express[Express app]
  Express --> Route[Route module]
  Route --> MW[Authentication and validation middleware]
  MW --> Controller[Controller]
  Controller --> Service[Feature service]
  Service --> Prisma[Prisma Client and models]
  Prisma --> DB[(PostgreSQL)]
  Service --> Providers[Stripe, Google, Firebase, Cloudinary, email, AI]
  Service --> Redis[(Redis queues and rate limits)]
  Redis --> Worker[BullMQ workers]
  Worker --> Providers
```

Webhook requests are handled before the JSON parser so Stripe can validate the original request bytes. The global rate limiter runs before the Google OAuth router and `/api/v1` routes. `src/server.ts` connects Redis before listening and closes the HTTP server, queues, and Redis client during shutdown.

## 4. Folder Structure

```text
.
├── package.json                 # Dependencies and the dev, build, and start scripts
├── pnpm-lock.yaml               # Locked dependency versions; package manager is pnpm 10.24
├── tsconfig.json                # TypeScript compiler configuration
├── .env.example                 # Existing placeholders; currently missing some required variable names
├── Dockerfile                   # Node 22 container; currently starts the dev script
├── prisma.config.ts             # Prisma 7 schema, migration, and DATABASE_URL configuration
├── prisma/
│   ├── schema/                  # Split Prisma models and enums (*.prisma)
│   └── migrations/              # PostgreSQL migration history
├── scripts/copy-assets.cjs      # Copies runtime assets during the build
└── src/
    ├── server.ts                # Redis startup, HTTP listener, signals, and graceful shutdown
    ├── app.ts                   # Express middleware, webhook registration, and root endpoint
    └── app/
        ├── routes/index.ts      # Mounts feature routers under /api/v1
        ├── config/              # Environment validation and provider clients
        ├── middlewares/         # Auth, Zod validation, rate limiting, 404, and errors
        ├── errorHelpers/        # App, Zod, and Prisma error conversion
        ├── shared/              # Prisma client, async wrapper, and JSON response helper
        ├── utils/               # Tokens, cookies, query building, queues, email, and dates
        ├── workers/             # Google Meet and Stripe refund BullMQ workers
        ├── templates/           # EJS email templates
        ├── fonts/               # Fonts and font license texts used by generated PDFs
        └── modules/             # Route/controller/service/validation files by feature
            ├── admin/            # Administrator listing, role update, and activate/delete
            ├── appointment/     # Booking, attendance, status, and Google Calendar OAuth
            ├── auth/             # Login, tokens, email verification, and password flows
            ├── doctor/           # Doctor search, records, suggestions, and profile
            ├── doctorSchedule/  # Doctor schedule assignment and availability
            ├── healthTip/       # Health-tip publishing and view tracking
            ├── medicalReport/   # Patient report upload and retrieval
            ├── meta/             # Public and role-specific dashboard data
            ├── patient/          # Patient listing, health profile, profile update
            ├── payment/          # Payments, invoices, refunds, review, Stripe webhook
            ├── prescription/    # Prescription data and PDF generation
            ├── review/           # Appointment review and rating summaries
            ├── schedule/         # Admin-created shared appointment slots
            ├── specialities/    # Doctor specialties CRUD
            └── user/             # Account/profile creation and current-user profile
```

Feature modules generally contain `*.routes.ts`, `*.controllers.ts`, `*.services.ts`, and `*.validation.ts`. A route file defines the method, path, and middleware; a controller handles the HTTP response; a service applies business rules and calls Prisma or integrations; a validation file defines the Zod schemas when validation is attached. `doctorSchedule` has no Zod validation file, and some other routes intentionally do not attach validation; those request shapes are identified below.

Important shared and integration files include `src/app/shared/prisma.ts`, `src/app/shared/sendResponse.ts`, `src/app/middlewares/authentication.ts`, `src/app/middlewares/validateRequest.ts`, `src/app/middlewares/globalErrorHandler.ts`, `src/app/config/index.ts`, `src/app/config/redis.ts`, `src/app/config/stripe.ts`, `src/app/config/cloudinary.ts`, `src/app/config/firebase.ts`, `src/app/config/openAi.ts`, `src/app/utils/queues.ts`, and `src/app/utils/cronJob.ts`. The Google OAuth router is in `src/app/modules/appointment/googleCalendar/googleCalender.routes.ts` (the filename uses `Calender`), and its handlers are in `src/app/modules/appointment/googleCalendar/googleCalendar.services.ts`.

## 5. Getting Started

### Prerequisites

- Node.js 22 or a compatible Node.js runtime. The repository does not declare an `engines` range; Node 22 is the version used in `Dockerfile`.
- pnpm 10.24.0, as declared by `package.json`.
- PostgreSQL and Redis instances reachable from the backend.
- Credentials for the integrations enabled by the code: SMTP, Stripe, Cloudinary, Firebase, Google Calendar, and the configured AI provider.

### Install and configure

```bash
pnpm install
Copy-Item .env.example .env
```

Fill `.env` using the variable table below. The checked-in `.env.example` exists, but it does not include every variable required by `src/app/config/index.ts`; use the complete table here. Do not put real credentials in source control.

Generate the Prisma Client and apply local migrations:

```bash
pnpm exec prisma generate
pnpm exec prisma migrate dev
```

`prisma.config.ts` reads `DATABASE_URL`. Prisma schema files are in `prisma/schema/`, and migrations are in `prisma/migrations/`.

### Environment variables

`src/app/config/index.ts` checks most variables at startup and throws when any required name is absent. `GOOGLE_REFRESH_TOKEN` defaults to an empty string. Stripe checkout success/cancel URLs are read directly by `src/app/utils/paymentSession.ts` and are not checked by the startup config.

| Name | Purpose | Example placeholder | Required? |
| --- | --- | --- | --- |
| `NODE_ENV` | Selects development/production error output and cookie settings. | `development` | Yes; use `development` or `production`. |
| `PORT` | HTTP listen port. | `5000` | Yes |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma. | `postgresql://USER:PASSWORD@localhost:5432/doctor_sheba?schema=public` | Yes |
| `BCRYPT_SALT` | bcryptjs cost factor passed to `bcrypt.hash`. | `10` | Yes |
| `FRONTEND_URL` | CORS origin and base for password-reset links. | `http://localhost:3000` | Yes |
| `JWT_ACCESS_TOKEN_SECRET` | Signs access tokens and password-reset tokens. | `<ACCESS_SECRET>` | Yes |
| `JWT_ACCESS_TOKEN_EXPIRESIN` | Access-token expiry string accepted by jsonwebtoken. | `1h` | Yes |
| `JWT_REFRESH_TOKEN_SECRET` | Signs refresh tokens. | `<REFRESH_SECRET>` | Yes |
| `JWT_REFRESH_TOKEN_EXPIRESIN` | Refresh-token expiry string accepted by jsonwebtoken. | `7d` | Yes |
| `SMTP_HOST` | SMTP server hostname. | `smtp.example.test` | Yes |
| `SMTP_PORT` | SMTP port; the mail transport is configured with TLS (`secure: true`). | `465` | Yes |
| `SMTP_USER` | SMTP login username. | `<SMTP_USER>` | Yes |
| `SMTP_PASS` | SMTP login password. | `<SMTP_PASSWORD>` | Yes |
| `SMTP_FROM` | Sender address used by Nodemailer. | `DoctorSheba <no-reply@example.test>` | Yes |
| `CLOUD_NAME` | Cloudinary account name. | `<CLOUD_NAME>` | Yes |
| `CLOUD_API_KEY` | Cloudinary API key. | `<CLOUD_API_KEY>` | Yes |
| `CLOUD_API_SECRET` | Cloudinary API secret. | `<CLOUD_API_SECRET>` | Yes |
| `OPEN_AI_API_KEY` | API key for the OpenAI-compatible client, configured with Groq's base URL. | `<AI_API_KEY>` | Yes |
| `STRIPE_SECRET_KEY` | Stripe server-side client key. | `<STRIPE_SECRET_KEY>` | Yes |
| `STRIPE_WEBHOOK_SECRET` | Validates Stripe webhook signatures. | `<STRIPE_WEBHOOK_SECRET>` | Yes |
| `STRIPE_SUCCESS_URL` | Browser destination configured for successful Checkout. | `http://localhost:3000/payment/success` | Needed for checkout; not checked at startup. |
| `STRIPE_CANCEL_URL` | Browser destination configured for cancelled Checkout. | `http://localhost:3000/payment/cancel` | Needed for checkout; not checked at startup. |
| `REDIS_HOST` | Redis hostname. | `127.0.0.1` | Yes |
| `REDIS_PORT` | Redis port. | `6379` | Yes |
| `REDIS_USERNAME` | Redis ACL username. | `<REDIS_USERNAME>` | Yes by config; TODO: verify whether your Redis deployment uses ACL authentication. |
| `REDIS_PASS` | Redis password. | `<REDIS_PASSWORD>` | Yes |
| `FIREBASE_PROJECT_ID` | Firebase project ID used by Firebase Admin. | `<FIREBASE_PROJECT_ID>` | Yes |
| `FIREBASE_CLIENT_EMAIL` | Firebase service-account client email. | `<SERVICE_ACCOUNT_EMAIL>` | Yes |
| `FIREBASE_PRIVATE_KEY` | Firebase service-account private key; escaped `\n` sequences are converted to newlines. | `<PRIVATE_KEY_WITH_ESCAPED_NEWLINES>` | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID for Calendar authorization. | `<GOOGLE_CLIENT_ID>` | Yes |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret. | `<GOOGLE_CLIENT_SECRET>` | Yes |
| `GOOGLE_REDIRECT_URI` | OAuth callback URL; must match the Google Cloud Console setting. | `http://localhost:5000/api/google/callback` | Yes |
| `GOOGLE_REFRESH_TOKEN` | OAuth refresh token used for Calendar/Meet calls. | `<GOOGLE_REFRESH_TOKEN>` | Optional at startup; needed for background Calendar/Meet operations. |
| `GOOGLE_CALENDAR_ID` | Calendar used to create and read appointment events. | `primary` | Yes by config; the integration also falls back to `primary`. |

`STRIPE_SUCCESS_URL` and `STRIPE_CANCEL_URL` appear in the existing `.env.example` and are used by code, but are not listed in the central typed `EnvConfig`. The older README's Google callback example does not match the registered route; the route in this code is `/api/google/callback`.

### Database setup and seeding

For a local database, run `pnpm exec prisma migrate dev`. For an already-built deployment, use `pnpm exec prisma migrate deploy` before starting the server. `pnpm build` generates the Prisma Client as part of the build.

There is no `seed` package script. `src/app/config/seed.ts` exports `createAdmin`, but the project does not call it from an npm script or startup flow. It contains a hard-coded bootstrap account in source, so do not treat it as a safe, configurable production seeder. **TODO: verify** and replace the bootstrap process before using it in production. The `POST /api/v1/user/create-admin` route itself requires an existing `SUPER_ADMIN` token.

### Run locally

```bash
pnpm dev
```

The server listens on `PORT`. `GET /` returns a small running-status document. Redis must be reachable before the HTTP server starts.

### Package scripts

| Script | Command | What it does |
| --- | --- | --- |
| `pnpm dev` | `ts-node-dev --respawn --transpile-only ./src/server.ts` | Starts the TypeScript server and restarts it when source files change. |
| `pnpm build` | `prisma generate && tsc && node scripts/copy-assets.cjs` | Generates Prisma Client, compiles TypeScript to `dist`, and copies required assets. |
| `pnpm start` | `node dist/server.js` | Runs the compiled server. Run `pnpm build` first. |

There are no `test`, `lint`, or `seed` scripts in `package.json`.

## 6. Database Design

The schema is split across `prisma/schema/*.prisma`. `String` IDs use UUID defaults unless stated otherwise. A field marked `?` is nullable; fields without `?` are required by the database. Prisma supplies `@default(...)`, `@updatedAt`, `@unique`, and relation constraints shown below. The Zod/request-level checks are documented under [Validation and Error Handling](#11-validation-and-error-handling); not every route uses them.

### Models and fields

| Model | Fields (type; required unless `?`; default/constraint) |
| --- | --- |
| `User` | `id: String` (UUID primary key); `email: String` (unique); `password: String?`; `role: UserRole` (default `PATIENT`); `needPasswordChange: Boolean` (default `false`); `status: UserStatus` (default `ACTIVE`); `isVerified: Boolean` (default `false`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `Admin` | `id: String` (UUID primary key); `name: String`; `email: String` (unique and related to `User.email`); `profilePhoto: String?`; `contactNumber: String?`; `isDeleted: Boolean` (default `false`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `Doctor` | `id: String` (UUID primary key); `name: String`; `email: String` (unique and related to `User.email`); `profilePhoto: String?`; `contactNumber: String`; `address: String`; `experience: Int` (default `0`); `gender: Gender`; `registrationNumber: String` (unique); `appointmentFee: Int`; `currentWorkingPlace: String`; `designation: String`; `qualification: String`; `isDeleted: Boolean` (default `false`); `averageRating: Float` (default `0`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `Patient` | `id: String` (UUID primary key); `name: String`; `email: String` (unique and related to `User.email`); `profilePhoto: String?`; `contactNumber: String?`; `address: String?`; `isDeleted: Boolean` (default `false`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `PatientHealthData` | `id: String` (UUID primary key); `patientId: String` (unique relation); `gender: Gender`; `dateOfBirth: String`; `bloodGroup: BloodGroup`; `hasAllergies: Boolean?` (default `false`); `hasDiabetes: Boolean?` (default `false`); `height: String`; `weight: String`; `smokingStatus: Boolean?` (default `false`); `dietaryPreferences: String?`; `pregnancyStatus: Boolean?` (default `false`); `mentalHealthHistory: String?`; `immunizationStatus: String?`; `hasPastSurgeries: Boolean?` (default `false`); `recentAnxiety: Boolean?` (default `false`); `recentDepression: Boolean?` (default `false`); `maritalStatus: MaritalStatus` (default `UNMARRIED`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `MedicalReport` | `id: String` (UUID primary key); `patientId: String` (relation); `reportName: String`; `reportLink: String`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `Schedule` | `id: String` (UUID primary key); `startDateTime: DateTime`; `endDateTime: DateTime`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `DoctorSchedules` | `doctorId: String`; `scheduleId: String`; `isBooked: Boolean` (default `false`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`); composite primary key `(doctorId, scheduleId)`. |
| `Specialities` | `id: String` (UUID primary key); `title: String`; `icon: String`. |
| `DoctorSpecialities` | `specialitiesId: String`; `doctorId: String`; composite primary key `(specialitiesId, doctorId)`. |
| `Appointment` | `id: String` (UUID primary key); `patientId: String`; `doctorId: String`; `scheduleId: String`; `videoCallingId: String?`; `videoCallingLink: String?`; `videoCallingStatus: videoCallingStatus` (default `PENDING`); `status: AppointmentStatus` (default `SCHEDULED`); `paymentStatus: PaymentStatus` (default `UNPAID`); `attendanceStatus: AttendanceStatus` (default `NOT_STARTED`); `doctorJoinedAt: DateTime?`; `patientJoinedAt: DateTime?`; `requiresAdminReview: Boolean` (default `false`); `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `Payment` | `id: String` (UUID primary key); `appointmentId: String`; `amount: Float`; `transactionId: String` (unique); `stripeCheckoutSessionId: String?` (unique); `stripePaymentIntentId: String?` (unique); `checkoutSessionUrl: String?`; `expiresAt: DateTime?`; `status: PaymentStatus` (default `UNPAID`); `paymentGatewayData: Json?`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `Refund` | `id: String` (UUID primary key); `paymentId: String` (unique relation); `amount: Decimal` (`Decimal(10,2)`); `stripeRefundId: String?` (unique); `status: RefundStatus` (default `PENDING`); `reason: String?`; `failureReason: String?`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `PaymentReview` | `id: String` (UUID primary key); `paymentId: String` (unique relation); `status: PaymentReviewStatus` (default `PENDING`); `reason: String?`; `adminNote: String?`; `reviewedBy: String?`; `reviewedAt: DateTime?`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). There is an index on `(status, createdAt)`. |
| `Prescription` | `id: String` (UUID primary key); `appointmentId: String` (relation); `doctorId: String` (relation); `patientId: String` (relation); `diagnosis: String`; `instructions: String`; `followUpDate: DateTime?`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `PrescriptionMedication` | `id: String` (UUID primary key); `prescriptionId: String` (relation, cascade delete); `name: String`; `dosage: String`; `frequency: String`; `duration: String`. |
| `Review` | `id: String` (UUID primary key); `patientId: String`; `doctorId: String`; `appointmentId: String` (unique); `rating: Float`; `comment: String`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). There is also a unique `(patientId, doctorId)` constraint and a `doctorId` index. |
| `HealthTip` | `id: String` (UUID primary key); `title: String`; `slug: String` (unique); `category: String`; `excerpt: String?`; `content: String` (`Text`); `icon: String?`; `authorId: String` (User relation); `views: Int` (default `0`); `isPublished: Boolean` (default `true`); `publishedAt: DateTime?`; `createdAt: DateTime` (default now); `updatedAt: DateTime` (`@updatedAt`). |
| `HealthTipView` | `id: String` (UUID primary key); `healthTipId: String` (relation, cascade delete); `userId: String` (relation, cascade delete); `viewedAt: DateTime` (default now); unique `(healthTipId, userId)` and index on `userId`. |

Prisma relation properties are part of the generated model API, but are relations rather than scalar database columns. They have no scalar default or field-level validation; `?` means an optional related row and `[]` means a collection:

| Model | Relation field names and cardinality |
| --- | --- |
| `User` | `admin: Admin?`; `doctor: Doctor?`; `patient: Patient?`; `helth_tip: HealthTip[]`; `healthTipViews: HealthTipView[]`; `paymentReviewsMade: PaymentReview[]`. |
| `Admin` | `user: User` (required). |
| `Doctor` | `user: User`; `doctorSchedules: DoctorSchedules[]`; `doctorSpecialities: DoctorSpecialities[]`; `appointments: Appointment[]`; `prescriptions: Prescription[]`; `review: Review[]`. |
| `Patient` | `user: User`; `appointments: Appointment[]`; `prescriptions: Prescription[]`; `patientHealthData: PatientHealthData?`; `medicalReport: MedicalReport[]`; `review: Review[]`. |
| `PatientHealthData` | `patient: Patient`. |
| `MedicalReport` | `patient: Patient`. |
| `Schedule` | `doctorSchedules: DoctorSchedules[]`; `appointments: Appointment[]`. |
| `DoctorSchedules` | `doctor: Doctor`; `schedule: Schedule`. |
| `Specialities` | `doctorSpecialities: DoctorSpecialities[]`. |
| `DoctorSpecialities` | `specialities: Specialities`; `doctor: Doctor`. |
| `Appointment` | `patient: Patient`; `doctor: Doctor`; `schedule: Schedule`; `payments: Payment[]`; `prescriptions: Prescription[]`; `review: Review?`. |
| `Payment` | `appointment: Appointment`; `refunds: Refund[]`; `paymentReview: PaymentReview?`. |
| `Refund` | `payment: Payment`. |
| `PaymentReview` | `payment: Payment`; `admin: User?`. |
| `Prescription` | `appointment: Appointment`; `doctor: Doctor`; `patient: Patient`; `medications: PrescriptionMedication[]`. |
| `PrescriptionMedication` | `prescription: Prescription`. |
| `Review` | `patient: Patient`; `doctor: Doctor`; `appointment: Appointment`. |
| `HealthTip` | `author: User`; `tipViews: HealthTipView[]`. |
| `HealthTipView` | `healthTip: HealthTip`; `user: User`. |

The Prisma `Gender` enum is `MALE | FEMALE`; `UserStatus` is `ACTIVE | INACTIVE | DELETED`; `UserRole` is `PATIENT | DOCTOR | ADMIN | SUPER_ADMIN`; `AppointmentStatus` is `SCHEDULED | INPROGRESS | COMPLETED | CANCELED | MISSED`; `AttendanceStatus` is `NOT_STARTED | BOTH_PRESENT | DOCTOR_ABSENT | PATIENT_ABSENT | BOTH_ABSENT`; `PaymentStatus` is `PAID | UNPAID | FAILED | REFUND_PENDING | REFUNDED | REFUND_FAILED`; `BloodGroup` is `A_POSITIVE | B_POSITIVE | O_POSITIVE | AB_POSITIVE | A_NEGATIVE | B_NEGATIVE | O_NEGATIVE | AB_NEGATIVE`; `MaritalStatus` is `MARRIED | UNMARRIED`; `videoCallingStatus` is `PENDING | CREATED | FAILED`; `RefundStatus` is `PENDING | PROCESSING | SUCCEEDED | FAILED`; and `PaymentReviewStatus` is `PENDING | REFUND_APPROVED | REFUND_REJECTED`.

Prisma relation properties: `User` has optional one-to-one `admin`, `doctor`, and `patient` profiles, and collections of authored `helth_tip`, `healthTipViews`, and `paymentReviewsMade`. `Doctor` and `Specialities` connect many-to-many through `DoctorSpecialities`; `Doctor` also relates to schedules through `DoctorSchedules`, appointments, prescriptions, and reviews. `Patient` relates to health data (one-to-one), reports, appointments, prescriptions, and reviews. `Appointment` relates to one patient, doctor, and schedule and collections of payments and prescriptions, plus an optional one-to-one review. `Payment` belongs to an appointment and has an optional refund and payment review. `Prescription` owns medication rows. `HealthTip` belongs to its author and has view rows; each view belongs to one user and one tip.

```mermaid
erDiagram
  USER ||--o| ADMIN : profile
  USER ||--o| DOCTOR : profile
  USER ||--o| PATIENT : profile
  USER ||--o{ HEALTHTIP : authors
  USER ||--o{ HEALTHTIPVIEW : records
  PATIENT ||--o| PATIENTHEALTHDATA : has
  PATIENT ||--o{ MEDICALREPORT : stores
  PATIENT ||--o{ APPOINTMENT : books
  DOCTOR ||--o{ APPOINTMENT : sees
  SCHEDULE ||--o{ APPOINTMENT : reserves
  DOCTOR ||--o{ DOCTORSCHEDULES : assigned
  SCHEDULE ||--o{ DOCTORSCHEDULES : available
  DOCTOR ||--o{ DOCTORSPECIALITIES : tagged
  SPECIALITIES ||--o{ DOCTORSPECIALITIES : classifies
  APPOINTMENT ||--o{ PAYMENT : billed
  PAYMENT ||--o| REFUND : refunded
  PAYMENT ||--o| PAYMENTREVIEW : reviewed
  USER o|--o{ PAYMENTREVIEW : reviews
  APPOINTMENT ||--o{ PRESCRIPTION : receives
  DOCTOR ||--o{ PRESCRIPTION : writes
  PATIENT ||--o{ PRESCRIPTION : receives
  PRESCRIPTION ||--o{ PRESCRIPTIONMEDICATION : contains
  APPOINTMENT ||--o| REVIEW : rated
  DOCTOR ||--o{ REVIEW : receives
  PATIENT ||--o{ REVIEW : writes
  HEALTHTIP ||--o{ HEALTHTIPVIEW : counted
```

## 7. Authentication and Authorization

### Registration and verification

1. A patient account is created with `POST /api/v1/user/create-patient`. The service hashes the password and transactionally creates a `User` and `Patient`. `User.isVerified` defaults to `false`.
2. The client requests an email code through `POST /api/v1/auth/verify-email/otp-send`. The API stores a six-digit code in Redis for two minutes and sends it through SMTP.
3. The client submits the email and code to `POST /api/v1/auth/verify-email/otp-verification`. A matching code sets `User.isVerified=true` and is removed from Redis.
4. Doctor accounts are created by an authenticated administrator; admin accounts are created by an authenticated super administrator. The creation services do not send verification email automatically. **TODO: verify** the intended account verification process for doctor/admin creation.

### Login, tokens, refresh, and logout

1. `POST /api/v1/auth/login` checks account existence, verification, active status, password-change state, and the bcrypt password hash.
2. The service signs an access JWT and a refresh JWT with `id`, `email`, and `role` claims. The two token secrets and expiry strings are separate environment settings.
3. The controller writes `accessToken` and `refreshToken` as HTTP-only cookies. Cookie max ages are fixed in `src/app/utils/cookies.ts` at one hour and seven days, independently of the JWT expiry settings.
4. Protected routes use `authentication(...)`. It reads `req.cookies.accessToken` or the raw `Authorization` header, verifies the access JWT, loads the user by email, checks verified and active state, and checks the role in the token.
5. `GET /api/v1/auth/refresh-token` reads only the `refreshToken` cookie, validates it, and sets a new access cookie. It does not rotate the refresh token.
6. `POST /api/v1/auth/logout` clears both cookie names. It does not require authentication and does not revoke already-issued JWTs server-side.

For bearer-header clients, the middleware passes the complete `Authorization` header directly to `jwt.verify`. Send the token as `Authorization: <access-token>` unless the middleware is changed to strip a `Bearer ` prefix. Cookie-based clients can send the HTTP-only cookie automatically.

```mermaid
sequenceDiagram
  participant Client
  participant Auth as Auth route/controller
  participant Service as Auth service
  participant DB as PostgreSQL
  participant Redis
  participant Mail as SMTP
  Client->>Auth: POST create-patient
  Auth->>Service: validate, hash, create
  Service->>DB: transaction: User + Patient
  Client->>Auth: POST otp-send
  Auth->>Service: create OTP
  Service->>Redis: save otp:{email}, TTL 120s
  Service->>Mail: send verification email
  Client->>Auth: POST otp-verification
  Auth->>Redis: compare and delete OTP
  Auth->>DB: set User.isVerified
  Client->>Auth: POST login
  Auth->>DB: load user and profile
  Auth-->>Client: set access/refresh cookies
```

### Password recovery and Firebase sign-in

- Forgot password sends a reset link to the verified, active account. Its JWT is signed with `JWT_ACCESS_TOKEN_SECRET`, lasts ten minutes, and links to `${FRONTEND_URL}/auth/reset-password`.
- Reset password takes that token as the `token` query parameter and a new password in the JSON body. The route schema only requires a non-empty string for this reset field; it does not apply the stronger registration password rule.
- Change-password compares the old password and hashes the new one. Its route has no attached Zod schema. **TODO: verify** password constraints for change/set-password requests.
- `POST /api/v1/auth/google` expects a Firebase ID token in `body.token`; Firebase Admin verifies it. If the account is new, the service creates a patient and user with `needPasswordChange=true`. It does not explicitly set `isVerified=true`, although that field defaults to false; protected requests for such an account will be rejected by the authentication middleware. **TODO: verify** the intended verified-state and password setup flow for Firebase-created accounts.
- `POST /api/v1/auth/set-password` appears intended for patients, but its route passes `...Object.values(UserRole.PATIENT)` to the role middleware. Since `UserRole.PATIENT` is a string, this expands to individual characters; **TODO: verify** the guard, which likely rejects the `PATIENT` role.

### Authorization roles

The roles are `PATIENT`, `DOCTOR`, `ADMIN`, and `SUPER_ADMIN`. Each route's accepted roles are listed in the [API reference](#9-complete-api-reference). Authorization uses the role claim in the access token after confirming that the current database user exists, is verified, and is active. **TODO: verify** whether role changes should invalidate or refresh already-issued access tokens immediately; the middleware does not compare the token role to the current database role.

## 8. Feature Guide

### 8.1 Accounts, profiles, and access

**Purpose and user flow.** Patients register themselves. Administrators create doctor accounts; super administrators create admin accounts. After email verification, users log in and read a combined user/profile record. Patients and doctors can update their profiles; admins can list or activate/deactivate accounts.

**Technical flow.** (1) Route middleware validates selected creation payloads and checks the actor's role where required. (2) `user.services.ts` hashes passwords and creates the user/profile rows in a Prisma transaction. (3) Auth services verify passwords and issue JWTs. (4) Profile controllers call the feature service, which loads the profile by the authenticated email. (5) Profile update services write profile fields and optionally replace Cloudinary photos.

**Files.** Account creation/profile files are `src/app/modules/user/user.routes.ts`, `src/app/modules/user/user.validation.ts`, `src/app/modules/user/user.controllers.ts`, and `src/app/modules/user/user.services.ts`. Authentication files are `src/app/modules/auth/auth.routes.ts`, `src/app/modules/auth/auth.validation.ts`, `src/app/modules/auth/auth.controllers.ts`, and `src/app/modules/auth/auth.services.ts`. Shared token/cookie code is in `src/app/utils/getTokens.ts`, `src/app/utils/generateToken.ts`, `src/app/utils/cookies.ts`, and `src/app/middlewares/authentication.ts`. Email delivery is in `src/app/utils/emailSender.ts` with `src/app/templates/verifyEmail.ejs` and `src/app/templates/forgotPassword.ejs`; OTP storage uses `src/app/config/redis.ts`. Profile services are in `src/app/modules/patient/patient.services.ts` and `src/app/modules/doctor/doctor.services.ts`.

**Endpoints and data.** Account and auth routes are `POST /user/create-patient`, `POST /user/create-doctor`, `POST /user/create-admin`, `GET /user/me`, and all `/auth/*` routes. They read/write `User`, `Patient`, `Doctor`, and `Admin`, including `password`, `role`, `isVerified`, `status`, `needPasswordChange`, and profile fields.

**Rules and errors.** Registration passwords require at least eight characters with upper/lowercase letters, a number, and a special character for patient, doctor, and admin creation. Login requires an active, verified account and correct password. Duplicate emails and doctor registration numbers are database-unique constraints. Zod input failures return 400, role failures 403, missing records 404, and unique conflicts 409. Auth requests without a token currently produce a 404 `Token not found` error; malformed token errors do not have an explicit status mapping and can surface as 500.

**Implementation notes.** Patient creation does not automatically send an OTP; the client must call the OTP-send route. Password reset/change route rules are not uniform, as described above.

### 8.2 Doctor and specialty discovery, including AI suggestions

**Purpose and user flow.** Patients browse verified, non-deleted doctors, filter by specialty or fee, inspect an individual profile and its reviews, and submit a symptom description to receive suggested specialty names and matching doctors. Administrators see the wider doctor listing and can suspend/reactivate profiles.

**Technical flow.** (1) Search/list routes pass query data to `doctor.services.ts`. (2) `QueryBuilder` applies search, filters, ordering, and pagination. (3) Public listing restricts doctors to `isDeleted=false` and verified user rows. (4) AI suggestions load specialty titles from PostgreSQL, ask the configured model for JSON guidance and specialty choices, discard specialty names not in the database list, then return matching non-deleted verified doctors.

**Files.** Doctor discovery is in `src/app/modules/doctor/doctor.routes.ts`, `src/app/modules/doctor/doctor.validation.ts`, `src/app/modules/doctor/doctor.controllers.ts`, and `src/app/modules/doctor/doctor.services.ts`. Specialty management is in `src/app/modules/specialities/specialities.routes.ts`, `src/app/modules/specialities/specialities.validation.ts`, `src/app/modules/specialities/specialities.controllers.ts`, and `src/app/modules/specialities/specialities.services.ts`. AI configuration is in `src/app/config/openAi.ts`; shared query handling is in `src/app/utils/queryBuilder.ts`.

**Endpoints and data.** `/doctor`, `/doctor/all`, `/doctor/:id`, `/doctor/my-doctors`, `/doctor/suggestion`, `/doctor/profile`, and specialty routes read `Doctor`, `User`, `Review`, `Specialities`, and the doctor-specialty join. Profile updates write doctor fields and the `profilePhoto` URL.

**Rules and errors.** AI request validation requires a non-empty `text`. The generated guidance is designed as general information, not diagnosis/treatment; only specialty names found in the database are accepted. If model output is not parseable JSON, the service returns 502. Public doctor listing only returns verified and non-deleted doctors; admin listing has role protection. Deleting a specialty assigned to any doctor returns 409. For doctor list filters, the Zod schema allows `designation`, `minFee`, `maxFee`, `gender`, `page`, `limit`, `sortOrder`, `sortBy`, and `specialty`; numeric ranges and sort field values are not further constrained.

**Implementation note.** `GET /doctor/:id` includes the doctor and public review rows. `GET /doctor/my-doctors` selects doctors with an appointment belonging to the current patient.

### 8.3 Patient profile, health information, and medical reports

**Purpose and user flow.** Patients keep contact/profile data, health details, and uploaded reports together. Authorized doctors can read records for patients with whom they have an appointment; admins can list patient accounts.

**Technical flow.** (1) Patient routes identify the current profile by JWT email. (2) Profile update uses a Prisma transaction to write patient fields and upsert `PatientHealthData`; it can also add report metadata from the submitted body. (3) The separate medical-report route uploads `reportFile` through Multer/Cloudinary, records the resulting hosted URL, and deletes the Cloudinary file when the patient deletes that report. (4) Doctor record queries first require at least one appointment between the requesting doctor and patient.

**Files.** `src/app/modules/patient/patient.routes.ts`, `patient.validation.ts`, `patient.controllers.ts`, `patient.services.ts`, `patient.interface.ts`; `src/app/modules/medicalReport/medicalReport.routes.ts`, `medicalReport.validation.ts`, `medicalReport.controllers.ts`, `medicalReport.services.ts`; `src/app/config/multer.ts`, `cloudinary.ts`; `src/app/utils/getPatient.ts`.

**Endpoints and data.** `/patient/*`, `/medical-report/*`, `/doctor/patient-records*`, and `/doctor/profile` use `Patient`, `PatientHealthData`, `MedicalReport`, `Appointment`, and related prescription fields. Health data includes gender, date of birth (stored as `String`), blood group, height/weight strings, and optional condition/history fields.

**Rules and errors.** `POST /medical-report` requires `reportName` (2–200 characters) and a multipart file field named `reportFile`; no file returns 400. A patient can only read/delete their own report. Patient profile update and patient listing do not attach Zod validation. **TODO: verify** the exact multipart encoding expected for nested `patientHealthData` and `medicalReport` objects in profile updates. Admin and doctor access rules differ by route: medical-report `GET /:id` allows all four roles, but ownership is checked only for patient actors.

**Implementation note.** A failed upload-backed request attempts to remove uploaded Cloudinary files in the global error handler.

### 8.4 Shared schedules and doctor availability

**Purpose and user flow.** Administrators generate half-hour appointment slots. Doctors assign those shared slots to their calendars, browse their upcoming availability/assignments, and remove future unbooked assignments. Patients and administrators browse a doctor's assigned slots before booking.

**Technical flow.** (1) Admin submits start/end dates and working hours. (2) `schedule.services.ts` expands each local Dhaka date into 30-minute intervals and skips past or already-existing exact slots. (3) Doctors submit schedule IDs; the service rejects past slots and creates join rows. (4) Availability queries omit the current doctor's assigned slots and paginate the remaining global slots; doctor-specific queries return assigned slots and `isBooked`. (5) Delete only removes future, unbooked rows.

**Files.** Shared slots are handled by `src/app/modules/schedule/schedule.routes.ts`, `src/app/modules/schedule/schedule.validation.ts`, `src/app/modules/schedule/schedule.controllers.ts`, and `src/app/modules/schedule/schedule.services.ts`. Doctor assignments are handled by `src/app/modules/doctorSchedule/doctorSchedule.routes.ts`, `src/app/modules/doctorSchedule/doctorSchedule.controllers.ts`, and `src/app/modules/doctorSchedule/doctorSchedule.services.ts`. Dhaka time conversion is in `src/app/utils/timezoneFomate.ts`.

**Endpoints and data.** `/schedule` and `/doctor-schedule*` read/write `Schedule` and `DoctorSchedules`. The unique composite key is `(doctorId, scheduleId)`.

**Rules and errors.** Schedule creation validates ISO date-only strings and 24-hour `HH:mm` strings. The service rejects start times that are not before end times. Doctor schedule create/delete bodies have no Zod schema; the service expects `{ "schedules": ["<schedule UUID>"] }`. It rejects past assignment, missing/non-assigned deletions, and deleting only booked or past slots. **TODO: verify** query and body validation requirements for all doctor-schedule endpoints.

### 8.5 Appointment booking, video visits, and lifecycle jobs

**Purpose and user flow.** A patient chooses a doctor and assigned slot, reserves it, pays through the Stripe session returned by the API, and joins the video visit during its scheduled window. The doctor can cancel or complete their own visit. Administrators can review appointments requiring manual attention.

**Technical flow.** (1) `POST /appointment` verifies patient/doctor/slot and checks the slot is future and unbooked. (2) A transaction creates `Appointment`, marks `DoctorSchedules.isBooked`, and creates an unpaid `Payment`. (3) Stripe Checkout is created and its session URL/expiry are stored. (4) A verified Stripe webhook marks the payment/appointment paid and queues meeting creation. (5) A BullMQ worker creates the Calendar event and Meet link. (6) Each participant calls `/:appointmentId/join`; ownership, paid state, scheduled state, and the 15-minute post-start join deadline are checked. Once both joined, attendance becomes `BOTH_PRESENT` and status becomes `INPROGRESS`. (7) Every minute, the cron task cancels appointments unpaid for 30 minutes, finalizes expired attendance, retries missing meeting jobs, and flags stale in-progress appointments for admin review.

```mermaid
sequenceDiagram
  participant Patient
  participant API
  participant DB as PostgreSQL
  participant Stripe
  participant Queue as BullMQ
  participant Meet as Google Calendar/Meet
  Patient->>API: POST /api/v1/appointment {doctorId,scheduleId}
  API->>DB: transaction: appointment, booked slot, unpaid payment
  API->>Stripe: create Checkout session
  API-->>Patient: session_url
  Stripe->>API: POST /webhook (signed event)
  API->>DB: mark payment and appointment paid
  API->>Queue: enqueue meeting creation
  Queue->>Meet: create calendar event and Meet conference
  Meet-->>DB: store meeting ID, URL, status
  Patient->>API: POST /appointment/:id/join
  API->>DB: record patient/doctor join; start when both join
  API-->>Patient: meetingLink
```

**Files.** Appointment handling is in `src/app/modules/appointment/appointment.routes.ts`, `src/app/modules/appointment/appointment.validation.ts`, `src/app/modules/appointment/appointment.controllers.ts`, and `src/app/modules/appointment/appointment.services.ts`. Payment confirmation is in `src/app/modules/payment/payment.services.ts`; payment sessions and queues are in `src/app/utils/paymentSession.ts`, `src/app/utils/queues.ts`, and `src/app/utils/cronJob.ts`. Meeting work is in `src/app/workers/googleMeet.workers.ts` and `src/app/modules/appointment/googleCalendar/googleCalendar.services.ts`.

**Data and business rules.** Core rows are `Appointment`, `Schedule`, `DoctorSchedules`, `Payment`, `Refund`, and `PaymentReview`. Patients cannot book past or already-booked slots, and cannot have another active/completed appointment for the same schedule. A doctor may move their appointment from `SCHEDULED` to `CANCELED` or `INPROGRESS` to `COMPLETED`. An `ADMIN` can complete only an in-progress appointment marked `requiresAdminReview`. The service does not apply that same restriction to `SUPER_ADMIN`, which can submit any appointment status enum; **TODO: verify** whether this is intended. Cancellation frees the slot; if paid, a refund is queued. A paid appointment can be joined from its start time until 15 minutes after start.

**Validation and errors.** Create requires UUID `doctorId` and `scheduleId`; status update requires a valid `AppointmentStatus`; path IDs are UUID-validated on detail/join/status routes. Past/booked slots and duplicate active appointments return 400; missing records return 404; wrong doctor ownership is 403 on status update. Appointment list filters are not validated by Zod. **TODO: verify** exact allowed list query keys and intended concurrent booking behavior.

### 8.6 Stripe payments, refunds, and invoices

**Purpose and user flow.** Booking creates a Stripe card Checkout session. Patients see their payments and download invoices; doctors see earnings; admins see all payments and adjudicate payment reviews. Refunds run in a queue after cancellations or approved reviews.

**Technical flow.** (1) Appointment booking calls `createPaymentSession` with BDT price in minor units and a metadata link to appointment/payment IDs. (2) Stripe posts a signed event to `/webhook` or `/webhooks`. (3) `stripeWebhook` verifies the raw body/signature and updates payment/appointment state. (4) A cancellation or admin-approved refund creates `Refund` and queues `process-refund`. (5) The refund worker calls Stripe with an idempotency key and synchronizes refund, payment, and appointment states. (6) Invoice endpoints render PDFs from payment/appointment data.

**Files.** Payment operations are in `src/app/modules/payment/payment.routes.ts`, `src/app/modules/payment/payment.validation.ts`, `src/app/modules/payment/payment.controllers.ts`, and `src/app/modules/payment/payment.services.ts`; invoice generation is in `src/app/modules/payment/invoice/invoice.template.ts`. Stripe configuration is in `src/app/config/stripe.ts`; session and queue helpers are in `src/app/utils/paymentSession.ts` and `src/app/utils/queues.ts`; refund processing is in `src/app/workers/refund.workers.ts`; webhook mounting is in `src/app.ts`.

```mermaid
sequenceDiagram
  participant Actor as Appointment or admin workflow
  participant API
  participant DB as PostgreSQL
  participant Queue as BullMQ refund queue
  participant Worker as Refund worker
  participant Stripe
  Actor->>API: Cancel paid appointment or approve review
  API->>DB: Set REFUND_PENDING and create Refund
  API->>Queue: Enqueue refundId
  Queue->>Worker: Process with retry/backoff
  Worker->>Stripe: Create/retrieve refund idempotently
  Stripe-->>Worker: Refund status
  Worker->>DB: Synchronize Refund, Payment, Appointment status
```

**Endpoints and data.** `/payment/my-payments`, `/payment/my-earnings`, `/payment/all`, `/payment/refunds`, `/payment/:paymentId/invoice`, `/payment/reviews`, and `/payment/review/:reviewId` read/write `Payment`, `Refund`, `PaymentReview`, and linked `Appointment` fields. There is no standalone payment-create endpoint; booking creates a payment.

**Rules and errors.** Checkout requires a positive finite fee. Admin review requires a pending review and a paid payment. Approval marks payment `REFUND_PENDING`, creates a refund, and queues processing; rejection retains the paid state. A refund worker has five attempts with exponential backoff starting at five seconds. The webhook handles `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `refund.created`, `refund.updated`, `refund.failed`, `payment_intent.payment_failed`, and `charge.refunded`; some events are only logged. The webhook rejects missing raw body/signature or invalid signatures with 400. Request filters are Zod-checked on list endpoints; review `decision` must be `PENDING`, `REFUND_APPROVED`, or `REFUND_REJECTED`, and `adminNote` must be 5–500 characters. **TODO: verify** whether `PENDING` should be accepted as an admin decision; it is included in the enum validation.

**Implementation note.** The webhook path is registered before JSON parsing so Stripe receives a `Buffer`. Stripe checkout uses `STRIPE_SUCCESS_URL` and `STRIPE_CANCEL_URL`; the application config does not validate these at startup.

### 8.7 Prescriptions

**Purpose and user flow.** A doctor writes a diagnosis, care instructions, follow-up date, and medication list after an eligible paid consultation. Patients and doctors view prescriptions or download a PDF; administrators can list them.

**Technical flow.** (1) Zod validates the request and medication array. (2) The service loads the appointment and verifies it is paid and `INPROGRESS` or `COMPLETED`, and belongs to the current doctor. (3) It creates the prescription and medication rows. (4) Read/PDF services scope records to the patient or doctor when their role is used.

**Files.** Prescription logic is in `src/app/modules/prescription/prescription.routes.ts`, `src/app/modules/prescription/prescription.validation.ts`, `src/app/modules/prescription/prescription.controllers.ts`, `src/app/modules/prescription/prescription.services.ts`, and `src/app/modules/prescription/prescription.template.ts`.

**Data and rules.** Uses `Prescription`, `PrescriptionMedication`, `Appointment`, `Patient`, and `Doctor`. At least one and at most 50 medications are required at creation; each name, dosage, frequency, and duration is 1–100 trimmed characters. Diagnosis is 3–100 characters; instructions 5–1000. Updates replace the whole medication list when `medications` is supplied.

**Errors and implementation notes.** Invalid fields return 400, wrong doctor/appointment state returns 400, not-found records return 404. PDF routes return `application/pdf` as an attachment. The route for `GET /prescription/:id` validates the ID before authentication; both steps still apply.

### 8.8 Reviews

**Purpose and user flow.** A patient leaves one review for a doctor after a completed, paid appointment. Patients see their reviews and doctors see reviews they received, with average and star counts.

**Technical flow.** (1) Zod checks doctor UUID, rating, and comment. (2) The service loads the patient and checks for an existing patient/doctor review. (3) It finds the latest completed, paid appointment with that doctor. (4) A transaction inserts `Review` and recalculates `Doctor.averageRating`. (5) The listing calculates total/average/star buckets and returns paginated review rows.

**Files.** Review logic is in `src/app/modules/review/review.routes.ts`, `src/app/modules/review/review.validation.ts`, `src/app/modules/review/review.controllers.ts`, and `src/app/modules/review/review.services.ts`.

**Data and rules.** Uses `Review`, `Doctor`, `Patient`, and `Appointment`. Rating is 1–5, comment must not be empty, and database uniqueness enforces one review per patient/doctor and one review per appointment. Creating without an eligible appointment is 403; a duplicate is 409.

### 8.9 Health tips

**Purpose and user flow.** Doctors publish educational articles; public users browse published tips; doctors view their own tips and view totals. Authenticated users can record a tip view once.

**Technical flow.** (1) Doctor submits content; the service makes a slug from its title and stores author ID. (2) Updates can regenerate the slug and update `publishedAt`. (3) Public list searches title/excerpt/content and filters to published items. (4) View recording inserts a unique `(healthTipId,userId)` row and increments the counter only on the first view.

**Files.** Health-tip logic is in `src/app/modules/healthTip/healthTip.routes.ts`, `src/app/modules/healthTip/healthTip.validation.ts`, `src/app/modules/healthTip/healthTip.controllers.ts`, and `src/app/modules/healthTip/healthTip.services.ts`; slug helper: `src/app/utils/getSlug.ts`.

**Data and rules.** Uses `HealthTip`, `HealthTipView`, `User`, and a linked doctor profile. Content must be at least 50 characters; title 3–200; category 2–100; excerpt at most 500. Duplicate views are ignored. Only the author can update. The delete route allows doctors/admin roles, but the service scopes deletion to the current user as author. **TODO: verify** whether admin deletion should be able to remove another author's tip. The detail service does not filter out unpublished tips even though the list service does; **TODO: verify** the intended public visibility rule.

### 8.10 Administrator operations and dashboard metadata

**Purpose and user flow.** Administrators curate shared schedules and specialties, view patients/doctors/appointments/payments, and access summary data for application, patient, doctor, and admin dashboards. Super administrators manage admin accounts and assign admin roles.

**Technical flow.** Route-level role middleware checks the actor. Controllers pass query or path/body data to service functions. Services use Prisma counts, grouping, aggregates, and selected linked rows to assemble dashboard summaries; mutations update profile/account status or specialty rows transactionally where needed.

**Files.** Admin account operations are in `src/app/modules/admin/admin.routes.ts`, `src/app/modules/admin/admin.validation.ts`, `src/app/modules/admin/admin.controllers.ts`, and `src/app/modules/admin/admin.services.ts`; dashboard summaries are in `src/app/modules/meta/meta.routes.ts`, `src/app/modules/meta/meta.controllers.ts`, and `src/app/modules/meta/meta.services.ts`. Shared schedule operations use `src/app/modules/schedule/schedule.routes.ts`, `src/app/modules/schedule/schedule.controllers.ts`, and `src/app/modules/schedule/schedule.services.ts`. Specialty operations use `src/app/modules/specialities/specialities.routes.ts`, `src/app/modules/specialities/specialities.controllers.ts`, and `src/app/modules/specialities/specialities.services.ts`. Patient, doctor, appointment, and payment listing files are linked in their feature sections. Shared query handling is in `src/app/utils/queryBuilder.ts`.

**Endpoints and data.** `/admin/*`, `/meta/*`, `/schedule/*`, `/specialties/*`, admin doctor/patient/appointment/payment listing routes. These read/write user/profile state and aggregate `Appointment`, `Payment`, `Review`, `Prescription`, and report data.

**Rules and errors.** `SUPER_ADMIN` is required to create/update/delete administrator accounts; admin or super-admin can read the admin list. Account deletion routes toggle `isDeleted` and corresponding `User.status`, and reject no-op transitions. Many list endpoints use generic `QueryBuilder` filtering without a Zod query schema; **TODO: verify** the supported filter fields for those routes.

## 9. Complete API Reference

The route prefix for versioned API routes is `/api/v1`. JSON endpoints use `Content-Type: application/json`. Protected endpoints accept the `accessToken` cookie or the raw JWT in `Authorization` as described above. In the tables, `Auth + JSON` means a protected request with JSON headers; `Multipart + auth` means `multipart/form-data` and the indicated role. Example IDs and tokens are placeholders, not real values.

Successful JSON responses generally use `{"success":true,"message":"...","data":...}` and paginated responses may also include `meta`. Error envelopes are described in §11. Error lists below are potential code paths, not a promise that every listed code applies to every request. The global Redis-backed rate limiter may also return 429.

### Root, webhooks, and Google OAuth

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /` | Public; no body | No inputs. `curl http://localhost:5000/` | 200 `{ "Message":"Server is running..", "environment":"development", "uptime":"12 sec" }` | 500 unexpected server error. |
| `POST /webhook` | Stripe server; `Content-Type: application/json`, `Stripe-Signature` | Raw Stripe event bytes. Stripe calls this; do not send JSON through a client parser. | 200 `{"received":true}` after event processing. | 400 invalid raw request/signature or missing PaymentIntent ID; 500 event processing failure. |
| `POST /webhooks` | Stripe server; `Content-Type: application/json`, `Stripe-Signature` | Alias of `/webhook`; same raw Stripe event. | 200 `{"received":true}`. | 400 invalid raw request/signature or missing PaymentIntent ID; 500 event processing failure. |
| `GET /google` | Public browser redirect | No body. `curl -i http://localhost:5000/google` | Redirects to the Google OAuth consent URL. | 500 provider/configuration error. |
| `GET /api/google/callback` | Google OAuth redirect; query `code` | Example: `/api/google/callback?code=<OAUTH_CODE>` | 200 plain text `Google authorization successful! Check your backend console.` | 500 plain text `Google authorization failed`; missing/invalid code falls into this handler. |

### User and authentication routes

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/v1/user/me` | Any authenticated role; Auth + JSON | No body. `GET /api/v1/user/me` | 200 `{success:true,data:{id,email,role,...profile}}` | 403 role; 404 user/token; 500 unexpected. |
| `POST /api/v1/user/create-patient` | Public; JSON | `{name:string,email:string,password:string}`. `{"name":"A Patient","email":"patient@example.test","password":"<StrongPass1!>"}` | 201 `{success:true,message:"Patient created successfully",data:{...}}` | 400 schema; 409 duplicate email; 500 unexpected. |
| `POST /api/v1/user/create-doctor` | ADMIN or SUPER_ADMIN; Auth + JSON | Body: `name,email,password,contactNumber,address,registrationNumber,gender,appointmentFee,currentWorkingPlace,designation,qualification,specialties:string[]`; optional `experience:int>=0`. Validation runs before the role middleware. Example: `{"name":"Dr Example","email":"doctor@example.test","password":"<StrongPass1!>","contactNumber":"+8801000000000","address":"Dhaka","registrationNumber":"BMDC-12345","gender":"FEMALE","appointmentFee":800,"currentWorkingPlace":"Clinic","designation":"Consultant","qualification":"MBBS","specialties":[]}` | 201 `{success:true,message:"Doctor created successfully",data:null}` | 400 schema; 403 role; 409 duplicate email/registration number; 500 unexpected. |
| `POST /api/v1/user/create-admin` | SUPER_ADMIN; Auth + JSON | `{name,email,password,contactNumber?:string,role:"ADMIN"|"SUPER_ADMIN"}`. Example: `{"name":"Admin Example","email":"admin@example.test","password":"<StrongPass1!>","role":"ADMIN"}` | 201 `{success:true,message:"Admin created successfully",data:{...}}` | 400 schema; 403 role; 409 duplicate email; 500 unexpected. |
| `POST /api/v1/auth/login` | Public; JSON | `{email:string,password:string}`. Example: `{"email":"patient@example.test","password":"<password>"}` | 200 `{success:true,message:"User login successfull",data:{...profile}}`; sets access and refresh cookies. | 400 invalid credentials/inactive/password setup; 403 unverified; 429 rate limit; 500 unexpected. |
| `POST /api/v1/auth/google` | Public; JSON | `{token:string}` Firebase ID token. Example: `{"token":"<FIREBASE_ID_TOKEN>"}` | 200 `{success:true,message:"Google login Successfull",data:null}`; sets cookies. | 500/provider verification error; 429 global limit. **TODO: verify** intended verified state for newly created Google users. |
| `GET /api/v1/auth/refresh-token` | Refresh cookie required; no body | Cookie: `refreshToken=<JWT>`. Example: `GET /api/v1/auth/refresh-token` | 200 `{success:true,data:{accessToken:"<JWT>"}}`; sets access cookie. | 400 missing refresh token/inactive user; 500 invalid token or unexpected error as currently mapped. |
| `POST /api/v1/auth/change-password` | Any authenticated role; Auth + JSON | `{oldPassword:string,newPassword:string}`. Example: `{"oldPassword":"<old>","newPassword":"<new>"}`. No route schema. | 200 `{success:true,data:null}` | 400 old password mismatch; 404 token/user path; **TODO: verify** password validation; 500 unexpected. |
| `POST /api/v1/auth/set-password` | Intended for PATIENT; Auth + JSON. **TODO: verify** role guard; see auth notes. | `{password:string}`. Example: `{"password":"<new-password>"}`. No route schema. | 200 `{success:true,data:null}` if the guard passes. | Likely 403 due to the role argument; otherwise 400 already set, 404 user, or 500 unexpected. **TODO: verify** password validation. |
| `POST /api/v1/auth/forgot-password` | Public; JSON | `{email:string}`. Example: `{"email":"patient@example.test"}` | 200 `{success:true,message:"Email sent successfull",data:null}` | 400 unverified/inactive account; 404 account not found; email failure currently raises an app error; 500 unexpected. |
| `POST /api/v1/auth/reset-password` | Public; JSON | Query `token:string`; body `{password:string}` (non-empty). Example: `POST /api/v1/auth/reset-password?token=<RESET_JWT>` with `{"password":"<new-password>"}` | 200 `{success:true,message:"Password reset successfully",data:null}` | 400 schema; 404 user for a valid token with a missing account; 500 invalid/expired token or unexpected error. |
| `POST /api/v1/auth/verify-email/otp-send` | Public; JSON | `{email:string}`. Example: `{"email":"patient@example.test"}` | 200 `{success:true,message:"OTP send successful",data:null}` | 400 already verified; 404 missing user; 500 Redis/SMTP failure. |
| `POST /api/v1/auth/verify-email/otp-verification` | Public; JSON | `{email:string,otp:string}` where OTP is exactly six characters. Example: `{"email":"patient@example.test","otp":"123456"}` | 200 `{success:true,message:"OTP verification successfull",data:null}` | 400 invalid/expired/already-used OTP; 404 user; 500 unexpected. |
| `POST /api/v1/auth/logout` | Public; no body | No inputs. `POST /api/v1/auth/logout` | 200 `{success:true,message:"User logout successfull",data:null}`; clears both cookies. | 500 unexpected. |

### Doctors and specialties

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/v1/doctor` | Public; JSON response | Query `designation?,minFee?,maxFee?,gender?,page?,limit?,sortOrder?,sortBy?,specialty?`. Example: `?specialty=Cardiology&minFee=500&page=1&limit=10` | 200 paginated `{success:true,data:[doctors],meta:{...}}` | 400 query schema; 500 database error. |
| `GET /api/v1/doctor/all` | ADMIN or SUPER_ADMIN; Auth | Same query fields as doctor list. Example: `?page=1&limit=10` | 200 paginated doctor rows including user data. | 400 query schema; 403 role; 500 unexpected. |
| `GET /api/v1/doctor/my-doctors` | PATIENT; Auth | Query builder fields; example `?searchTerm=Dr&page=1&limit=10`. **TODO: verify** exact accepted filter keys. | 200 paginated `{success:true,data:[doctors],meta:{...}}` | 403 role; 500 unexpected. |
| `GET /api/v1/doctor/patient-records` | DOCTOR; Auth | Query uses `searchTerm`, generic filters, `sortBy`, `sortOrder`, `page`, `limit`; example `?searchTerm=patient&page=1&limit=10`. **TODO: verify** supported filters. | 200 paginated patient records. | 403 role; 500 unexpected. |
| `GET /api/v1/doctor/patient-records/:id` | DOCTOR; Auth | Path `id:UUID`; example `/patient-records/<PATIENT_UUID>` | 200 `{success:true,data:{patient,...}}` | 400 invalid UUID; 403 no appointment relationship; 404 patient; 500 unexpected. |
| `GET /api/v1/doctor/profile` | DOCTOR; Auth | No body. | 200 `{success:true,data:{doctor profile,...}}` | 403 role; 404 profile; 500 unexpected. |
| `GET /api/v1/doctor/:id` | PATIENT, DOCTOR, ADMIN, or SUPER_ADMIN; Auth | Path `id:UUID`; example `/doctor/<DOCTOR_UUID>` | 200 `{success:true,data:{doctor,reviews}}` | 400 invalid UUID; 403 role; 404 doctor; 500 unexpected. |
| `POST /api/v1/doctor/suggestion` | Public; JSON | `{text:string}` non-empty. Example: `{"text":"I have a persistent cough"}` | 200 `{success:true,data:{response,specialties,doctors}}` | 400 schema; 502 invalid/unavailable AI result; 500 unexpected. |
| `PATCH /api/v1/doctor` | DOCTOR, ADMIN, or SUPER_ADMIN; JSON or multipart; optional file `avatar` | Optional doctor profile fields: `name,contactNumber,address,experience,gender,registrationNumber,currentWorkingPlace,designation,qualification`; experience may be numeric text. Example form fields: `name=Dr Example`, `experience=8`; optional `avatar=<file>`. | 200 `{success:true,data:...}` | 400 Zod/file/provider error; 403 role; 404 doctor; 500 unexpected. **TODO: verify** admin update behavior because service looks up the doctor using the actor email. |
| `DELETE /api/v1/doctor/:id` | ADMIN or SUPER_ADMIN; Auth + JSON | Path `id:UUID`; body `{isDelete:boolean}`. Example: `{"isDelete":true}` | 200 `{success:true,data:updatedDoctor}` | 400 schema/already suspended; 403 role; 404 doctor; 500 unexpected. |
| `GET /api/v1/specialties` | Public | Query `searchTerm?,page?,limit?`; example `?searchTerm=heart&page=1&limit=10` | 200 paginated specialties. | 500 unexpected. |
| `POST /api/v1/specialties` | ADMIN or SUPER_ADMIN; Auth + JSON | `{title:string,icon:string}`. Example: `{"title":"Cardiology","icon":"<icon-url-or-name>"}` | 200 `{success:true,data:specialty}` | 400 invalid/missing fields; 403 role; 500 unexpected. |
| `PATCH /api/v1/specialties/:id` | ADMIN or SUPER_ADMIN; Auth + JSON | Path `id:UUID`; body has at least one of `{title?:string,icon?:string}`. Example: `{"title":"Cardiology"}` | 200 `{success:true,data:specialty}` | 400 schema; 403 role; 404 specialty; 500 unexpected. |
| `DELETE /api/v1/specialties/:id` | ADMIN or SUPER_ADMIN; Auth | Path `id`; no body schema. | 200 `{success:true,data:deletedSpecialty}` | 403 role; 404 specialty; 409 if a doctor is assigned; 500 unexpected. |

### Patients, medical reports, and schedules

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/v1/patient` | ADMIN or SUPER_ADMIN; Auth | QueryBuilder query (searches name/email/contact/address); example `?searchTerm=patient&page=1&limit=10`. **TODO: verify** filter whitelist. | 200 paginated patient rows with health data and visit counts. | 403 role; 500 unexpected. |
| `GET /api/v1/patient/profile` | PATIENT; Auth | No body. | 200 `{success:true,data:{patient,patientHealthData}}` | 403 role; 404 patient; 500 unexpected. |
| `GET /api/v1/patient/:id` | ADMIN or SUPER_ADMIN; Auth | Path `id:UUID`; example `/patient/<PATIENT_UUID>` | 200 `{success:true,data:{patient,lastVisit,totalVisits,lastConsultant,...}}` | 400 invalid UUID; 403 role; 404 patient; 500 unexpected. |
| `PATCH /api/v1/patient` | PATIENT; JSON or multipart; optional file `avatar` | Service reads `name?`, `contactNumber?`, `address?`, `patientHealthData?`, `medicalReport?`; body has no route schema. Example JSON fields: `{"name":"A Patient","contactNumber":"+8801000000000"}`; use multipart when sending `avatar`. | 200 `{success:true,data:{patient,patientHealthData,medicalReport}}` | 403 role; 400 upload/database errors; **TODO: verify** nested multipart encoding and accepted field constraints. |
| `DELETE /api/v1/patient/:id` | ADMIN or SUPER_ADMIN; Auth + JSON | Path `id:UUID`; body `{isDelete:boolean}`. Example `{"isDelete":true}` | 200 `{success:true,data:updatedPatient}` | 400 invalid/no-op transition; 403 role; 404 patient; 500 unexpected. |
| `GET /api/v1/medical-report/my` | PATIENT; Auth | Query `searchTerm?,page?,limit?,sortBy?,sortOrder?`; example `?searchTerm=blood&page=1&limit=10` | 200 paginated report rows. | 400 validation; 403 role; 404 patient; 500 unexpected. |
| `GET /api/v1/medical-report/:id` | PATIENT, DOCTOR, ADMIN, or SUPER_ADMIN; Auth | Path `id:UUID`; example `/medical-report/<REPORT_UUID>` | 200 `{success:true,data:report}` | 400 invalid ID; 403 patient ownership; 404 report; 500 unexpected. |
| `POST /api/v1/medical-report` | PATIENT; multipart + Auth | Text field `reportName:string` (2–200); file field `reportFile`. Example: multipart `reportName=Blood test`, `reportFile=<PDF-or-image>` | 201 `{success:true,message:"Medical report created successfully",data:report}` | 400 validation/missing file; 403 role; 404 patient; 500 Cloudinary/database error. |
| `DELETE /api/v1/medical-report/:id` | PATIENT; Auth | Path `id:UUID`; example `/medical-report/<REPORT_UUID>` | 200 `{success:true,data:null}` | 400 invalid ID; 403 not owner; 404 report; 500 Cloudinary/database error. |
| `POST /api/v1/schedule` | ADMIN or SUPER_ADMIN; Auth + JSON | `{startDate:string,endDate:string,startTime:string,endTime:string}`; date `YYYY-MM-DD`, time `HH:mm`. Example `{"startDate":"2030-04-01","endDate":"2030-04-02","startTime":"09:00","endTime":"12:00"}` | 201 `{success:true,data:[created 30-minute slots]}` | 400 schema; 403 role; 500 unexpected. Start-time-after-end-time throws an ordinary `Error` and currently maps to 500. |
| `GET /api/v1/schedule` | ADMIN or SUPER_ADMIN; Auth | Query service reads `startDate?`, `endDate?`, `sortBy?`, `sortOrder?`, `page?`, `limit?`; example `?startDate=2030-04-01&limit=30`. **TODO: verify** query validation. | 200 paginated schedules. | 403 role; 500 unexpected. |
| `GET /api/v1/doctor-schedule` | DOCTOR; Auth | Query reads `startDate?`, `endDate?`, `sortBy?`, `sortOrder?`, `page?`, `limit?`; example `?page=1&limit=30`. No Zod schema. | 200 paginated available schedules. | 403 role; 500 unexpected. **TODO: verify** input constraints. |
| `GET /api/v1/doctor-schedule/scheduled` | DOCTOR; Auth | Same query shape as available schedules. | 200 paginated assigned schedules with `isBooked`. | 403 role; 500 unexpected. **TODO: verify** input constraints. |
| `GET /api/v1/doctor-schedule/:id` | PATIENT, ADMIN, or SUPER_ADMIN; Auth | Path `id` is doctor ID; query optionally `startDate,endDate,page,limit`; example `/<DOCTOR_UUID>?page=1&limit=10`. | 200 `{success:true,data:{doctor,doctorSchedules},meta:{...}}` | 403 role; 404 doctor; 500 unexpected. **TODO: verify** ID/query schemas. |
| `POST /api/v1/doctor-schedule` | DOCTOR; Auth + JSON | `{schedules:string[]}` of schedule IDs. Example `{"schedules":["<SCHEDULE_UUID>"]}`. No Zod schema. | 201 `{success:true,data:null}` | 400 past schedule; 403 role; 404 doctor/schedule; 409 duplicate assignment; 500 unexpected. **TODO: verify** request schema. |
| `DELETE /api/v1/doctor-schedule` | DOCTOR; Auth + JSON | `{schedules:string[]}` of assigned IDs. Example `{"schedules":["<SCHEDULE_UUID>"]}`. No Zod schema. | 200 `{success:true,data:null}` | 400 empty list/no deletable slots; 403 role; 404 none assigned; 500 unexpected. **TODO: verify** request schema. |

### Appointments and payments

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/v1/appointment` | ADMIN or SUPER_ADMIN; Auth | Query service reads `searchTerm,startDate,endDate,page,limit,sortBy,sortOrder` and generic filters; example `?startDate=2030-04-01&page=1&limit=10`. **TODO: verify** allowed filter keys. | 200 paginated appointments with doctor/patient/schedule. | 403 role; 500 unexpected. |
| `GET /api/v1/appointment/my-appointments` | PATIENT or DOCTOR; Auth | `searchTerm,startDate,endDate,page,limit,sortBy,sortOrder`; example `?page=1&limit=10`. | 200 paginated appointments scoped to current patient/doctor. | 403 role; 500 unexpected. |
| `GET /api/v1/appointment/my-appointment/:id` | PATIENT or DOCTOR; Auth | Path `id:UUID`; example `/my-appointment/<APPOINTMENT_UUID>` | 200 `{success:true,data:{appointment,schedule,patient,doctor,payments}}` | 400 invalid UUID; 403 role; 404 record; 500 unexpected. |
| `POST /api/v1/appointment` | PATIENT; Auth + JSON | `{doctorId:UUID,scheduleId:UUID}`. Example `{"doctorId":"<DOCTOR_UUID>","scheduleId":"<SCHEDULE_UUID>"}` | 200 `{success:true,data:{newAppointment,paymentId,amount,session_url}}` | 400 validation, past/booked slot, or existing appointment; 403 role; 404 patient/doctor/schedule; 500 Stripe/database error. **TODO: verify** concurrent booking behavior; the service checks `isBooked` before updating it. |
| `POST /api/v1/appointment/:appointmentId/join` | DOCTOR or PATIENT; Auth | Path `appointmentId:UUID`; example `/appointment/<APPOINTMENT_UUID>/join` | 200 `{success:true,data:{meetingLink:string|null}}` | 400 not owner/not paid/wrong status/outside window; 403 role; 404 appointment; 409 concurrent join state; 500 unexpected. |
| `PATCH /api/v1/appointment/status/:id` | ADMIN, SUPER_ADMIN, or DOCTOR; Auth + JSON | Path `id:UUID`; body `{status:AppointmentStatus}`. Example `{"status":"CANCELED"}` | 200 `{success:true,data:appointment}` | 400 invalid transition; 403 role/doctor ownership; 404 appointment; 409 status race; 500 unexpected. |
| `GET /api/v1/payment/my-payments` | PATIENT; Auth | Query: `searchTerm?,status?:PaymentStatus,startDate?,endDate?,page?:digits,limit?:digits,sortBy?,sortOrder?:asc|desc`; example `?status=PAID&page=1&limit=10` | 200 `{success:true,data:{paid,due,transactions,payments},meta:{...}}` | 400 query schema; 403 role; 404 patient; 500 unexpected. |
| `GET /api/v1/payment/all` | ADMIN or SUPER_ADMIN; Auth | Same payment list query. Example `?status=PAID&page=1&limit=20` | 200 `{success:true,data:{payments,stats},meta:{...}}` | 400 query schema; 403 role; 500 unexpected. |
| `GET /api/v1/payment/reviews` | ADMIN or SUPER_ADMIN; Auth | Query: `searchTerm?,status?:PaymentReviewStatus,startDate?,endDate?,page?,limit?,sortBy?,sortOrder?:asc|desc`; example `?status=PENDING&page=1` | 200 paginated payment-review rows. | 400 query schema; 403 role; 500 unexpected. |
| `PATCH /api/v1/payment/review/:reviewId` | ADMIN or SUPER_ADMIN; Auth + JSON | Path `reviewId:UUID`; body `{decision:PaymentReviewStatus,adminNote:string(5..500)}`. Example `{"decision":"REFUND_APPROVED","adminNote":"Refund approved after review"}` | 200 `{success:true,data:null}` | 400 schema; 403 role; 404 review; 409 already processed/payment not eligible; 500 refund queue error. |
| `GET /api/v1/payment/my-earnings` | DOCTOR; Auth | Payment query shape above. Example `?startDate=2030-01-01&page=1&limit=10` | 200 `{success:true,data:{totalEarnings,totalPaidPayments,last7DaysEarnings,lastMonthEarnings,last6MonthsEarningsChart,payments},meta:{...}}` | 400 query schema; 403 role; 500 unexpected. |
| `GET /api/v1/payment/refunds` | PATIENT, ADMIN, or SUPER_ADMIN; Auth | Query `searchTerm?,status?:RefundStatus,page?,limit?,sortBy?,sortOrder?:asc|desc`; example `?status=PENDING&page=1` | 200 paginated refunds. | 400 query schema; 403 role; 500 unexpected. |
| `GET /api/v1/payment/:paymentId/invoice` | PATIENT, ADMIN, or SUPER_ADMIN; Auth | Path `paymentId:UUID`; example `/payment/<PAYMENT_UUID>/invoice` | 200 binary PDF attachment `invoice-<paymentId>.pdf`, `Content-Type: application/pdf`. | 400 not the requesting patient's payment; 403 role; 404 payment; 500 PDF error. |

### Prescriptions, reviews, health tips, and metadata

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/v1/prescription` | ADMIN or SUPER_ADMIN; Auth | QueryBuilder pagination/filter fields; example `?page=1&limit=10`. **TODO: verify** filter whitelist. | 200 `{success:true,data:[prescriptions],meta:{...}}` | 403 role; 500 unexpected. |
| `GET /api/v1/prescription/my-prescriptions` | DOCTOR or PATIENT; Auth | Query reads search term/page/limit/sort fields; example `?searchTerm=patient&page=1&limit=10`. | 200 paginated prescriptions scoped to current user. | 403 role; 500 unexpected. |
| `GET /api/v1/prescription/:id/pdf` | PATIENT, DOCTOR, ADMIN, or SUPER_ADMIN; Auth | Path `id:UUID`; example `/prescription/<PRESCRIPTION_UUID>/pdf` | 200 binary PDF attachment. | 400 patient/doctor ownership; 403 role; 404 prescription; 500 PDF error. |
| `GET /api/v1/prescription/:id` | DOCTOR or PATIENT; Auth | Path `id:UUID`; example `/prescription/<PRESCRIPTION_UUID>` | 200 `{success:true,data:{prescription,appointment,medications,...}}` | 400 invalid UUID; 403 role; 404 scoped prescription; 500 unexpected. |
| `POST /api/v1/prescription` | DOCTOR; Auth + JSON | `{appointmentId:UUID,diagnosis:string(3..100),instructions:string(5..1000),followUpDate?:ISO datetime,medications:[{name,dosage,frequency,duration}]}`; 1–50 medications, each string 1–100. | 201 `{success:true,data:prescription}` | 400 validation, unpaid/wrong appointment state; 403 role; 404 appointment; 500 unexpected. |
| `PATCH /api/v1/prescription/:id` | DOCTOR; Auth + JSON | Path `id:UUID`; optional fields same as create. Example `{"instructions":"Take with food"}` | 200 `{success:true,data:null}` | 400 schema/wrong doctor; 403 role; 404 prescription; 500 unexpected. |
| `GET /api/v1/review/my-reviews` | PATIENT or DOCTOR; Auth | Query `page?,limit?,sortOrder?,sortBy?`; example `?page=1&limit=10` | 200 `{success:true,data:{totalReviews,averageRating,ratingCounts,reviews},meta:{...}}` | 403 role; 500 unexpected. |
| `POST /api/v1/review` | PATIENT; Auth + JSON | `{doctorId:UUID,rating:number(1..5),comment:string(non-empty)}`. Example `{"doctorId":"<DOCTOR_UUID>","rating":5,"comment":"Helpful consultation"}` | 201 `{success:true,data:null}` | 400 schema; 403 no completed paid appointment; 409 already reviewed; 404 patient/doctor; 500 unexpected. |
| `GET /api/v1/health-tip/my` | DOCTOR; Auth | Query reads search/category/page/limit/sort fields; example `?page=1&limit=10` | 200 `{success:true,data:{stats,tips},meta:{...}}` | 403 role; 500 unexpected. |
| `GET /api/v1/health-tip` | Public | Query `searchTerm?,category?,page?,limit?,sortOrder?,sortBy?`; example `?category=Nutrition&page=1&limit=10` | 200 paginated published tips. | 400 query schema; 500 unexpected. |
| `GET /api/v1/health-tip/:slug` | Public | Path `slug:string`; example `/health-tip/healthy-habits` | 200 `{success:true,data:tip-or-null}` | 400 path schema; 500 unexpected. **TODO: verify** published-only visibility; service currently does not filter the detail record by publication state. |
| `POST /api/v1/health-tip` | DOCTOR; Auth + JSON | `{title:string(3..200),category:string(2..100),excerpt:string(max 500),content:string(min 50),icon?:string,isPublished?:boolean}`. | 201 `{success:true,data:healthTip}` | 400 schema; 403 role; 409 duplicate slug; 500 unexpected. |
| `POST /api/v1/health-tip/:id/view` | DOCTOR, PATIENT, ADMIN, or SUPER_ADMIN; Auth | Path `id:UUID`; no body. Example `/health-tip/<TIP_UUID>/view` | 200 `{success:true,data:{counted:boolean}}` | 400 invalid ID; 403 role; 500 for a missing/unpublished tip (the service throws an untyped error). |
| `PATCH /api/v1/health-tip/:slug` | DOCTOR; Auth + JSON | Path `slug`; optional fields from health-tip creation. Example `{"isPublished":false}` | 201 `{success:true,data:healthTip}` | 400 schema; 403 role; 404 missing/non-owned tip; 409 slug conflict; 500 unexpected. |
| `DELETE /api/v1/health-tip/:slug` | DOCTOR, ADMIN, or SUPER_ADMIN; Auth | Path `slug`; no body. | 200 `{success:true,data:null}` | 400 invalid slug; 403 role; 404 missing/non-owned tip; 500 unexpected. |
| `GET /api/v1/meta/app` | Public | No inputs. | 200 `{success:true,data:{doctorsCount,specialtiesCount,totalDoctorsAvgRatings,patientsCount,appointmentsCount}}` | 500 unexpected. |
| `GET /api/v1/meta/admin` | ADMIN or SUPER_ADMIN; Auth | No inputs. | 200 `{success:true,data:{stats,monthlyRevenue,appointmentCountsByStatus,recentAppointments,topPerformingDoctors}}` | 403 role; 500 unexpected. |
| `GET /api/v1/meta/patient` | PATIENT; Auth | No inputs. | 200 `{success:true,data:{stats,upcomingAppointments,healthSummary,recentPrescriptions}}` | 403 role; 404 patient; 500 unexpected. |
| `GET /api/v1/meta/doctor` | DOCTOR; Auth | No inputs. | 200 `{success:true,data:{appointmentCount,reviewCount,averageRating,pendingAppointmentCount,...}}` | 403 role; 404 doctor; 500 unexpected. |

### Administrator routes

| Method and URL | Access / headers | Params, query, body; example request | Success response | Errors |
| --- | --- | --- | --- | --- |
| `GET /api/v1/admin` | ADMIN or SUPER_ADMIN; Auth | QueryBuilder fields; searches email and supports pagination/sorting. Example `?searchTerm=admin&page=1&limit=10`. **TODO: verify** filter whitelist. | 200 `{success:true,data:[admins],meta:{...}}` | 403 role; 500 unexpected. |
| `PATCH /api/v1/admin/:userId` | SUPER_ADMIN; Auth + JSON | Path `userId`; body `{name:string(min 3),contactNumber?:string(10..20),role:"ADMIN"|"SUPER_ADMIN"}`. Example `{"name":"Admin Example","role":"ADMIN"}` | 200 `{success:true,data:updatedUser}` | 400 schema; 403 role; 404 user/admin; 500 unexpected. |
| `DELETE /api/v1/admin/:adminId` | SUPER_ADMIN; Auth + JSON | Path `adminId:UUID`; body `{isDelete:boolean}`. Example `{"isDelete":true}` toggles deleted/active. | 200 `{success:true,data:updatedAdmin}` | 400 schema or no-op transition; 403 role; 404 admin; 500 unexpected. |

The routes above account for each route registered in `src/app.ts`, `src/app/routes/index.ts`, and the feature route files. Request schemas and response shapes marked `TODO: verify` are not fully specified by the attached runtime validation or handler code.

## 10. Middleware

| Middleware or app handler | What it does | Where it applies |
| --- | --- | --- |
| `express.raw({type:"application/json"})` | Preserves Stripe's raw JSON bytes for signature verification. | `POST /webhook` and `POST /webhooks`, before JSON parsing. |
| `cors` | Allows `FRONTEND_URL` and credentials. | General Express requests after webhook registration. |
| `cookieParser` | Parses cookie headers into `req.cookies`. | General routes. |
| `express.json` and `express.urlencoded` | Parse JSON and URL-encoded request bodies. | General routes after webhook registration. |
| `createRateLimitMiddleware(rateLimitConfig.global)` | Counts requests in Redis by client IP; current limit is 5 per 15,000 ms. Adds `X-RateLimit-*` headers and can return 429. | Mounted before Google OAuth, `/api/v1`, and `/`. Stripe webhook routes are registered before it. |
| `authentication(...roles)` | Verifies access JWT, checks the user is verified/active, and checks role. | Explicitly attached per protected feature route. |
| `validateRequest(schema)` | Zod-parses `body`, `query`, and `params`; assigns parsed `body` back to `req.body`. | Only routes that list it in their route definition. |
| `multerUpload.single(field)` | Stores the selected upload in Cloudinary and exposes it as `req.file`. | Doctor/patient profile updates (`avatar`) and medical report creation (`reportFile`). |
| `globalErrorHandler` | Maps AppError, Zod, and Prisma errors to JSON; attempts to clean uploaded Cloudinary files on failure. | Registered after the API and root route. |
| `notFound` | Returns a JSON 404 for unmatched paths. | Last app middleware. |

`rateLimitConfig.auth` and `rateLimitConfig.api` are defined in `src/app/config/rateLimit.ts`, but the current app mounts only the `global` configuration. The custom rate limiter's Redis-error comment says “fail open,” but the catch calls `next(err)`, which forwards the error to the global error handler instead of continuing the request. **TODO: verify** intended behavior during Redis outages.

## 11. Validation and Error Handling

Zod schemas live alongside feature modules. The `validateRequest` middleware passes `{body,query,params}` to `schema.parseAsync`. Zod errors become HTTP 400 with `message: "Zod Error"` and an `errorSources` array containing a path and message. The route inventory above calls out routes that do not attach Zod validation; they rely on service checks, Prisma, or TypeScript assumptions instead.

Most controller JSON responses are produced by `sendResponse`:

```json
{
  "success": true,
  "message": "Resource retrieved successfully",
  "meta": { "total": 1, "page": 1, "limit": 10, "totalPages": 1 },
  "data": []
}
```

`meta` is omitted when undefined. The global error response is:

```json
{
  "success": false,
  "message": "Readable error message",
  "errorSources": [],
  "err": null,
  "stack": null
}
```

In development, `err` and `stack` contain details; in production they are `null`. Prisma known errors map unique constraint `P2002` to 409, missing record `P2025` to 404, and foreign-key constraint `P2003` to 400. Other known Prisma errors default to 400; initialization/unknown errors become 500. The not-found middleware uses a different response shape: `{success:false,message:"API NOT FOUND!",error:{path,message}}`. The rate limiter returns 429 with `retryAfter` and rate-limit headers.

Some services throw ordinary `Error` rather than `AppError` for domain failures; those errors do not automatically receive a client-specific status and can become 500. See the TODO notes in the endpoint and feature sections for routes that need clearer validation/error contracts.

## 12. Security Measures

Implemented controls visible in the code:

- Passwords are hashed with `bcryptjs`; comparisons use `bcrypt.compare`.
- Access and refresh tokens are signed with separate secrets. Tokens are set in HTTP-only cookies.
- Production cookies use `secure: true`, `sameSite: "none"`, and the fixed domain `.doctorsheba.org`; development cookies use `secure: false`, `sameSite: "lax"`, and no explicit domain.
- CORS allows the configured `FRONTEND_URL` and credentials.
- Role middleware checks account verification and active status before passing a request to a protected handler.
- Stripe webhook signatures are validated against the configured signing secret.
- OTP values expire in Redis after two minutes and are deleted after successful verification.
- A global Redis-backed request limit is configured.
- Zod trims or constrains selected inputs; failed upload requests attempt Cloudinary cleanup.

The code does not install or mount Helmet, a general request sanitizer, or a CSRF middleware. Tokens are not stored/revoked in a server-side session table, and logout only clears cookies. The `Authorization` header handling expects a raw token as currently written. Use HTTPS in deployment and protect all database, Redis, provider credentials, and server logs. The Google OAuth callback logs the returned refresh token to the backend console; restrict access to those logs and remove that logging before production use.

## 13. Third-Party Integrations

| Integration | Configuration and use |
| --- | --- |
| PostgreSQL / Prisma | `DATABASE_URL`; Prisma adapter-pg in `src/app/shared/prisma.ts`; schema and migrations under `prisma/`. |
| Redis | `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASS`; used by the startup connection, rate limit counter, OTP storage, and BullMQ. |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL`; appointment booking creates Checkout sessions; `/webhook` and `/webhooks` handle signed events; refund worker processes refunds. |
| Cloudinary | `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_API_SECRET`; Multer Cloudinary storage handles `avatar` and `reportFile`. A PDF-buffer upload helper exists but is not called elsewhere in the current source. |
| SMTP | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`; Nodemailer uses a secure transport and EJS templates `verifyEmail.ejs` and `forgotPassword.ejs`. |
| Firebase Admin | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`; verifies Firebase ID tokens posted to `/auth/google`. |
| Google Calendar and Meet | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_REFRESH_TOKEN`, `GOOGLE_CALENDAR_ID`; OAuth routes are `/google` and `/api/google/callback`; workers create Calendar events and Meet links. |
| AI provider | `OPEN_AI_API_KEY`; `src/app/config/openAi.ts` uses the OpenAI SDK with `https://api.groq.com/openai/v1` as its base URL. The doctor suggestion service requests model `openai/gpt-oss-20b`. |

The OAuth callback URL configured with Google must resolve to `GET /api/google/callback` at this backend. The authorization route requests Calendar event and Meet space settings scopes. Background meeting creation expects valid OAuth credentials and a reachable Redis worker.

## 14. Testing

No automated test files or test script are present in the repository. `package.json` provides only `dev`, `build`, and `start`. There is currently no documented automated coverage for routes, services, database rules, or provider webhooks.

## 15. Deployment

1. Provision PostgreSQL and Redis, then configure every required environment variable from §5 in the runtime environment. Keep secrets outside the repository.
2. Configure Stripe success/cancel browser destinations and register both webhook aliases if needed; configure Stripe to send the events the webhook handler processes.
3. Configure Google OAuth with the deployed backend callback `/api/google/callback`, and make a refresh token available for background Calendar/Meet operations.
4. Install dependencies and compile the application:

   ```bash
   pnpm install --frozen-lockfile
   pnpm exec prisma migrate deploy
   pnpm build
   pnpm start
   ```

5. Set `NODE_ENV=production`, expose the configured `PORT` behind HTTPS, and configure the frontend origin to match `FRONTEND_URL`. The app sets `trust proxy` to one hop and production cookies to `.doctorsheba.org`; deployments on a different domain need the cookie-domain code adjusted.
6. Monitor process logs and Redis/PostgreSQL/provider health. The server handles `SIGTERM`/`SIGINT` by closing its HTTP server, workers/queues, and Redis client, with a 25-second shutdown timeout.

The checked-in `Dockerfile` uses Node 22 Alpine, exposes port 5000, and starts `pnpm dev`; it is a development-style container rather than a production build image. **TODO: verify** and create a production container command/image if Docker is the intended deployment target.

## 16. Common Issues and Troubleshooting

| Symptom | Checks |
| --- | --- |
| Server exits before listening | `src/server.ts` connects to Redis first. Check Redis host/port/auth and that required environment names are present. |
| Prisma cannot connect or client is missing | Check `DATABASE_URL`, run `pnpm exec prisma generate`, and apply migrations with `pnpm exec prisma migrate dev` locally or `migrate deploy` in deployment. |
| CORS or cookies fail in browser | Set `FRONTEND_URL` to the exact frontend origin. In production cookies require HTTPS, use `SameSite=None`, and are scoped to `.doctorsheba.org`. |
| Stripe reports invalid signature | Ensure webhook requests reach `/webhook` or `/webhooks` with raw JSON bytes and the matching `STRIPE_WEBHOOK_SECRET`. Do not parse/re-serialize the body before signature verification. |
| Checkout does not redirect correctly | Set `STRIPE_SUCCESS_URL` and `STRIPE_CANCEL_URL`; these names are not validated on startup. |
| Email or OTP flow fails | Check SMTP host/port/user/password/from, TLS support on the configured port, and Redis availability for the two-minute OTP value. |
| Firebase private key fails to parse | Set `FIREBASE_PRIVATE_KEY` with escaped `\n` line breaks. The Firebase config converts them to real newlines. |
| Google meeting links are not created | Check Google OAuth redirect URL, scopes, refresh token, selected Calendar ID, Redis workers, and Google API permissions. Meeting creation is asynchronous after payment. |
| Protected endpoint says token missing | Send the `accessToken` cookie or provide the raw token in `Authorization` (the current middleware does not strip `Bearer `). |
| Rate limiting returns 429 | The active global limit is five requests per fifteen seconds per detected client IP. Check proxy forwarding and the `trust proxy` setting. |

## 17. Possible Future Improvements

- Add automated tests for validation, access control, appointment transitions, webhook idempotency, and refund recovery.
- Add Zod schemas to currently unvalidated route bodies and query strings; document stable filter allowlists.
- Make environment validation reflect truly optional integrations and validate checkout redirect URLs at startup.
- Provide a safe, configurable first-admin bootstrap process and a documented seed command.
- Make account verification behavior explicit for doctor/admin registration and Firebase-created users.
- Add production security headers and a CSRF strategy suited to cookie-authenticated requests.
- Add production Docker build stages and run the compiled `dist` server rather than the dev watcher.
- Align response/error shapes and explicit status codes across all routes.
- Remove refresh-token logging from the Google OAuth callback and keep provider credentials out of logs.

## 18. Author and License

- **Author:** Asraful (from `package.json`)
- **License:** MIT (from `package.json`)
- **Repository reference in the previous README:** [health-care-server](https://github.com/asrafulsgit/health-care-server)
