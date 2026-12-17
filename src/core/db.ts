import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  adminPrisma?: PrismaClient;
};

export const db =
  globalForPrisma.adminPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.adminPrisma = db;
}
