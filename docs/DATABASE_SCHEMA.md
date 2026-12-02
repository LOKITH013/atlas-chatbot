# Database Schema

Prisma entities:

- `User`: roles, manager hierarchy, account state
- `Project`: project metadata and status
- `ProjectMember`: employee project assignments
- `TaskCategory`: allowed task category definitions
- `Timesheet`: employee/project/date entry and approval state
- `TimesheetTask`: individual task rows
- `Notification`: stored in-app notifications
- `ApprovalHistory`: immutable submission/approval/rejection actions
- `ChatbotMessage`: stored chatbot conversation records

Timesheet uniqueness is `(employeeId, projectId, entryDate)`. Submission and approval operations use Prisma transactions. Manager access is restricted by the employee `managerId` relationship. Employees can only edit drafts or rejected entries they own.
