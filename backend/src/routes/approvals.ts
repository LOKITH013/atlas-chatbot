import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

export const approvalRouter = Router();
approvalRouter.use(authenticate, authorize("MANAGER", "ADMIN"));

approvalRouter.get("/", async (req, res, next) => {
  try {
    const where: Record<string, unknown> = {
      ...(req.user!.role === "MANAGER" ? { employee: { managerId: req.user!.id } } : {}),
      ...(req.query.status ? { status: req.query.status } : {}),
      ...(req.query.employeeId ? { employeeId: req.query.employeeId } : {}),
    };
    const items = await prisma.timesheet.findMany({
      where,
      include: {
        employee: { select: { id: true, fullName: true, email: true, department: true } },
        project: true,
        tasks: true,
      },
      orderBy: { submittedAt: "desc" },
    });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
});

approvalRouter.post("/:id/approve", async (req, res, next) => {
  try {
    const result = await prisma.$transaction(async (tx) => {
      const timesheet = await tx.timesheet.findUnique({
        where: { id: req.params.id },
        include: { employee: true },
      });
      if (!timesheet) throw Object.assign(new Error("Timesheet not found"), { status: 404 });
      if (req.user!.role !== "ADMIN" && timesheet.employee.managerId !== req.user!.id) {
        throw Object.assign(new Error("You cannot approve this employee's timesheet"), { status: 403 });
      }
      if (timesheet.employeeId === req.user!.id) throw Object.assign(new Error("Managers cannot approve their own timesheet"), { status: 403 });
      if (timesheet.status !== "SUBMITTED") throw Object.assign(new Error("Only submitted timesheets can be approved"), { status: 409 });

      const updated = await tx.timesheet.update({
        where: { id: timesheet.id },
        data: { status: "APPROVED", approvedBy: req.user!.id, approvedAt: new Date() },
      });
      await tx.approvalHistory.create({
        data: { timesheetId: timesheet.id, actionBy: req.user!.id, action: "APPROVED" },
      });
      await tx.notification.create({
        data: { userId: timesheet.employeeId, title: "Timesheet approved", message: "Your timesheet has been approved." },
      });
      return updated;
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

approvalRouter.post("/:id/reject", async (req, res, next) => {
  try {
    const body = z.object({ comment: z.string().trim().min(3) }).parse(req.body);
    const result = await prisma.$transaction(async (tx) => {
      const timesheet = await tx.timesheet.findUnique({ where: { id: req.params.id }, include: { employee: true } });
      if (!timesheet) throw Object.assign(new Error("Timesheet not found"), { status: 404 });
      if (req.user!.role !== "ADMIN" && timesheet.employee.managerId !== req.user!.id) {
        throw Object.assign(new Error("You cannot reject this employee's timesheet"), { status: 403 });
      }
      if (timesheet.status !== "SUBMITTED") throw Object.assign(new Error("Only submitted timesheets can be rejected"), { status: 409 });

      const updated = await tx.timesheet.update({
        where: { id: timesheet.id },
        data: { status: "REJECTED", managerComment: body.comment, approvedBy: req.user!.id, approvedAt: null },
      });
      await tx.approvalHistory.create({
        data: { timesheetId: timesheet.id, actionBy: req.user!.id, action: "REJECTED", comment: body.comment },
      });
      await tx.notification.create({
        data: { userId: timesheet.employeeId, title: "Timesheet rejected", message: `Your timesheet was rejected: ${body.comment}` },
      });
      return updated;
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});
