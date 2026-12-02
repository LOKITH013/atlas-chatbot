import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { authRouter } from "./routes/auth.js";
import { timesheetRouter } from "./routes/timesheets.js";
import { approvalRouter } from "./routes/approvals.js";
import { projectRouter } from "./routes/projects.js";
import { employeeRouter } from "./routes/employees.js";
import { reportRouter } from "./routes/reports.js";
import { notificationRouter } from "./routes/notifications.js";
import { chatbotRouter } from "./routes/chatbot.js";
import { errorHandler } from "./middleware/error.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

app.get("/api/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});
app.use("/api/auth", authLimiter, authRouter);
app.use("/api/timesheets", timesheetRouter);
app.use("/api/approvals", approvalRouter);
app.use("/api/projects", projectRouter);
app.use("/api/employees", employeeRouter);
app.use("/api/reports", reportRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/chatbot", chatbotRouter);
app.use(errorHandler);
