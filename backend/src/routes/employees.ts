import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate, authorize } from "../middleware/auth.js";

export const employeeRouter = Router();
employeeRouter.use(authenticate, authorize("ADMIN", "MANAGER"));

employeeRouter.get("/", async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: req.user!.role === "MANAGER" ? { managerId: req.user!.id } : {},
      select: { id: true, fullName: true, email: true, role: true, department: true, designation: true, managerId: true, isActive: true },
      orderBy: { fullName: "asc" },
    });
    res.json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
});

employeeRouter.post("/", authorize("ADMIN"), async (req, res, next) => {
  try {
    const body = z.object({
      fullName: z.string().min(2),
      email: z.string().email(),
      password: z.string().min(8),
      role: z.enum(["EMPLOYEE", "MANAGER", "ADMIN"]).default("EMPLOYEE"),
      department: z.string().optional(),
      designation: z.string().optional(),
      managerId: z.string().optional(),
    }).parse(req.body);
    const user = await prisma.user.create({
      data: {
        fullName: body.fullName,
        email: body.email.toLowerCase(),
        passwordHash: await bcrypt.hash(body.password, 12),
        forcePasswordChange: true,
        role: body.role,
        department: body.department,
        designation: body.designation,
        managerId: body.managerId,
      },
      select: { id: true, fullName: true, email: true, role: true, department: true, designation: true, managerId: true, isActive: true },
    });
    res.status(201).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
});

employeeRouter.put("/:id", authorize("ADMIN"), async (req, res, next) => {
  try {
    const body = z.object({
      fullName: z.string().min(2).optional(),
      email: z.string().email().optional(),
      role: z.enum(["EMPLOYEE", "MANAGER", "ADMIN"]).optional(),
      department: z.string().optional(),
      designation: z.string().optional(),
      managerId: z.string().nullable().optional(),
      isActive: z.boolean().optional(),
      password: z.string().min(8).optional(),
    }).parse(req.body);
    const data: Record<string, unknown> = { ...body };
    delete data.password;
    if (body.password) data.passwordHash = await bcrypt.hash(body.password, 12);
    if (body.email) data.email = body.email.toLowerCase();
    const user = await prisma.user.update({
      where: { id: String(req.params.id) },
      data,
      select: { id: true, fullName: true, email: true, role: true, department: true, designation: true, managerId: true, isActive: true },
    });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
});
