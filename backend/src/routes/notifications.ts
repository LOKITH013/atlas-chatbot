import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";

export const notificationRouter = Router();
notificationRouter.use(authenticate);

notificationRouter.get("/", async (req, res, next) => {
  try {
    const items = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
});

notificationRouter.patch("/:id/read", async (req, res, next) => {
  try {
    const item = await prisma.notification.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!item) {
      res.status(404).json({ success: false, error: "Notification not found" });
      return;
    }
    await prisma.notification.update({ where: { id: item.id }, data: { isRead: true } });
    res.json({ success: true, data: null });
  } catch (error) {
    next(error);
  }
});
