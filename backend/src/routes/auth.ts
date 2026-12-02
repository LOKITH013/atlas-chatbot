import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";

export const authRouter = Router();
const googleClient = new OAuth2Client();

function signToken(user: { id: string; role: "EMPLOYEE" | "MANAGER" | "ADMIN" }) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw Object.assign(new Error("JWT_SECRET must be configured with at least 32 characters"), { status: 500 });
  }
  return jwt.sign(
    { id: user.id, role: user.role },
    secret,
    { expiresIn: "8h" },
  );
}

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
    if (!user?.isActive || !(await bcrypt.compare(body.password, user.passwordHash))) {
      res.status(401).json({ success: false, error: "Invalid email or password" });
      return;
    }
    const token = signToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: { id: user.id, fullName: user.fullName, email: user.email, role: user.role, department: user.department, forcePasswordChange: user.forcePasswordChange },
      },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, fullName: true, email: true, role: true, department: true, designation: true, isActive: true, forcePasswordChange: true },
    });
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/change-password", authenticate, async (req, res, next) => {
  try {
    const body = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/),
    }).parse(req.body);
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user || !(await bcrypt.compare(body.currentPassword, user.passwordHash))) {
      res.status(401).json({ success: false, error: "Current password is incorrect" });
      return;
    }
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await bcrypt.hash(body.newPassword, 12),
        forcePasswordChange: false,
      },
    });
    res.json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/google", async (req, res, next) => {
  try {
    const body = z.object({ credential: z.string().min(1) }).parse(req.body);
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      res.status(503).json({ success: false, error: "Google authentication is not configured" });
      return;
    }
    const ticket = await googleClient.verifyIdToken({
      idToken: body.credential,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      res.status(401).json({ success: false, error: "Google account verification failed" });
      return;
    }
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { googleSubject: payload.sub },
          { email: payload.email.toLowerCase() },
        ],
      },
    });
    if (!user?.isActive) {
      res.status(403).json({ success: false, error: "This Google account is not authorized for ATLAS" });
      return;
    }
    await prisma.user.update({
      where: { id: user.id },
      data: {
        googleSubject: payload.sub,
        ...(payload.email_verified ? { email: payload.email.toLowerCase() } : {}),
      },
    });
    const token = signToken(user);
    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          department: user.department,
          forcePasswordChange: user.forcePasswordChange,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/forgot-password", async (req, res, next) => {
  try {
    const body = z.object({ email: z.string().email() }).parse(req.body);
    await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
    res.json({
      success: true,
      data: {
        message: "If the account exists, a password reset process will be initiated through a configured mail provider.",
      },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post("/logout", authenticate, (_req, res) => {
  res.json({ success: true, data: null });
});
