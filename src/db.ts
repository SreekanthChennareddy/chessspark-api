import { PrismaClient } from "@prisma/client";

// Single shared Prisma client instance for the backend.
export const prisma = new PrismaClient();

/**
 * Runs a lightweight query to verify PostgreSQL is reachable.
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
