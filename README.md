# Incident Tracker

A small MERN app for logging and resolving production incidents. I built it for
the Frigga Cloud Labs Software Developer Intern assessment.

## The problem

When something breaks in production, teams often track it in chat threads and
lose the context a few days later: who was handling it, what was tried, how long
it took. Incident Tracker gives a team one place to record an incident, assign
it, move it through a clear status workflow and keep a timeline of notes. A
dashboard shows how many incidents are open and how long they take to resolve.

## Features

- Create, view, edit and delete incidents (title, service, severity P0-P3,
  description, assignee)
- Status workflow: open → investigating → resolved. The server rejects invalid
  jumps (for example resolved → investigating)
- Timeline notes on each incident
- Dashboard with counts by status and average resolution time
- Filter by status and severity, and search by title
- Validation on both client and server, consistent JSON error responses, and a
  404 page

## Tech stack

MongoDB Atlas, Express 5, React 19 (Vite), Node.js, Mongoose, Axios, React
Router, Jest and Supertest.

## Architecture

```
client (React)  --HTTP/JSON-->  server (Express)  --Mongoose-->  MongoDB
pages, components, services     routes → controllers → models
                                middleware (error handler)
```

- `server/src/models`: Mongoose schema with enums, indexes and a pre-save hook
  that sets `resolvedAt` when an incident is resolved
- `server/src/controllers`: request handling, input whitelisting and query
  validation
- `server/src/routes`: endpoint mapping
- `server/src/middleware`: central error handler
- `client/src/services/api.js`: all API calls in one place
- `client/src/pages` and `client/src/components`: Home, incident detail, and
  small reusable pieces (filters, table, form, timeline, badges)

A design choice worth noting: timeline notes are embedded inside the incident
document rather than stored in a separate collection. Notes belong to one
incident and are always read with it, so a single query returns everything.

### API

| Method | Endpoint                            | Purpose                        |
| ------ | ----------------------------------- | ------------------------------ |
| POST   | /api/incidents                      | Create an incident             |
| GET    | /api/incidents?status=&severity=&q= | List with optional filters     |
| GET    | /api/incidents/stats                | Dashboard numbers              |
| GET    | /api/incidents/:id                  | Get one incident               |
| PUT    | /api/incidents/:id                  | Update fields                  |
| PATCH  | /api/incidents/:id/status           | Change status (rules enforced) |
| POST   | /api/incidents/:id/notes            | Add a timeline note            |
| DELETE | /api/incidents/:id                  | Delete an incident             |

Errors come back as `{ "message": "..." }` with status 400, 404 or 500.

## Setup

You need Node.js 18 or newer and a MongoDB connection string (a free MongoDB
Atlas cluster works, or a local MongoDB).

```bash
git clone https://github.com/08sakshii/incident-tracker.git
cd incident-tracker
```

**Backend**

```bash
cd server
npm install
```

Create `server/.env` from the example file (`copy .env.example .env` on Windows,
`cp .env.example .env` on Mac/Linux) and set your own `MONGO_URI`:

```
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/incident-tracker?retryWrites=true&w=majority
```

**Frontend**

```bash
cd client
npm install
```

Optionally copy `client/.env.example` to `client/.env` if the API is not on
`http://localhost:5000/api`.

## Running the app

Open two terminals:

```bash
# terminal 1
cd server
npm run dev        # API on http://localhost:5000

# terminal 2
cd client
npm run dev        # app on http://localhost:5173
```

Then open http://localhost:5173. You can check the API alone at
http://localhost:5000/api/health.

## Tests

```bash
cd server
npm test
```

The 12 API tests use a separate database (`incident-tracker-test`) on the same
cluster and clean up after themselves. They cover creating incidents, validation
errors, filtering, a query-injection attempt, status transitions, notes, delete
and stats.

## Screenshots

**Dashboard: stats, filters and incident table**

![Dashboard](docs/dashboard.png)

**Create incident form**

![Create incident](docs/create-incident.png)

**Incident detail: status buttons and timeline**

![Incident detail](docs/incident-details.png)

## Demo video

[Watch the demo video on Google Drive](https://drive.google.com/file/d/12I1jfaYYKkqYi7BPQNwuDLWQKvxuDlP0/view?usp=sharing)

The walkthrough covers creating an incident, a validation error, adding notes,
changing status (including a rejected transition), and filtering.

## Known limitations

- No login or user accounts. "Assignee" and "author" are plain text
- The incident list has no pagination
- The frontend has no automated tests; I tested it manually
- CORS is open and there is no rate limiting, which is fine for local use but
  not for production
- The tests need a reachable MongoDB and run with `--forceExit`
- My Atlas cluster allows connections from any IP for convenience; this should
  be restricted in a real deployment

## How I used Code0

I used the Code0 VS Code extension mainly on the backend. The full log, with
prompts and details, is in [CODE0_LOG.md](CODE0_LOG.md). Four tasks:

### 1. Incident model (Mongoose schema)

- **How it helped:** Drafted the schema with enums, validation messages and an
  embedded timeline, which saved setup time.
- **What I verified:** Read the file against my requirements and checked that
  the indexes it claimed to add actually existed.
- **Outcome:** It had used an `indexes` option that Mongoose ignores, and the
  `createdAt` order was wrong. I replaced it with `schema.index()` calls.

### 2. App wiring and server bootstrap

- **How it helped:** Mounted the incident routes and added the error middleware.
- **What I verified:** Opened the files and ran the app. `/api/health` returned
  "Cannot GET", and `server.js` was empty even though Code0 said the server was
  running.
- **Outcome:** I merged `app.js` back (restoring `cors` and the health route),
  wrote `server.js` and got the server connected to MongoDB Atlas.

### 3. Controllers and error handling

- **How it helped:** Produced working create/list/get handlers and a central
  error handler (400 for validation errors and bad ids, 404 for missing
  records).
- **What I verified:** Read each handler for inputs it should not trust,
  reviewed it with another AI assistant, and ran the API tests afterwards.
- **Outcome:** Fixed mass assignment in `createIncident`, unvalidated query
  filters, unescaped regex search text and a 500 on malformed JSON. The tests
  cover these cases.

### 4. Pre-save hook for `resolvedAt`

- **How it helped:** Wrote the logic that sets `resolvedAt` when an incident is
  resolved and clears it otherwise.
- **What I verified:** Created an incident and got a 500. The server log showed
  `next is not a function`.
- **Outcome:** My Mongoose version no longer passes `next` to `pre` hooks, so I
  removed the callback. Creating and resolving incidents now works.

**Lesson:** Twice Code0 reported that something worked when it didn't, so after
each task I stopped trusting the summary and checked the files and the running
app myself.

**Other AI help:** I also used AI assistants for guidance and first drafts of
some code, including the frontend and the API tests. I ran, read and tested
those files myself. I set up the environment, the database and the GitHub repo.
### 5. Security Reviewer and Bug Hunter agents

- **How it helped:** Reviewed the error handler and server code and produced a
  list of findings with severities.
- **What I verified:** Checked each finding against how Express middleware
  works and against my tests (for example, `GET /api/incidents/123` still gets a
  400 from the error handler, so the 404 handler does not block it).
- **Outcome:** Accepted one low-risk defensive fix (`?? []` on the status
  transition lookup). Rejected the other two findings with reasons, which are in
  CODE0_LOG.md. I also used PR Reviewer and Git Helper in smaller ways.