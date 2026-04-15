# TaskFlow

## 1. Overview
TaskFlow is a small but complete task management system with authentication, project ownership, task assignment, filtering, and a responsive frontend. This submission is built as a monorepo with:

- `backend`: Node.js + Express REST API
- `frontend`: React + TypeScript + React Router
- `postgres`: PostgreSQL 16
- Migrations: SQL migration files managed by a lightweight custom migration runner
- Auth: JWT access tokens + bcrypt password hashing
- Logging: `pino` / `pino-http`

I used Node.js for the backend instead of Go because Go is not installed in my local environment. I chose a stack I could implement and verify confidently within the assignment window.

## 2. Architecture Decisions
The backend is intentionally simple: Express routes, explicit validation with `zod`, raw SQL via `pg`, and repository modules for data access. I avoided an ORM to keep the schema, queries, and authorization logic transparent during review.

The database is modeled around `users`, `projects`, and `tasks`, with one extra field on tasks: `creator_id`. I added that because the assignment requires delete authorization for the task creator, but the base schema does not include who created a task.

Tradeoffs I made:

- I used a small SQL migration runner instead of a third-party CLI like `golang-migrate` so the repo stays self-contained and runs inside Docker without extra binaries.
- Project detail filtering is handled client-side after the project payload loads. The backend still supports `GET /projects/:id/tasks?status=&assignee=` if you want the filtered endpoint directly.
- I built the UI with custom components and CSS rather than a third-party component library to keep dependencies low and styling easy to reason about in a review.
- I did not add automated integration tests in this version. Given more time, that would be the first backend improvement.

Intentionally left out:

- Pagination on list endpoints
- Drag and drop
- Dark mode
- Real-time updates
- A dedicated project edit form in the UI

## 3. Running Locally
Assuming Docker Desktop is installed and running:

```bash
git clone https://github.com/your-name/taskflow-your-name.git
cd taskflow-your-name
cp .env.example .env
docker compose up --build
```

Applications:

- Frontend: `http://localhost:3000`
- API: `http://localhost:8080`
- Postgres: `localhost:5432`

Notes:

- Backend migrations run automatically on container startup.
- Seed data runs automatically on container startup.
- The backend waits for PostgreSQL health before starting.

## 4. Running Migrations
Migrations run automatically as part of the backend container startup sequence.

If you want to run them manually:

```bash
docker compose run --rm backend npm run migrate:up
docker compose run --rm backend npm run migrate:down
```

## 5. Test Credentials
Seeded reviewer credentials:

- Email: `test@example.com`
- Password: `password123`

The seed also creates:

- 1 project
- 3 tasks with `todo`, `in_progress`, and `done` statuses

## 6. API Reference
All non-auth endpoints require:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

### Auth

`POST /auth/register`

Request:

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123"
}
```

Response `201`:

```json
{
  "token": "<jwt>",
  "user": {
    "id": "uuid",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "created_at": "2026-04-15T12:00:00.000Z"
  }
}
```

`POST /auth/login`

Request:

```json
{
  "email": "jane@example.com",
  "password": "secret123"
}
```

Response `200`: same shape as register.

### Projects

`GET /projects`

Response `200`:

```json
{
  "projects": [
    {
      "id": "uuid",
      "name": "Launch TaskFlow",
      "description": "Seeded project for reviewer testing",
      "owner_id": "uuid",
      "created_at": "2026-04-15T12:00:00.000Z"
    }
  ]
}
```

`POST /projects`

Request:

```json
{
  "name": "New Project",
  "description": "Optional description"
}
```

Response `201`: created project object.

`GET /projects/:id`

Response `200`:

```json
{
  "id": "uuid",
  "name": "Launch TaskFlow",
  "description": "Seeded project for reviewer testing",
  "owner_id": "uuid",
  "created_at": "2026-04-15T12:00:00.000Z",
  "members": [
    {
      "id": "uuid",
      "name": "Test User",
      "email": "test@example.com"
    }
  ],
  "tasks": [
    {
      "id": "uuid",
      "title": "Implement auth flow",
      "description": "Wire the login and registration screens to the API",
      "status": "in_progress",
      "priority": "medium",
      "project_id": "uuid",
      "assignee_id": "uuid",
      "creator_id": "uuid",
      "due_date": "2026-04-20",
      "created_at": "2026-04-15T12:00:00.000Z",
      "updated_at": "2026-04-15T12:00:00.000Z",
      "assignee_name": "Test User"
    }
  ]
}
```

`PATCH /projects/:id`

Request:

```json
{
  "name": "Updated Project Name",
  "description": "Updated description"
}
```

Response `200`: updated project object.

`DELETE /projects/:id`

Response `204 No Content`

`GET /projects/:id/stats`

Response `200`:

```json
{
  "by_status": [
    { "status": "todo", "count": 1 },
    { "status": "in_progress", "count": 1 },
    { "status": "done", "count": 1 }
  ],
  "by_assignee": [
    { "label": "Test User", "count": 3 }
  ]
}
```

### Tasks

`GET /projects/:id/tasks?status=todo&assignee=<uuid>`

Response `200`:

```json
{
  "tasks": []
}
```

`POST /projects/:id/tasks`

Request:

```json
{
  "title": "Design homepage",
  "description": "Optional task details",
  "priority": "high",
  "assignee_id": "uuid",
  "due_date": "2026-04-20"
}
```

Response `201`: created task object.

`PATCH /tasks/:id`

Request:

```json
{
  "title": "Updated title",
  "status": "done",
  "priority": "low",
  "assignee_id": "uuid",
  "due_date": "2026-04-22"
}
```

Response `200`: updated task object.

`DELETE /tasks/:id`

Response `204 No Content`

### Error Responses

Validation error:

```json
{
  "error": "validation failed",
  "fields": {
    "email": "is required"
  }
}
```

Unauthenticated:

```json
{
  "error": "unauthorized"
}
```

Forbidden:

```json
{
  "error": "forbidden"
}
```

Not found:

```json
{
  "error": "not found"
}
```

## 7. What I'd Do With More Time
I’d add integration tests around auth, task creation, and task authorization first. This code is structured to make that straightforward, but the tests themselves are not here yet, and that is the biggest quality gap.

I’d also improve the frontend in three ways: server-driven filtering for large task lists, project editing in the UI, and better mutation UX with confirmation dialogs and toasts. On the backend, I’d likely formalize request logging and error logging a bit more, add pagination consistently, and split authorization rules into dedicated policy helpers once the product surface grows.

## Verification Notes
What I verified locally:

- Backend modules load successfully with required env vars present
- Frontend production build succeeds with `npm run build`
- `docker compose config` resolves successfully from the root

What I could not fully verify in this environment:

- `docker compose up --build` could not complete because the local Docker Desktop Linux engine was not running on this machine at verification time
