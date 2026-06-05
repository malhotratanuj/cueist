import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  userBadgesTable,
  userConceptProgressTable,
  userMcqAnswersTable,
  conceptLevelsTable,
  conceptsTable,
  branchesTable,
  mcqsTable,
} from "@workspace/db/schema";
import { eq, sql, inArray, and } from "drizzle-orm";

const router = Router();

router.get("/leaderboard/:productId", async (req, res): Promise<void> => {
  const productId = parseInt(req.params.productId, 10);
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid productId" });
    return;
  }

  const limit = Math.min(
    parseInt((req.query.limit as string) || "50", 10),
    100,
  );

  // Resolve all concept level IDs belonging to this product
  const branches = await db
    .select({ id: branchesTable.id })
    .from(branchesTable)
    .where(eq(branchesTable.productId, productId));

  if (!branches.length) {
    res.json([]);
    return;
  }

  const concepts = await db
    .select({ id: conceptsTable.id })
    .from(conceptsTable)
    .where(inArray(conceptsTable.branchId, branches.map((b) => b.id)));

  if (!concepts.length) {
    res.json([]);
    return;
  }

  const levels = await db
    .select({ id: conceptLevelsTable.id })
    .from(conceptLevelsTable)
    .where(inArray(conceptLevelsTable.conceptId, concepts.map((c) => c.id)));

  if (!levels.length) {
    res.json([]);
    return;
  }

  const levelIds = levels.map((l) => l.id);

  // All MCQ IDs that belong to this product's concept levels
  const productMcqs = await db
    .select({ id: mcqsTable.id, pointsReward: mcqsTable.pointsReward })
    .from(mcqsTable)
    .where(inArray(mcqsTable.conceptLevelId, levelIds));

  const productMcqIds = productMcqs.map((m) => m.id);

  // Sum concept-level completion points per user for this product
  const conceptPoints = await db
    .select({
      userId: userConceptProgressTable.userId,
      pts: sql<number>`sum(${userConceptProgressTable.pointsEarned})`.as("pts"),
    })
    .from(userConceptProgressTable)
    .where(inArray(userConceptProgressTable.conceptLevelId, levelIds))
    .groupBy(userConceptProgressTable.userId);

  // Sum MCQ points per user for correct answers on this product's MCQs
  const mcqPoints =
    productMcqIds.length > 0
      ? await db
          .select({
            userId: userMcqAnswersTable.userId,
            pts: sql<number>`sum(${mcqsTable.pointsReward})`.as("pts"),
          })
          .from(userMcqAnswersTable)
          .innerJoin(mcqsTable, eq(userMcqAnswersTable.mcqId, mcqsTable.id))
          .where(
            and(
              inArray(userMcqAnswersTable.mcqId, productMcqIds),
              eq(userMcqAnswersTable.correct, true),
            ),
          )
          .groupBy(userMcqAnswersTable.userId)
      : [];

  // Merge both point sources per user
  const pointsMap = new Map<string, number>();
  for (const row of conceptPoints) {
    pointsMap.set(row.userId, (pointsMap.get(row.userId) ?? 0) + Number(row.pts));
  }
  for (const row of mcqPoints) {
    pointsMap.set(row.userId, (pointsMap.get(row.userId) ?? 0) + Number(row.pts));
  }

  if (pointsMap.size === 0) {
    res.json([]);
    return;
  }

  const userIds = [...pointsMap.keys()];

  const [users, badgeCounts] = await Promise.all([
    db
      .select({ id: usersTable.id, username: usersTable.username })
      .from(usersTable)
      .where(inArray(usersTable.id, userIds)),
    db
      .select({
        userId: userBadgesTable.userId,
        badgeCount: sql<number>`count(*)`.as("badge_count"),
      })
      .from(userBadgesTable)
      .where(inArray(userBadgesTable.userId, userIds))
      .groupBy(userBadgesTable.userId),
  ]);

  const badgeMap = Object.fromEntries(
    badgeCounts.map((b) => [b.userId, Number(b.badgeCount)]),
  );
  const userMap = Object.fromEntries(users.map((u) => [u.id, u.username]));

  const sorted = [...pointsMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  res.json(
    sorted.map(([uid, totalPoints], index) => ({
      rank: index + 1,
      userId: uid,
      username: userMap[uid] ?? uid,
      totalPoints,
      badgeCount: badgeMap[uid] ?? 0,
    })),
  );
});

export default router;
