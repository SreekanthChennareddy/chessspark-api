import "dotenv/config";
import { prisma } from "../src/db.js";
import { STARTER_BADGES } from "../src/core/badges.js";

async function main(): Promise<void> {
  console.log(`Seeding ${STARTER_BADGES.length} starter badges...`);

  for (const badge of STARTER_BADGES) {
    await prisma.badge.upsert({
      where: { code: badge.code },
      update: {
        title: badge.title,
        description: badge.description,
        iconName: badge.iconName,
        ruleConfig: badge.ruleConfig,
      },
      create: {
        code: badge.code,
        title: badge.title,
        description: badge.description,
        iconName: badge.iconName,
        ruleConfig: badge.ruleConfig,
      },
    });
  }

  console.log("Done! Starter badges are in PostgreSQL.");
}

main()
  .catch((error) => {
    console.error("Badge seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
