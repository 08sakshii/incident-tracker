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

MongoDB Atlas, Express.js, React 18 (Vite), Node.js, Mongoose, Axios, React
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
git clone https://github.com/YOUR-USERNAME/incident-tracker.git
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

![Dashboard](docs/dashboard.png) ![Create incident](docs/create-incident.png)
![Incident detail and timeline](docs/incident-detail.png)

Demo video: https://YOUR-VIDEO-LINK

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

I used Code0 in VS Code mainly on the backend. The full log, with prompts and
what I checked, is in [CODE0_LOG.md](CODE0_LOG.md). Four tasks stand out:

1. **Incident model.** Code0 drafted the schema, enums and validation messages.
   I checked the file and found it had used an `indexes` option that Mongoose
   silently ignores, so no indexes were created. I replaced it with
   `schema.index()` calls and confirmed the result.
2. **App wiring.** I asked it to mount the routes and error handler. It
   overwrote `app.js` and dropped `cors()` and the health route, and it claimed
   the server was running while `server.js` was empty. I caught this by opening
   the files and running the app, then fixed `app.js` and wrote `server.js`
   myself.
3. **Controllers and error handling.** The generated handlers worked, but I
   found that `req.body` was passed straight into the database (mass
   assignment), query filters were not validated (NoSQL operator injection), the
   search text went into a regex unescaped, and bad JSON returned a 500. I fixed
   each one and covered the key cases in my tests.
4. **Pre-save hook.** The logic for `resolvedAt` was right, but it used the old
   `next()` style, which crashed with `next is not a function` on my version of
   Mongoose. I found it in the server log and removed the callback.

The main thing I learned is not to trust an AI summary on its own. After each
task I opened the files and ran the code. I also used an AI assistant to draft
parts of the React frontend from a written description of the API, and then
read, ran and tested those files myself. I wrote the tests, the environment
setup and the Git/GitHub setup.
