import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { authenticate } from "../middleware/auth.js";
import { recognizeIntent } from "../chatbot/engine.js";

export const chatbotRouter = Router();
chatbotRouter.use(authenticate);

chatbotRouter.post("/message", async (req, res, next) => {
  try {
    const body = z.object({ message: z.string().trim().min(1).max(2000) }).parse(req.body);
    const result = recognizeIntent(body.message);
    await prisma.chatbotMessage.createMany({
      data: [
        { userId: req.user!.id, role: "user", content: body.message, intent: result.intent },
        { userId: req.user!.id, role: "assistant", content: result.reply, intent: result.intent },
      ],
    });
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

chatbotRouter.get("/history", async (req, res, next) => {
  try {
    const history = await prisma.chatbotMessage.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "asc" },
      take: 100,
    });
    res.json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
});
