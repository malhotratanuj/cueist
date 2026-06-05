import { Router } from "express";
import { db } from "@workspace/db";
import {
  usersTable,
  userBadgesTable,
  badgesTable,
  branchesTable,
} from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { getAuth } from "@clerk/express";

const router = Router();

router.get("/profile", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  let user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (!user.length) {
    const username =
      (req as unknown as { auth?: { username?: string } }).auth?.username ??
      userId.slice(0, 8);
    await db.insert(usersTable).values({
      id: userId,
      username,
      email: "",
      totalPoints: 0,
    }).onConflictDoNothing();
    user = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
  }

  const userBadgesResult = await db
    .select({
      badge: badgesTable,
      branch: branchesTable,
      awardedAt: userBadgesTable.awardedAt,
    })
    .from(userBadgesTable)
    .innerJoin(badgesTable, eq(userBadgesTable.badgeId, badgesTable.id))
    .innerJoin(branchesTable, eq(badgesTable.branchId, branchesTable.id))
    .where(eq(userBadgesTable.userId, userId))
    .orderBy(desc(userBadgesTable.awardedAt));

  const allUsers = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.totalPoints));

  const leaderboardRank =
    allUsers.findIndex((u) => u.id === userId) + 1;

  res.json({
    userId,
    username: user[0]?.username ?? userId,
    totalPoints: user[0]?.totalPoints ?? 0,
    leaderboardRank,
    badges: userBadgesResult.map((r) => ({
      id: r.badge.id,
      name: r.badge.name,
      description: r.badge.description,
      iconUrl: r.badge.iconUrl ?? undefined,
      branchName: r.branch.name,
      levelRequired: r.badge.levelRequired,
      earnedAt: r.awardedAt,
    })),
  });
});

export default router;
