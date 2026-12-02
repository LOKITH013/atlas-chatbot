import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seed is disabled in production");
  }
  const demoPassword = process.env.DEMO_SEED_PASSWORD;
  if (!demoPassword || demoPassword.length < 12) {
    throw new Error("Set DEMO_SEED_PASSWORD to a development-only password of at least 12 characters");
  }
  const password = await bcrypt.hash(demoPassword, 12);

  const manager = await prisma.user.upsert({
    where: { email: "manager@atlas.com" },
    update: {},
    create: { fullName: "Maya Rodriguez", email: "manager@atlas.com", passwordHash: password, role: "MANAGER", department: "Engineering", forcePasswordChange: false },
  });
  const employee = await prisma.user.upsert({
    where: { email: "employee@atlas.com" },
    update: { managerId: manager.id },
    create: { fullName: "Jordan Lee", email: "employee@atlas.com", passwordHash: password, role: "EMPLOYEE", department: "Engineering", designation: "Software Engineer", managerId: manager.id, forcePasswordChange: false },
  });
  await prisma.user.upsert({
    where: { email: "admin@atlas.com" },
    update: {},
    create: { fullName: "Raghupathy Ponnusamy", email: "admin@atlas.com", passwordHash: password, role: "ADMIN", department: "Operations", forcePasswordChange: false },
  });

  const project = await prisma.project.upsert({
    where: { projectCode: "ATLAS-01" },
    update: {},
    create: {
      projectName: "Atlas Platform",
      projectCode: "ATLAS-01",
      description: "Conversational timesheet management platform",
      status: "ACTIVE",
      startDate: new Date("2026-01-01"),
    },
  });
  await prisma.projectMember.upsert({
    where: { projectId_employeeId: { projectId: project.id, employeeId: employee.id } },
    update: {},
    create: { projectId: project.id, employeeId: employee.id },
  });

  for (const categoryName of ["Development", "Testing", "Debugging", "Meetings", "Documentation", "Research", "Deployment", "Code Review", "Client Communication", "Support", "Other"]) {
    await prisma.taskCategory.upsert({
      where: { categoryName },
      update: {},
      create: { categoryName },
    });
  }

  const existing = await prisma.timesheet.findFirst({ where: { employeeId: employee.id, projectId: project.id } });
  if (!existing) {
    await prisma.timesheet.create({
      data: {
        employeeId: employee.id,
        projectId: project.id,
        entryDate: new Date(),
        totalHours: 6,
        status: "DRAFT",
        tasks: {
          create: [
            { taskName: "Backend API implementation", taskType: "Development", hours: 3, description: "Built timesheet routes" },
            { taskName: "API testing", taskType: "Testing", hours: 2, description: "Validated endpoints" },
            { taskName: "Daily documentation", taskType: "Documentation", hours: 1, description: "Updated implementation notes" },
          ],
        },
      },
    });
  }

  console.log("ATLAS seed complete");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
