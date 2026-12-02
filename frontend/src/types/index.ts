export type Role = "EMPLOYEE" | "MANAGER" | "ADMIN";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: string;
  designation?: string;
  isActive?: boolean;
  forcePasswordChange?: boolean;
  managerId?: string | null;
}

export interface Project {
  id: string;
  projectName: string;
  projectCode: string;
  status: "ACTIVE" | "ARCHIVED" | "COMPLETED";
  description?: string;
  members?: unknown[];
}

export interface TimesheetTask {
  id?: string;
  taskName: string;
  taskType: string;
  hours: number;
  description?: string;
}

export interface Timesheet {
  id: string;
  employeeId: string;
  projectId: string;
  entryDate: string;
  totalHours: number | string;
  status: "DRAFT" | "SUBMITTED" | "APPROVED" | "REJECTED";
  submittedAt?: string;
  managerComment?: string;
  project: Project;
  tasks: TimesheetTask[];
  employee?: User;
  history?: Array<{ action: string; comment?: string; createdAt: string; actor?: { fullName: string } }>;
}
