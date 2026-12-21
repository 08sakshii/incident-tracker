# PRD: Incident Tracker System

## Overview
The Incident Tracker is a full-stack application:
- **Frontend**: React + Vite (client)
- **Backend**: Node.js + Express + MongoDB (server)
- **API**: RESTful endpoints for incident management

## Core Features
1. **Incident Management**:
   - Create incidents with title, description, service, severity, assignee
   - Track status transitions (open → investigating → resolved → open)
   - Add timeline notes with author attribution
   - Status changes validated against allowed transitions

2. **Search & Filtering**:
   - Filter by status, severity, or case-insensitive search on title

3. **Statistics**: count by status, count by severity, average resolution time for resolved incidents

4. **API Endpoints**:
   - `POST /incidents` – create
   - `GET /incidents` – list (with filters)
   - `GET /incidents/:id` – get one
   - `PUT /incidents/:id` – update
   - `PATCH /incidents/:id/status` – change status
   - `POST /incidents/:id/notes` – add timeline note
   - `DELETE /incidents/:id` – delete
   - `GET /incidents/stats` – analytics

5. **Validation & Error Handling**:
   - Input validation with descriptive error messages
   - Status transition validation (only allowed transitions)
   - Proper HTTP status codes (201, 204, 400, 404, 500)
   - Centralized error middleware

### Technical Requirements
- **Backend**:
  - Mongoose schema with indexes on status+severity and createdAt desc
  - Pre-save hook managing `resolvedAt` timestamp
  - Strict query param validation
  - Centralized error handling middleware
- **Frontend**:
  - axios service layer (`client/src/services/api.js`) with baseURL from `VITE_API_URL` or `http://localhost:5000/api`
  - Type-safe API calls with proper error handling
  - React components for incidents, filters, stats, and detail views

### Success Criteria
- All endpoints functional and tested
- Input validation prevents invalid data
- Status transitions restricted to valid state changes
- Frontend connects to backend correctly

### Next Steps
1. Write unit/integration tests
2. Polish UI components (IncidentForm, IncidentTable, Timeline, etc.)
3. Add authentication/authorization if needed
