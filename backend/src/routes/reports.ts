import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";

export const reportRouter = Router();
reportRouter.use(authenticate);

reportRouter.get("/summary", async (req, res, next) => {
  try {
    const start = req.query.start ? new Date(String(req.query.start)) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const end = req.query.end ? new Date(String(req.query.end)) : new Date();
    const where: Record<string, unknown> = {
      entryDate: { gte: start, lte: end },
      ...(req.query.status ? { status: req.query.status } : {}),
      ...(req.user!.role === "EMPLOYEE" ? { employeeId: req.user!.id } : {}),
      ...(req.user!.role === "MANAGER" ? { employee: { managerId: req.user!.id } } : {}),
      ...(req.query.employeeId ? { employeeId: req.query.employeeId } : {}),
      ...(req.query.projectId ? { projectId: req.query.projectId } : {}),
    };
    const rows = await prisma.timesheet.findMany({
      where,
      include: { employee: { select: { id: true, fullName: true } }, project: true, tasks: true },
      orderBy: { entryDate: "asc" },
    });
    const projectHours = new Map<string, number>();
    const statusHours = new Map<string, number>();
    const employeeHours = new Map<string, number>();
    for (const row of rows) {
      const hours = Number(row.totalHours);
      projectHours.set(row.project.projectName, (projectHours.get(row.project.projectName) || 0) + hours);
      statusHours.set(row.status, (statusHours.get(row.status) || 0) + hours);
      employeeHours.set(row.employee.fullName, (employeeHours.get(row.employee.fullName) || 0) + hours);
    }
    res.json({
      success: true,
      data: {
        totalHours: rows.reduce((sum, row) => sum + Number(row.totalHours), 0),
        projectHours: [...projectHours].map(([name, hours]) => ({ name, hours })),
        statusHours: [...statusHours].map(([name, hours]) => ({ name, hours })),
        employeeHours: [...employeeHours].map(([name, hours]) => ({ name, hours })),
        rows,
      },
    });
  } catch (error) {
    next(error);
  }
});
