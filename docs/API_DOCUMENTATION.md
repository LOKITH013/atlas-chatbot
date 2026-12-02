# API Documentation

All protected endpoints require `Authorization: Bearer <JWT>`.

## Authentication

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

## Timesheets

- `GET /api/timesheets`
- `GET /api/timesheets/summary`
- `GET /api/timesheets/:id`
- `POST /api/timesheets`
- `PUT /api/timesheets/:id`
- `DELETE /api/timesheets/:id`
- `POST /api/timesheets/:id/submit`

Timesheet creation and update accept:

```json
{
  "projectId": "project-id",
  "entryDate": "2026-12-02",
  "tasks": [
    { "taskName": "API implementation", "taskType": "Development", "hours": 3, "description": "Optional" }
  ]
}
```

## Approvals

- `GET /api/approvals`
- `POST /api/approvals/:id/approve`
- `POST /api/approvals/:id/reject` with `{ "comment": "Correction required" }`

## Projects, employees, reports, chatbot, notifications

- `GET|POST /api/projects`
- `PUT /api/projects/:id`
- `POST /api/projects/:id/members`
- `DELETE /api/projects/:id/members/:employeeId`
- `GET|POST /api/employees`
- `PUT /api/employees/:id`
- `GET /api/reports/summary`
- `POST /api/chatbot/message`
- `GET /api/chatbot/history`
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read`
