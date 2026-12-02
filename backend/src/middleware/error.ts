import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    res.status(400).json({ success: false, error: "Validation failed", details: error.flatten() });
    return;
  }

  const message = error instanceof Error ? error.message : "Unexpected server error";
  const status = (error as { status?: number })?.status || 500;
  console.error(error);
  res.status(status).json({ success: false, error: status === 500 ? "Unexpected server error" : message });
}
