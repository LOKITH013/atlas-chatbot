import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

export const projectRouter = Router();
projectRouter.use(authenticate);

projectRouter.get("/", async (req, res, next) => {
  try {
    const projects = req.user!.role === "EMPLOYEE"
      ? await prisma.project.findMany({
          where: { status: "ACTIVE", members: { some: { employeeId: req.user!.id } } },
          include: { members: true },
          orderBy: { projectName: "asc" },
        })
      : await prisma.project.findMany({ include: { members: { include: { employee: true } } }, orderBy: { projectName: "asc" } });
    res.json({ success: true, data: projects });
  } catch (error) {
    next(error);
  }
});

projectRouter.post("/", authorize("ADMIN"), async (req, res, next) => {
  try {
    const body = z.object({
      projectName: z.string().min(2),
      projectCode: z.string().min(2),
      description: z.string().optional(),
      status: z.enum(["ACTIVE", "ARCHIVED", "COMPLETED"]).default("ACTIVE"),
    }).parse(req.body);
    const project = await prisma.project.create({ data: body });
    res.status(201).json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
});

projectRouter.put("/:id", authorize("ADMIN"), async (req, res, next) => {
  try {
    const body = z.object({
      projectName: z.string().min(2).optional(),
      projectCode: z.string().min(2).optional(),
      description: z.string().optional(),
      status: z.enum(["ACTIVE", "ARCHIVED", "COMPLETED"]).optional(),
    }).parse(req.body);
    const project = await prisma.project.update({ where: { id: String(req.params.id) }, data: body });
    res.json({ success: true, data: project });
  } catch (error) {
    next(error);
  }
});

projectRouter.post("/:id/members", authorize("ADMIN"), async (req, res, next) => {
  try {
    const body = z.object({ employeeId: z.string().min(1) }).parse(req.body);
    const member = await prisma.projectMember.upsert({
      where: { projectId_employeeId: { projectId: String(req.params.id), employeeId: body.employeeId } },
      update: {},
      create: { projectId: String(req.params.id), employeeId: body.employeeId },
    });
    res.status(201).json({ success: true, data: member });
  } catch (error) {
    next(error);
  }
});

projectRouter.delete("/:id/members/:employeeId", authorize("ADMIN"), async (req, res, next) => {
  try {
    await prisma.projectMember.delete({
      where: { projectId_employeeId: { projectId: String(req.params.id), employeeId: String(req.params.employeeId) } },
    });
    res.json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
});

projectRouter.delete("/:id", authorize("ADMIN"), async (req, res, next) => {
  try {
    const projectId = String(req.params.id);
    const timesheetCount = await prisma.timesheet.count({ where: { projectId } });
    if (timesheetCount > 0) {
      const project = await prisma.project.update({
        where: { id: projectId },
        data: { status: "ARCHIVED" },
      });
      res.json({ success: true, data: project, archived: true });
      return;
    }
    await prisma.project.delete({ where: { id: projectId } });
    res.json({ success: true, data: null, archived: false });
  } catch (error) {
    next(error);
  }
});
