# MediBook

A doctor appointment booking system for a clinic: patients find a doctor and book a
free slot, doctors publish their weekly hours and accept or decline requests, and an
admin approves the doctors who are allowed to appear at all.

Tech stack — MongoDB, Express 5, React 19, Node 22.

---

## Contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [How a few things work](#how-a-few-things-work)
- [Running it locally](#running-it-locally)
- [Environment variables](#environment-variables)
- [Deployment](#deployment)
- [API](#api)
- [Project layout](#project-layout)

---

## What it does

**Patients**
- Search doctors by name, specialization or city
- See a doctor's real free slots for a chosen day and book one
- Cancel a booking, and keep a history of past appointments
- Store blood group, allergies, conditions and an emergency contact, which the
  doctor sees alongside the appointment
- Ask an assistant about the clinic and their own appointments

**Doctors**
- Set weekly working blocks, each with its own slot length
- Book time off, whole days or part of a day, and see how many confirmed
  appointments that would affect before saving
- Accept or decline requests, mark appointments done, and see the day's running order
- Keep a profile: specialization, qualification, fee, clinic address, certificates

**Admin**
- Review and approve or reject doctor signups, with their uploaded certificates
- Deactivate and reactivate accounts

Admins cannot read appointments. That was a deliberate removal: there is no
operational reason for an administrator to see who booked whom.

---

## Tech stack

| | |
|---|---|
| **Frontend** | React 19, Vite 7, Tailwind CSS 4, shadcn/ui (Base UI), TanStack Query 5, React Router 7, axios |
| **Backend** | Node 22, Express 5, Mongoose 9, Zod 4 |
| **Database** | MongoDB Atlas |
| **Auth** | Server sessions — `express-session` + `connect-mongo`, httpOnly cookie |
| **Uploads** | Cloudinary via multer |
| **Email** | Nodemailer |
| **Assistant** | Cohere embeddings for retrieval, Groq for tool-calling |
| **Deployment** | Docker Compose, nginx, EC2 |

---

## How a few things work

### Slots are computed, never stored

There is no `slots` collection. When a patient asks for a day, the server builds the
slots from the doctor's weekly blocks and subtracts what is already booked, any time
off covering that date, and anything already in the past.

Storing generated slots would mean keeping them in step with every change to a
doctor's hours, every booking, every cancellation and every leave entry. Deriving
them removes that entire class of bug: there is one source of truth and it is the
doctor's schedule.

### Double booking is prevented by the database, not by a check

```js
{ doctor: 1, date: 1, startTime: 1 }   // unique
partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } }
```

"Check whether the slot is free, then insert" is a race: two requests can both pass
the check before either writes. A unique index makes the database reject the second
write no matter how close together they arrive.

It is *partial* so that cancelled and completed appointments are excluded — otherwise
a cancelled 10:00 slot could never be rebooked.

### Times belong to the clinic, not to the server

Atlas and the host run in UTC. The clinic does not. Working out "today" or "has this
slot passed" from the server clock is wrong by five and a half hours, which is enough
to let someone book a 9:00 am slot at 1:30 in the afternoon.

Every time decision goes through `clinicNow()`, which reads the current date and
minute in `Asia/Kolkata`. Bookings also need `MIN_LEAD_MINUTES` of notice, so a slot
cannot be taken as it begins.

### Appointments keep a copy of what they cost

An appointment stores `doctorSnapshot` — the specialization and fee at the time of
booking. A doctor who raises their fee should not retroactively change what a past
visit says it cost.

### Doctors stay hidden until their profile is complete

A doctor is only listed to patients once specialization, qualification, city, clinic
address, experience and fee are filled in. The check treats the number fields as
numbers rather than truthy values, so a fee of 0 or a first-year doctor with 0 years
counts as filled in rather than missing.

### Accounts are deactivated, not deleted

Removing a user would orphan their appointments. `isActive: false` keeps the history
readable and makes the action reversible.

---

## Running it locally

**Requires:** Node 22+, a MongoDB connection string, and a Cloudinary account for
certificate uploads.

```bash
git clone <repo-url>
cd MediBook
```

**Backend**

```bash
cd backend
npm install
cp .env.example .env     # then fill it in
npm run seed:admin       # creates the first admin from ADMIN_* vars
npm run server           # http://localhost:4000
```

**Frontend**

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

The Vite dev server proxies `/api` to `localhost:4000`, so the browser sees a single
origin in development too and the session cookie behaves the same way it does in
production.

---

## Environment variables

All backend. The frontend needs none — it calls `/api` on its own origin.

| Variable | What it is |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `PORT` | Port Express listens on (default 4000) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Public URL of the site. Used for CORS and for password reset links |
| `SESSION_SECRET` | Secret used to sign the session cookie |
| `COOKIE_SECURE` | `true` only when the site is served over HTTPS |
| `ADMIN_NAME` | Display name for the seeded admin (defaults to `Admin`) |
| `ADMIN_EMAIL` | Seeded admin login |
| `ADMIN_PASSWORD` | Seeded admin password |
| `ADMIN_PHONE_NUMBER` | Seeded admin phone |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account |
| `CLOUDINARY_API_KEY` | Cloudinary key |
| `CLOUDINARY_API_SECRET` | Cloudinary secret |
| `GMAIL_USER` | Mailbox used to send password reset mail |
| `GMAIL_PASS` | App password for that mailbox |
| `COHERE_API_KEY` | Embeddings for the assistant |
| `GROQ_API_KEY` | Model used by the assistant |
| `GROQ_MODEL` | Which Groq model to call |

---

## Deployment

Frontend on **Vercel**, backend on **Render**, database on **MongoDB Atlas**.

```
   browser -> medibook.vercel.app
                 |
                 |  /api/*  rewritten by Vercel
                 v
          medibook-api.onrender.com  ->  MongoDB Atlas
```

Vercel rewrites `/api/*` to the Render service rather than the browser calling
Render directly. That is the important part: the browser only ever talks to one
origin, so the session cookie stays a first-party cookie. Calling Render straight
from the page would make every request cross-site, which would need
`SameSite=None`, a CORS preflight on each call, and would still be at the mercy of
browser third-party cookie rules.

### Backend (Render)

`render.yaml` is a blueprint — point Render at the repo and it reads the service
definition. Secrets are declared `sync: false`, so Render prompts for them instead
of them living in the repo.

Set `COOKIE_SECURE=true` (already in the blueprint). Both hosts serve HTTPS, so the
cookie must be marked secure or the browser discards it.

Set `CLIENT_URL` to the Vercel URL once you have it — password reset emails use it
to build their links.

**Atlas:** Render's outbound IPs are not fixed on the free plan, so allow `0.0.0.0/0`
in Network Access. Access is still gated by the connection string credentials.

**Seeding the admin:** there is no signup route for admins. Run it once from the
Render shell, or locally against the same `MONGODB_URI`:

```bash
npm run seed:admin
```

### Frontend (Vercel)

Set the project's **Root Directory** to `frontend`. Vercel detects Vite and runs
`npm run build`.

Then edit `frontend/vercel.json` and replace the placeholder host with the real
Render URL:

```json
"destination": "https://medibook-api.onrender.com/api/:path*"
```

No environment variables are needed. `api/client.js` falls back to `/api`, which is
what the rewrite expects.

### Free tier behaviour worth knowing

A free Render service sleeps after about 15 minutes idle, and the next request
wakes it, which takes the better part of a minute. The first load of a demo after a
quiet spell will look broken when it is only cold. Hitting `/api/health` before
showing it to anyone wakes it in advance.

### Running the whole thing in Docker instead

The repo also carries a container setup — nginx serves the build and proxies `/api`
to the backend over a private network, with only port 80 published. It is the same
single-origin shape as above and runs anywhere Docker does, including a plain EC2
instance:

```bash
cp backend/.env.example backend/.env    # fill it in
docker compose up -d --build
```

Leave `COOKIE_SECURE` unset there until the host serves HTTPS — over plain http a
secure cookie is discarded and logins silently fail to stick.

---

## API

31 endpoints under `/api`. Session cookie required unless marked public.

| Method | Route | Who |
|---|---|---|
| `POST` | `/auth/signup/patient` | public |
| `POST` | `/auth/signup/doctor` | public, multipart |
| `POST` | `/auth/login` | public |
| `POST` | `/auth/logout` | any |
| `GET` | `/auth/me` | any |
| `POST` | `/auth/forgot-password` | public |
| `POST` | `/auth/reset-password` | public |
| `GET` | `/doctors` | public |
| `GET` | `/doctors/:id` | public |
| `GET` | `/doctors/:id/slots` | public |
| `GET` | `/doctors/profile` | doctor |
| `PATCH` | `/doctors/profile` | doctor |
| `PATCH` | `/doctors/profile/availability` | doctor |
| `GET` | `/doctors/profile/time-off/conflicts` | doctor |
| `PATCH` | `/doctors/profile/time-off` | doctor |
| `GET` | `/doctors/patients` | doctor |
| `POST` | `/appointments` | patient |
| `GET` | `/appointments/patient` | patient |
| `GET` | `/appointments/doctor` | doctor |
| `PATCH` | `/appointments/:id/status` | patient / doctor |
| `GET` | `/patient/profile` | patient |
| `PATCH` | `/patient/profile` | patient |
| `GET` | `/notifications` | any |
| `PATCH` | `/notifications/:id/read` | any |
| `GET` | `/admin/doctors/pending` | admin |
| `PUT` | `/admin/doctors/:id/approve` | admin |
| `PUT` | `/admin/doctors/:id/reject` | admin |
| `GET` | `/admin/users` | admin |
| `DELETE` | `/admin/users/:id` | admin |
| `PUT` | `/admin/users/:id/reactivate` | admin |
| `POST` | `/chat` | patient / doctor |

List endpoints take `?page` and `?limit`. Appointment lists also take `?status` and
`?upcoming=true`, which returns only appointments still to come, nearest first.

Every request body is validated with Zod before it reaches a controller. Auth,
login and password reset are rate limited separately from the rest of the API.

---

## Project layout

```
backend/
  config/        db, session, cloudinary, scheduling defaults
  controllers/   request handlers
  middleware/    auth, validation, rate limits, errors
  models/        Mongoose schemas
  routes/        route definitions
  utils/         slot engine, doctor visibility, pagination
  scripts/       admin + knowledge base seeding

frontend/src/
  api/           one module per backend resource
  components/    common/, layout/, doctor/, ui/ (shadcn)
  context/       auth provider
  hooks/         prefetching, debounce
  lib/           query client, query keys, shared query options
  pages/         auth/, patient/, doctor/, admin/, shared/
  utils/         date and time helpers
```
