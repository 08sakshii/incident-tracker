# Code0 Development Log

## 1. Incident model (Mongoose schema)

- **Prompt:** Create a Mongoose schema for Incident (title, service, severity
  enum, status enum, embedded timeline).
- **What Code0 gave:** Schema with enums, validation messages, embedded notes,
  timestamps.
- **What I verified:** Read it against my requirements; checked indexes in the
  file.
- **Issue found:** It used an `indexes` option that Mongoose silently ignores,
  so no indexes were created. It also used ascending `createdAt` instead of
  descending.
- **What I fixed:** Moved to `schema.index()` calls and constants exported for
  reuse.
- **Outcome:** Model ready with enums, a pre-save hook for `resolvedAt`, and
  indexes.

## 2. App wiring and server bootstrap

- **Prompt:** Mount incident routes and add error middleware in app.js.
- **What Code0 gave:** A new app.js with routes and the error handler.
- **Issue found:** It overwrote the existing app.js and removed `cors()` and the
  `/api/health` route. Earlier, it also claimed the app "boots and listens"
  while server.js was empty.
- **What I verified:** Opened the files and ran `npm run dev` myself.
  `/api/health` returned "Cannot GET".
- **What I fixed:** Merged both versions, kept middleware in the correct order,
  wrote server.js by hand.
- **Outcome:** Server connects to MongoDB Atlas and serves requests. Code0 wrote
  the pre-save hook using next() (old Mongoose style). On my installed Mongoose
  version this threw "next is not a function" and returned 500 on every create.
  Found it in the server terminal stack trace, fixed by removing the next
  parameter. Lesson: AI code may use outdated library patterns; check against
  the installed version.
