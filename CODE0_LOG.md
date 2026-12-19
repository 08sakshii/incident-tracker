# Code0 Development Log

I used Code0 (VS Code extension) mainly on the backend: the data model, wiring
the Express app, the controllers and error handling. This log records what I
asked, what it produced, what I checked and what I changed.

A lesson from the start: Code0's own summaries are not proof. Twice it reported
that something worked when it didn't (an empty `server.js` that it said was
running, and a pre-save hook it said it had verified that crashed on every
create). After that I opened the files and ran the app myself after each task.

| #   | Task                           | Where it helped                                     | What I had to fix                                                                   |
| --- | ------------------------------ | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 1   | Incident model                 | Quick first draft of schema, enums, messages        | `indexes` option ignored by Mongoose, wrong index order                             |
| 2   | App wiring and server          | Mounted routes, added the error middleware          | Overwrote `app.js` (lost `cors` and health route); claimed an empty `server.js` ran |
| 3   | Controllers and error handler  | Working create/list/get with 400/404 handling       | Mass assignment, unvalidated query filters, unescaped regex, 500 on bad JSON        |
| 4   | Pre-save hook for `resolvedAt` | Correct logic for setting and clearing `resolvedAt` | Used `next()`, which crashed on my Mongoose version                                 |

## 1. Incident model (Mongoose schema)

**Prompt:** Create a Mongoose schema for an Incident: title (required, max 120),
service (required), severity enum P0-P3, status enum open/investigating/resolved
(default open), assignee, resolvedAt, and an embedded timeline of notes.

**What Code0 gave me:** A schema with enums, custom validation messages, an
embedded note schema and timestamps. The structure matched my request.

**What I checked:** I read the file against my requirements, then read it again
after asking Code0 to add indexes and shared constants.

**Problem found:** It put an `indexes: [...]` option inside the schema options.
Mongoose has no such option and ignores it silently, so no indexes would be
created. It also made `createdAt` ascending when I had asked for descending.

**What I did:** Replaced it with
`incidentSchema.index({ status: 1, severity: 1 })` and
`incidentSchema.index({ createdAt: -1 })`. The model exports `SEVERITIES` and
`STATUSES` so the controller reuses them instead of repeating the lists.

**Outcome:** A model with enums, `maxlength` limits, indexes and a pre-save
hook. Notes are embedded in the incident because they belong to one incident and
are always read with it, so one query returns everything.

## 2. App wiring and server bootstrap

**Prompt:** Mount the incident routes in `app.js` and add an error-handling
middleware at the end.

**What Code0 gave me:** A new `app.js` with the routes and error handler
mounted.

**Problems found:**

- It replaced my existing `app.js` and dropped `cors()` and the `/api/health`
  route. I noticed because `/api/health` returned "Cannot GET".
- I asked it to run the app. It reported that the server "boots and listens
  without errors", but `server.js` was completely empty. I opened the file and
  saw it for myself.

**What I did:** Wrote `server.js` myself (load env, connect to MongoDB, then
listen), using a snippet and going through it line by line. Merged the two
versions of `app.js` in this order: `cors`, `express.json()`, the health route,
the incident routes, a JSON 404 handler, and the error handler last. Order
matters because Express runs middleware top to bottom and the error handler only
sees errors from middleware above it.

**Outcome:** The server connects to MongoDB Atlas and serves requests.

## 3. Controllers, routes and error middleware

**Prompts:** Short, one file at a time (the free model had a daily limit): a
controller with create/list/get, then routes, then an error middleware mapping
Mongoose errors to 400.

**What Code0 gave me:** Working handlers with try/catch and `next(err)`, a 404
for missing incidents, and an error handler for `ValidationError` and
`CastError`.

**What I checked:** I read each handler and asked what a client could send that
I didn't intend. I also reviewed the code with another AI assistant, which
helped me spot the issues below.

**Problems found:**

- `Incident.create(req.body)` lets a client set any field, for example
  `status: "resolved"` on creation (mass assignment).
- Query filters went straight into the MongoDB query without validation.
- The search text went into a regex unescaped, so input like `(((` could throw.
- Malformed JSON returned a 500, and 500 responses exposed the internal error
  message.

**What I did:** Whitelisted the fields in `createIncident`. In `getIncidents` I
validate that `status` and `severity` are strings from the allowed lists, that
`q` is a string, and I escape `q` before using it in a regex. The error handler
returns 400 for malformed JSON and a generic message for 500s while logging the
real error on the server. I added the remaining endpoints (update, status
change, notes, delete, stats). Status changes load the document and call
`.save()` rather than `findByIdAndUpdate`, so the `resolvedAt` hook runs.

**Outcome:** My Jest/Supertest suite checks that creation ignores a client-sent
status and that bad filters return 400. All 12 tests pass.

## 4. Pre-save hook (`resolvedAt`)

**Prompt:** Add a pre-save hook that sets `resolvedAt` when status becomes
resolved and clears it otherwise.

**What Code0 gave me:** Correct logic, written in the older style
`function (next) { ...; next(); }`. Code0 reported that it had verified the hook
works.

**Problem found:** Creating any incident returned a 500. The server terminal
showed `TypeError: next is not a function` pointing at the hook. My installed
Mongoose version no longer passes `next` to `pre` hooks.

**What I did:** Removed the `next` parameter and the call, so the hook is a
plain function. I kept a normal `function` (not an arrow function) so `this` is
the document being saved.

**Outcome:** Creating and resolving incidents works. The 500 response said
nothing useful; the cause was only visible in the server log, so I now check the
terminal first.

## Other AI help and my own debugging (not Code0)

- **Environment setup:** Node, MongoDB Atlas, `.env`, `.gitignore`. I debugged
  the `.env` loading and Atlas authentication errors myself.
- **Frontend:** I drafted the React app with another AI assistant from a written
  description of the API, then ran it in the browser and fixed what broke.
  Issues I hit and fixed:
  - Stat cards stayed at zero. The Network tab showed `/api/incidents/stats`
    failing because `/stats` was registered after `/:id`, so "stats" was treated
    as an id. I moved `/stats` above `/:id`.
  - A newly created incident didn't show until I clicked Clear, because the
    list's stale-response guard dropped the refresh. I re-fetch after create.
  - `loadStats` swallowed errors in an empty `catch`; I added logging.
- **Tests:** The Jest/Supertest suite was drafted with AI help. I ran it, read
  every test, and extended the query validation after a test showed
  `?status[$ne]=open` returned 200. Express 5 does not parse brackets into
  objects (it gives a literal key `status[$ne]`), so a `typeof` check never
  fired. The fix was to reject any query key that is not `status`, `severity` or
  `q`.
- **Git and GitHub:** repo setup, `.gitignore`, keeping `.env` out of commits.

## What I learned

- Verify AI output against the actual files and a running app, not its summary.
- Check generated code against the library versions I actually installed
  (Mongoose hooks, Express 5 query parsing).
- Never pass `req.body` or `req.query` straight into the database.
- Express middleware order matters, and so does route order (`/stats` before
  `/:id`).
