import { Router } from "express";
import { db } from "@workspace/db";
import {
  userConceptProgressTable,
  conceptLevelsTable,
  conceptsTable,
  branchesTable,
  badgesTable,
  userBadgesTable,
  usersTable,
  mcqsTable,
  userMcqAnswersTable,
} from "@workspace/db/schema";
import { eq, and, count, sql, inArray } from "drizzle-orm";
import { getAuth } from "@clerk/express";

const router = Router();

router.post("/progress/complete", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { conceptLevelId } = req.body as { conceptLevelId: number };
  if (!conceptLevelId) {
    res.status(400).json({ error: "conceptLevelId required" });
    return;
  }

  const level = await db
    .select()
    .from(conceptLevelsTable)
    .where(eq(conceptLevelsTable.id, conceptLevelId))
    .limit(1);

  if (!level.length) {
    res.status(404).json({ error: "Concept level not found" });
    return;
  }

  const thisLevel = level[0];

  // ── Prerequisite guard ──────────────────────────────────────────────────
  // L2+ levels require the previous level to be completed first
  if (thisLevel.levelNumber > 1) {
    const prevLevel = await db
      .select()
      .from(conceptLevelsTable)
      .where(
        and(
          eq(conceptLevelsTable.conceptId, thisLevel.conceptId),
          eq(conceptLevelsTable.levelNumber, thisLevel.levelNumber - 1),
        ),
      )
      .limit(1);

    if (prevLevel.length) {
      const prevCompleted = await db
        .select()
        .from(userConceptProgressTable)
        .where(
          and(
            eq(userConceptProgressTable.userId, userId),
            eq(userConceptProgressTable.conceptLevelId, prevLevel[0].id),
            eq(userConceptProgressTable.state, "completed"),
          ),
        )
        .limit(1);

      if (!prevCompleted.length) {
        res.status(403).json({ error: "Previous level must be completed first" });
        return;
      }
    }
  }

  const existing = await db
    .select()
    .from(userConceptProgressTable)
    .where(
      and(
        eq(userConceptProgressTable.userId, userId),
        eq(userConceptProgressTable.conceptLevelId, conceptLevelId),
      ),
    )
    .limit(1);

  if (existing.length && existing[0].state === "completed") {
    const user = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    res.json({
      pointsEarned: 0,
      totalPoints: user[0]?.totalPoints ?? 0,
      badgesAwarded: [],
      levelUnlocked: false,
      unlockedLevelNumber: null,
    });
    return;
  }

  const pointsEarned = thisLevel.pointsReward;

  await db
    .insert(userConceptProgressTable)
    .values({
      userId,
      conceptLevelId,
      state: "completed",
      pointsEarned,
      completedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [
        userConceptProgressTable.userId,
        userConceptProgressTable.conceptLevelId,
      ],
      set: {
        state: "completed",
        pointsEarned,
        completedAt: new Date(),
      },
    });

  await db
    .insert(usersTable)
    .values({ id: userId, username: userId, email: "", totalPoints: pointsEarned })
    .onConflictDoUpdate({
      target: usersTable.id,
      set: { totalPoints: sql`${usersTable.totalPoints} + ${pointsEarned}` },
    });

  const user = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  const concept = await db
    .select()
    .from(conceptsTable)
    .where(eq(conceptsTable.id, thisLevel.conceptId))
    .limit(1);

  const branch = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.id, concept[0]?.branchId ?? 0))
    .limit(1);

  const badgesAwarded: Array<{
    id: number;
    name: string;
    description: string;
    branchName: string;
    levelNumber: number;
  }> = [];

  if (branch.length) {
    const branchBadges = await db
      .select()
      .from(badgesTable)
      .where(eq(badgesTable.branchId, branch[0].id));

    for (const badge of branchBadges) {
      const alreadyHas = await db
        .select()
        .from(userBadgesTable)
        .where(
          and(
            eq(userBadgesTable.userId, userId),
            eq(userBadgesTable.badgeId, badge.id),
          ),
        )
        .limit(1);

      if (alreadyHas.length) continue;

      const requiredLevels = await db
        .select({ id: conceptLevelsTable.id })
        .from(conceptLevelsTable)
        .innerJoin(conceptsTable, eq(conceptLevelsTable.conceptId, conceptsTable.id))
        .where(
          and(
            eq(conceptsTable.branchId, branch[0].id),
            eq(conceptLevelsTable.levelNumber, badge.levelRequired),
          ),
        );

      if (!requiredLevels.length) continue;

      const completedRequired = await db
        .select({ cnt: count() })
        .from(userConceptProgressTable)
        .where(
          and(
            eq(userConceptProgressTable.userId, userId),
            eq(userConceptProgressTable.state, "completed"),
            inArray(
              userConceptProgressTable.conceptLevelId,
              requiredLevels.map((l) => l.id),
            ),
          ),
        );

      const completedCount = Number(completedRequired[0]?.cnt ?? 0);

      if (completedCount >= requiredLevels.length) {
        await db.insert(userBadgesTable).values({
          userId,
          badgeId: badge.id,
        });
        badgesAwarded.push({
          id: badge.id,
          name: badge.name,
          description: badge.description,
          branchName: branch[0].name,
          levelNumber: badge.levelRequired,
        });
      }
    }
  }

  const nextLevel = await db
    .select()
    .from(conceptLevelsTable)
    .where(
      and(
        eq(conceptLevelsTable.conceptId, thisLevel.conceptId),
        eq(conceptLevelsTable.levelNumber, thisLevel.levelNumber + 1),
      ),
    )
    .limit(1);

  res.json({
    pointsEarned,
    totalPoints: user[0]?.totalPoints ?? pointsEarned,
    badgesAwarded,
    levelUnlocked: nextLevel.length > 0,
    unlockedLevelNumber: nextLevel.length > 0 ? nextLevel[0].levelNumber : null,
  });
});

router.post("/progress/mcq", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { mcqId, selectedOption } = req.body as {
    mcqId: number;
    selectedOption: "a" | "b" | "c" | "d";
  };

  if (!mcqId || !selectedOption) {
    res.status(400).json({ error: "mcqId and selectedOption required" });
    return;
  }

  const mcq = await db
    .select()
    .from(mcqsTable)
    .where(eq(mcqsTable.id, mcqId))
    .limit(1);

  if (!mcq.length) {
    res.status(404).json({ error: "MCQ not found" });
    return;
  }

  const q = mcq[0];

  // Idempotency: check if this user has already answered this MCQ
  const existingAnswer = await db
    .select()
    .from(userMcqAnswersTable)
    .where(
      and(
        eq(userMcqAnswersTable.userId, userId),
        eq(userMcqAnswersTable.mcqId, mcqId),
      ),
    )
    .limit(1);

  if (existingAnswer.length) {
    const prev = existingAnswer[0];
    res.json({
      correct: prev.correct,
      correctOption: q.correctOption,
      explanation: q.explanation,
      pointsEarned: 0,
      alreadyAnswered: true,
    });
    return;
  }

  const correct = selectedOption === q.correctOption;
  const pointsEarned = correct ? q.pointsReward : 0;

  await db.insert(userMcqAnswersTable).values({
    userId,
    mcqId,
    selectedOption,
    correct,
  });

  if (correct) {
    await db
      .insert(usersTable)
      .values({ id: userId, username: userId, email: "", totalPoints: pointsEarned })
      .onConflictDoUpdate({
        target: usersTable.id,
        set: { totalPoints: sql`${usersTable.totalPoints} + ${pointsEarned}` },
      });
  }

  res.json({
    correct,
    correctOption: q.correctOption,
    explanation: q.explanation,
    pointsEarned,
    alreadyAnswered: false,
  });
});

export default router;
