ALTER TABLE "User"
  ADD COLUMN "googleSubject" TEXT,
  ADD COLUMN "forcePasswordChange" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "User_googleSubject_key" ON "User"("googleSubject");
