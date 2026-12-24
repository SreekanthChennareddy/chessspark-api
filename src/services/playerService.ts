import { prisma } from "../db.js";
import {
  calculateRatingDelta,
  calculateXp,
  DAILY_GOAL_BONUS_XP,
  DAILY_GOAL_COUNT,
  getLevelProgress,
  getNewlyUnlockedBadges,
  updateStreak,
  type BadgeDefinition,
  type LevelProgress,
  type PuzzleAttemptInput,
} from "../core/index.js";

// Until Feature 5 (Google/Apple OAuth), use one local demo account so persistence works immediately.
export const DEMO_AUTH_SUBJECT = "demo-local-user";

export interface PlayerProfile {
  id: string;
  displayName: string;
  puzzleRating: number;
  xp: number;
  level: number;
  levelProgress: LevelProgress;
  currentStreak: number;
  longestStreak: number;
  lastSolvedDate: string | null;
  solvedCount: number;
  earnedBadgeCodes: string[];
  isPro: boolean;
  adsEnabled: boolean;
}

export interface BadgeStatus extends BadgeDefinition {
  unlocked: boolean;
  earnedAt: string | null;
}

export interface SubmitAttemptResult {
  xpEarned: number;
  bonusXp: number;
  ratingDelta: number;
  user: PlayerProfile;
  unlockedBadges: BadgeDefinition[];
}

export function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Finds or creates the local demo user in PostgreSQL.
 */
export async function getOrCreateDemoUser() {
  return prisma.user.upsert({
    where: { authSubject: DEMO_AUTH_SUBJECT },
    update: {},
    create: {
      authProvider: "google",
      authSubject: DEMO_AUTH_SUBJECT,
      displayName: "ChessSpark Player",
      puzzleRating: 800,
      xp: 0,
      level: 1,
      currentStreak: 0,
      longestStreak: 0,
      timezone: "UTC",
      isPro: false,
      adsEnabled: false,
    },
  });
}

export async function getPlayerProfileInDb(): Promise<PlayerProfile> {
  const user = await getOrCreateDemoUser();

  const [solvedCount, userBadges] = await Promise.all([
    prisma.puzzleAttempt.count({
      where: { userId: user.id, solved: true },
    }),
    prisma.userBadge.findMany({
      where: { userId: user.id },
      select: { badgeCode: true },
    }),
  ]);

  return {
    id: user.id,
    displayName: user.displayName,
    puzzleRating: user.puzzleRating,
    xp: user.xp,
    level: user.level,
    levelProgress: getLevelProgress(user.xp),
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastSolvedDate: user.lastSolvedDate,
    solvedCount,
    earnedBadgeCodes: userBadges.map((b) => b.badgeCode),
    isPro: user.isPro,
    adsEnabled: user.adsEnabled,
  };
}

export async function getBadgesInDb(): Promise<BadgeStatus[]> {
  const user = await getOrCreateDemoUser();

  const [badges, earned] = await Promise.all([
    prisma.badge.findMany({ orderBy: { code: "asc" } }),
    prisma.userBadge.findMany({ where: { userId: user.id } }),
  ]);

  const earnedMap = new Map(
    earned.map((row) => [row.badgeCode, row.earnedAt.toISOString()])
  );

  return badges.map((badge) => ({
    code: badge.code,
    title: badge.title,
    description: badge.description,
    iconName: badge.iconName,
    ruleConfig: badge.ruleConfig as Record<string, number | string>,
    unlocked: earnedMap.has(badge.code),
    earnedAt: earnedMap.get(badge.code) ?? null,
  }));
}

export async function submitAttemptInDb(
  puzzleId: string,
  input: PuzzleAttemptInput,
  today: string = getTodayUtcDate()
): Promise<SubmitAttemptResult | null> {
  const user = await getOrCreateDemoUser();

  return prisma.$transaction(async (tx) => {
    const puzzle = await tx.puzzle.findUnique({ where: { id: puzzleId } });
    if (!puzzle) {
      return null;
    }

    const baseXp = calculateXp(input);
    const ratingDelta = calculateRatingDelta({
      userRating: user.puzzleRating,
      puzzleRating: puzzle.rating,
      solved: input.solved,
      mistakes: input.mistakes,
      usedHint: input.usedHint,
    });

    // Check daily goal bonus (+25 XP on the 5th solved puzzle of the day).
    const dayStart = new Date(`${today}T00:00:00.000Z`);
    const dayEnd = new Date(`${today}T23:59:59.999Z`);
    const solvedTodayBefore = input.solved
      ? await tx.puzzleAttempt.count({
          where: {
            userId: user.id,
            solved: true,
            attemptedAt: { gte: dayStart, lte: dayEnd },
          },
        })
      : 0;

    const bonusXp =
      input.solved && solvedTodayBefore + 1 === DAILY_GOAL_COUNT
        ? DAILY_GOAL_BONUS_XP
        : 0;
    const totalAttemptXp = baseXp + bonusXp;

    await tx.puzzleAttempt.create({
      data: {
        userId: user.id,
        puzzleId: puzzle.id,
        solved: input.solved,
        mistakes: input.mistakes,
        usedHint: input.usedHint,
        xpEarned: totalAttemptXp,
        ratingDelta,
        durationMs: input.durationMs ?? 0,
      },
    });

    const newXp = user.xp + totalAttemptXp;
    const levelProgress = getLevelProgress(newXp);
    const newRating = Math.max(100, user.puzzleRating + ratingDelta);

    const streakUpdate = input.solved
      ? updateStreak(
          {
            currentStreak: user.currentStreak,
            longestStreak: user.longestStreak,
            lastSolvedDate: user.lastSolvedDate,
          },
          today
        )
      : {
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak,
          lastSolvedDate: user.lastSolvedDate,
        };

    const updatedUser = await tx.user.update({
      where: { id: user.id },
      data: {
        xp: newXp,
        level: levelProgress.level,
        puzzleRating: newRating,
        currentStreak: streakUpdate.currentStreak,
        longestStreak: streakUpdate.longestStreak,
        lastSolvedDate: streakUpdate.lastSolvedDate,
      },
    });

    // Compute stats for badge unlocks
    const [totalSolved, forkSolved, recentAttempts, existingBadges] =
      await Promise.all([
        tx.puzzleAttempt.count({
          where: { userId: user.id, solved: true },
        }),
        tx.puzzleAttempt.count({
          where: {
            userId: user.id,
            solved: true,
            puzzle: { themes: { has: "fork" } },
          },
        }),
        tx.puzzleAttempt.findMany({
          where: { userId: user.id },
          orderBy: { attemptedAt: "desc" },
          take: 10,
          select: { solved: true, mistakes: true, usedHint: true },
        }),
        tx.userBadge.findMany({
          where: { userId: user.id },
          select: { badgeCode: true },
        }),
      ]);

    let cleanStreak = 0;
    for (const attempt of recentAttempts) {
      if (attempt.solved && attempt.mistakes === 0 && !attempt.usedHint) {
        cleanStreak += 1;
      } else {
        break;
      }
    }

    const alreadyEarnedCodes = existingBadges.map((b) => b.badgeCode);
    const unlockedBadges = getNewlyUnlockedBadges(
      {
        totalSolved,
        currentStreak: updatedUser.currentStreak,
        forkSolved,
        cleanStreak,
      },
      alreadyEarnedCodes
    );

    if (unlockedBadges.length > 0) {
      // Only link badges that exist in the badges table (in case seed:badges wasn't run yet).
      const validBadges = await tx.badge.findMany({
        where: { code: { in: unlockedBadges.map((b) => b.code) } },
        select: { code: true },
      });

      if (validBadges.length > 0) {
        await tx.userBadge.createMany({
          data: validBadges.map((b) => ({
            userId: user.id,
            badgeCode: b.code,
          })),
          skipDuplicates: true,
        });
      }
    }

    return {
      xpEarned: baseXp,
      bonusXp,
      ratingDelta,
      unlockedBadges,
      user: {
        id: updatedUser.id,
        displayName: updatedUser.displayName,
        puzzleRating: updatedUser.puzzleRating,
        xp: updatedUser.xp,
        level: updatedUser.level,
        levelProgress,
        currentStreak: updatedUser.currentStreak,
        longestStreak: updatedUser.longestStreak,
        lastSolvedDate: updatedUser.lastSolvedDate,
        solvedCount: totalSolved,
        earnedBadgeCodes: [
          ...alreadyEarnedCodes,
          ...unlockedBadges.map((b) => b.code),
        ],
        isPro: updatedUser.isPro,
        adsEnabled: updatedUser.adsEnabled,
      },
    };
  });
}
