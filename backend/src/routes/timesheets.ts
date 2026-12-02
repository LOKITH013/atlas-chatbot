import { Router } from "express";
import { TimesheetStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";

export const timesheetRouter = Router();
timesheetRouter.use(authenticate);

const taskSchema = z.object({
  taskName: z.string().min(1),
  taskType: z.string().min(1),
  hours: z.number().positive().max(Number(process.env.MAX_DAILY_HOURS || 24)),
  description: z.string().optional(),
});

const timesheetSchema = z.object({
  projectId: z.string().min(1),
  entryDate: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  tasks: z.array(taskSchema).min(1),
});

async function canReadTimesheet(userId: string, role: string, timesheetId: string) {
  if (role === "ADMIN") return true;
  const timesheet = await prisma.timesheet.findUnique({
    where: { id: timesheetId },
    include: { employee: { select: { managerId: true } } },
  });
  if (!timesheet) return false;
  if (role === "EMPLOYEE") return timesheet.employeeId === userId;
  return timesheet.employee.managerId === userId;
}

timesheetRouter.get("/", async (req, res, next) => {
  try {
    const where: Record<string, unknown> = { employeeId: req.user!.id };
    if (req.query.status) where.status = req.query.status;
    if (req.query.projectId) where.projectId = req.query.projectId;
    if (req.query.startDate || req.query.endDate) {
      where.entryDate = {
        ...(req.query.startDate ? { gte: new Date(String(req.query.startDate)) } : {}),
        ...(req.query.endDate ? { lte: new Date(String(req.query.endDate)) } : {}),
      };
    }
    const page = Number(req.query.page || 1);
    const pageSize = Number(req.query.pageSize || 20);
    const [items, total] = await Promise.all([
      prisma.timesheet.findMany({
        where,
        include: { project: true, tasks: true },
        orderBy: { entryDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.timesheet.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, pageSize, total } });
  } catch (error) {
    next(error);
  }
});

timesheetRouter.get("/summary", async (req, res, next) => {
  try {
    const employeeId = req.user!.id;
    const scope = req.user!.role === "ADMIN"
      ? {}
      : req.user!.role === "MANAGER"
        ? { employee: { managerId: employeeId } }
        : { employeeId };
    const all = await prisma.timesheet.findMany({ where: scope, include: { project: true } });
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const sum = (rows: typeof all) => rows.reduce((total, row) => total + Number(row.totalHours), 0);
    const weekRows = all.filter((row) => row.entryDate >= weekStart);
    const monthRows = all.filter((row) => row.entryDate >= monthStart);
    const weekSeries = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, index) => ({
      day,
      hours: sum(all.filter((row) => {
        const date = new Date(row.entryDate);
        return date >= weekStart && date.getDay() === index;
      })),
    }));
    const projectHours = new Map<string, number>();
    for (const row of all) {
      projectHours.set(row.project.projectName, (projectHours.get(row.project.projectName) || 0) + Number(row.totalHours));
    }
    res.json({
      success: true,
      data: {
        weekHours: sum(weekRows),
        monthHours: sum(monthRows),
        draft: all.filter((row) => row.status === "DRAFT").length,
        submitted: all.filter((row) => row.status === "SUBMITTED").length,
        approved: all.filter((row) => row.status === "APPROVED").length,
        rejected: all.filter((row) => row.status === "REJECTED").length,
        recent: all.slice(0, 8),
        weekSeries,
        projectHours: [...projectHours].map(([name, hours]) => ({ name, hours })),
      },
    });
  } catch (error) {
    next(error);
  }
});

timesheetRouter.get("/:id", async (req, res, next) => {
  try {
    if (!(await canReadTimesheet(req.user!.id, req.user!.role, req.params.id))) {
      res.status(403).json({ success: false, error: "You cannot access this timesheet" });
      return;
    }
    const timesheet = await prisma.timesheet.findUnique({
      where: { id: req.params.id },
      include: { project: true, tasks: true, employee: { select: { id: true, fullName: true, email: true } }, history: { include: { actor: { select: { fullName: true } } } } },
    });
    res.json({ success: true, data: timesheet });
  } catch (error) {
    next(error);
  }
});

timesheetRouter.post("/", async (req, res, next) => {
  try {
    const body = timesheetSchema.parse(req.body);
    const total = body.tasks.reduce((sum, task) => sum + task.hours, 0);
    if (total > Number(process.env.MAX_DAILY_HOURS || 24)) throw Object.assign(new Error("Daily hours exceed configured limit"), { status: 400 });

    const entryDate = new Date(body.entryDate);
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_employeeId: { projectId: body.projectId, employeeId: req.user!.id } },
    });
    if (!membership) throw Object.assign(new Error("You are not assigned to this project"), { status: 403 });

    const timesheet = await prisma.timesheet.create({
      data: {
        employeeId: req.user!.id,
        projectId: body.projectId,
        entryDate,
        totalHours: total,
        status: "DRAFT",
        tasks: { create: body.tasks },
      },
      include: { project: true, tasks: true },
    });
    res.status(201).json({ success: true, data: timesheet });
  } catch (error) {
    next(error);
  }
});

timesheetRouter.put("/:id", async (req, res, next) => {
  try {
    const existing = await prisma.timesheet.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.employeeId !== req.user!.id) {
      res.status(403).json({ success: false, error: "Timesheet cannot be edited" });
      return;
    }
    if (existing.status !== "DRAFT" && existing.status !== "REJECTED") {
      res.status(409).json({ success: false, error: "Only drafts or rejected timesheets can be edited" });
      return;
    }
    const body = timesheetSchema.parse(req.body);
    const total = body.tasks.reduce((sum, task) => sum + task.hours, 0);
    if (total > Number(process.env.MAX_DAILY_HOURS || 24)) throw Object.assign(new Error("Daily hours exceed configured limit"), { status: 400 });

    const timesheet = await prisma.$transaction(async (tx) => {
      await tx.timesheetTask.deleteMany({ where: { timesheetId: existing.id } });
      return tx.timesheet.update({
        where: { id: existing.id },
        data: {
          projectId: body.projectId,
          entryDate: new Date(body.entryDate),
          totalHours: total,
          status: "DRAFT",
          managerComment: null,
          tasks: { create: body.tasks },
        },
        include: { project: true, tasks: true },
      });
    });
    res.json({ success: true, data: timesheet });
  } catch (error) {
    next(error);
  }
});

timesheetRouter.post("/:id/submit", async (req, res, next) => {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.timesheet.findUnique({ where: { id: req.params.id }, include: { tasks: true } });
      if (!existing || existing.employeeId !== req.user!.id) throw Object.assign(new Error("Timesheet not found"), { status: 404 });
      if (existing.status !== "DRAFT" && existing.status !== "REJECTED") throw Object.assign(new Error("Timesheet cannot be submitted"), { status: 409 });
      const taskTotal = existing.tasks.reduce((sum, task) => sum + Number(task.hours), 0);
      if (taskTotal !== Number(existing.totalHours)) throw Object.assign(new Error("Task hours do not match total"), { status: 400 });
      const submitted = await tx.timesheet.update({
        where: { id: existing.id },
        data: { status: TimesheetStatus.SUBMITTED, submittedAt: new Date(), approvedBy: null, approvedAt: null, managerComment: null },
      });
      await tx.approvalHistory.create({ data: { timesheetId: existing.id, actionBy: req.user!.id, action: "SUBMITTED" } });

      const employee = await tx.user.findUnique({ where: { id: req.user!.id }, select: { managerId: true } });
      if (employee?.managerId) {
        await tx.notification.create({
          data: { userId: employee.managerId, title: "Timesheet submitted", message: `A new timesheet is awaiting approval.` },
        });
      }
      return submitted;
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

timesheetRouter.delete("/:id", async (req, res, next) => {
  try {
    const existing = await prisma.timesheet.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.employeeId !== req.user!.id || existing.status !== "DRAFT") {
      res.status(409).json({ success: false, error: "Only drafts owned by you can be deleted" });
      return;
    }
    await prisma.timesheet.delete({ where: { id: existing.id } });
    res.json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
});
