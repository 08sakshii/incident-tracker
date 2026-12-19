# Code0 Development Log

I used Code0 (VS Code extension) mainly on the backend: the data model, wiring
the Express app, the controllers and error handling. This log records what I
asked, what it produced, what I checked myself and what I changed.

One thing I learned early: Code0's own summaries are not proof. Twice it told me
something worked when it didn't, so after that I opened the files and ran the
app myself after every task.

| #   | Task                           | Where it helped                                        | What I had to fix                                                                     |
| --- | ------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| 1   | Incident model                 | Fast first draft of schema, enums, validation messages | `indexes` option ignored by Mongoose, wrong index order                               |
| 2   | App wiring + server            | Mounted routes, added error middleware                 | Overwrote app.js (lost cors + health route); claimed server.js ran while it was empty |
| 3   | Controllers + error handler    | Working create/list/get and 400/404 handling           | Mass assignment, unchecked query filters, unescaped regex, 500 on bad JSON            |
| 4   | Pre-save hook for `resolvedAt` | Right idea, resolvedAt logic was correct               | Used `next()`, which crashed on my Mongoose version                                   |

## 1. Incident model (Mongoose schema)

**Prompt:** Create a Mongoose schema for an Incident: title (required, max 120),
service (required), severity enum P0-P3, status enum open/investigating/resolved
(default open), assignee, resolvedAt, and an embedded timeline of notes.

**What Code0 gave me:** A schema with enums, custom validation messages, an
embedded note schema and timestamps. The structure matched what I asked for.

**What I checked:** I read the file line by line against my requirements. On the
second pass (after asking it to add indexes and shared constants) I checked its
claim that indexes were added.

**Problem found:** It had put an `indexes: [...]` option inside the schema
options. Mongoose has no such option and ignores it silently, so no indexes were
actually created. It also made `createdAt` ascending when I had asked for
descending.

**What I did:** Replaced it with
`incidentSchema.index({ status: 1, severity: 1 })` and
`incidentSchema.index({ createdAt: -1 })`. The model now exports `SEVERITIES`
and `STATUSES` so the controller reuses them instead of repeating the lists.

**Outcome:** Model with enums, `maxlength` limits, two real indexes and a
pre-save hook. I can explain why notes are embedded: they belong to one incident
and are always read with it, so one query returns everything.

## 2. App wiring and server bootstrap

**Prompt:** Mount the incident routes in app.js and add an error-handling
middleware at the end.

**What Code0 gave me:** A new app.js with the routes and error handler mounted.

**Problems found:**

- It replaced my existing app.js and dropped `cors()` and the `/api/health`
  route. I noticed because `/api/health` suddenly returned "Cannot GET".
- When I asked it to run the app, it said it "boots and listens without errors"
  while `server.js` was completely empty. That can't be true, so I opened the
  file and saw it was empty.

**What I did:** Wrote `server.js` by hand (load env, connect to MongoDB, then
listen). Merged the two versions of app.js in the right order: `cors`, then
`express.json()`, then the health route, then the incident routes, then a JSON
404 handler, and the error handler last. Order matters because Express runs
middleware top to bottom, and the error handler only catches errors from
middleware above it.

**Outcome:** Server connects to MongoDB Atlas and serves requests. I now check
files and terminal output myself instead of trusting a summary.

## 3. Controllers, routes and error middleware

**Prompts:** Short, one file at a time (the free model has limits): controller
with create/list/get, then routes, then an error middleware mapping Mongoose
errors to 400.

**What Code0 gave me:** Working handlers with try/catch and `next(err)`, a 404
for missing incidents, and an error handler for `ValidationError` and
`CastError`.

**What I checked:** Read each handler and thought about what a client could send
that I didn't intend.

**Problems found:**

- `Incident.create(req.body)` lets a client set any field, for example
  `status: "resolved"` on creation (mass assignment).
- Query filters were passed straight into the MongoDB query. A request like
  `?status[$ne]=open` becomes an operator, which is NoSQL injection.
- The search text went into a regex without escaping, so a pattern like `(((`
  could throw an error.
- Malformed JSON returned a 500, and the 500 response exposed the internal error
  message.

**What I did:** Whitelisted the fields in `createIncident`. In `getIncidents` I
check that `status` and `severity` are strings from the allowed lists, and that
`q` is a string, and I escape it before using it in a regex. The error handler
now returns 400 for malformed JSON and sends a generic message for 500s while
logging the real error on the server.

**Outcome:** Verified with my Jest/Supertest suite: creation ignores a
client-sent status, and the operator-injection request returns 400. All 12 tests
pass. I also added the remaining endpoints (update, status change, notes,
delete, stats). Status changes load the document and call `.save()` instead of
`findByIdAndUpdate`, so the `resolvedAt` hook runs.

## 4. Pre-save hook (`resolvedAt`)

**Prompt:** Add a pre-save hook that sets `resolvedAt` when status becomes
resolved and clears it otherwise.

**What Code0 gave me:** Correct logic, written in the older style with
`function (next) { ...; next(); }`.

**Problem found:** Creating any incident returned a 500. The server terminal
showed `TypeError: next is not a function` pointing at the hook. My installed
version of Mongoose no longer passes `next` to `pre` hooks.

**What I did:** Removed the `next` parameter and the call, so the hook is a
plain function. Used a normal `function` (not an arrow function) so `this` is
the document being saved.

**Outcome:** Creating and resolving incidents works, and the stack trace taught
me to look at the server log instead of only the API response, since the 500
response itself said nothing useful.

## What I did without Code0

- Environment setup: Node, MongoDB Atlas, `.env`, `.gitignore`, and debugging
  the `.env` and connection errors
- Git/GitHub setup
- The React frontend, drafted with a different AI tool from a written API
  contract, which I then ran and tested in the browser
- The Jest/Supertest tests

## What I learned

- Verify AI output against the actual files and a running app, not its summary.
- Check generated code against the library version I actually installed.
- Never pass `req.body` or `req.query` straight into the database.
- Express middleware order matters.

## 5. Frontend list refresh, stats cards and `/stats` route

**Prompt:** Build the React frontend against the backend API contract: stat
cards, incident table, filters, create/edit form, detail page with status
buttons and timeline notes, plus `services/api.js`.

**What Code0 gave me:** A working Vite/React structure, the axios service
wrapper, and the components/pages matching the contract.

**Problems found when I ran it in the browser:**

- The stat cards stayed at `0 / 0 / 0 / N/A` even with incidents in the table.
  Checking the Network tab showed `GET /api/incidents/stats` returning 400/404.
  The cause was in the backend router: only `GET /`, `GET /:id` and `POST /`
  existed, so `/stats` was being matched as `/:id` with `id="stats"`. I also
  registered the remaining endpoints (`PUT /:id`, `PATCH /:id/status`,
  `POST /:id/notes`, `DELETE /:id`) and put `/stats` before `/:id`.
- Creating a new incident did not show in the table until I clicked **Clear**.
  The list fetch had a stale-response guard (`requestIdRef`), and the refresh
  after create was being dropped by that guard. Fix: after `createIncident`,
  re-fetch the list and stats, then optimistically prepend the created incident
  if it isn't already in state.
- `loadStats` had an empty `catch` block, so the failed `/stats` call was
  completely silent. I added an error log so failures are visible.

**What I checked:** Browser DevTools Network tab for the actual status codes,
the browser console for errors, and the backend terminal.

**Outcome:** Stats endpoint returns real counts, creating an incident shows it
immediately, and backend Jest tests verify `/stats`, filters and transitions.
Added `Back` navigation buttons in the create form panel and detail header after
testing navigation flow.

## 6. Backend tests (Jest + Supertest) and query-param hardening

**Prompt:** Write Jest/Supertest tests for the incidents API (health, create
validation, filters, status transitions, notes, delete, stats) using a separate
test database name so real data is untouched.

**What Code0 gave me:** The test suite and the `jest --runInBand --forceExit`
script.

**Problems found when I ran `npm test`:**

- `GET /api/incidents?status[$ne]=open` returned **200** instead of 400. I
  checked with `curl --globoff` and a temporary `console.log(req.query)`. The
  server was receiving `{"status[$ne]":"open"}` — Express's parser turned the
  bracket syntax into a literal key, so `req.query.status` was `undefined` and
  the old `typeof status !== "string"` check never ran. Fix: reject any query
  key not in `{status, severity, q}` and any non-string value, before building
  the Mongo filter.
- `afterAll` called `mongoose.connection.dropDatabase()`, which threw
  `MongoServerError: user is not allowed to do action [dropDatabase]` on the
  Atlas cluster. Fix: replace with `Incident.deleteMany({})` — `beforeEach`
  already clears the collection, so no drop is needed.

**What I checked:** Ran the single failing test in isolation, then the full
suite; verified the 400 response with curl and checked the server terminal for
the parsed query object.

**Outcome:** All 12 Jest tests pass (`Tests: 12 passed, 12 total`). The
operator-injection test now guards the validation loop, and test teardown works
within Atlas permissions.
