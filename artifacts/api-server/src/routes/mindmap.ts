import { Router } from "express";
import { db } from "@workspace/db";
import {
  productsTable,
  branchesTable,
  conceptsTable,
  conceptLevelsTable,
  userConceptProgressTable,
} from "@workspace/db/schema";
import { eq, and, or, isNull } from "drizzle-orm";
import { getAuth } from "@clerk/express";

const router = Router();

router.get("/mindmap/:productId", async (req, res): Promise<void> => {
  const productId = parseInt(req.params.productId, 10);
  if (isNaN(productId)) {
    res.status(400).json({ error: "Invalid productId" });
    return;
  }

  const { userId } = getAuth(req);

  const product = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, productId))
    .limit(1);

  if (!product.length) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  const branches = await db
    .select()
    .from(branchesTable)
    .where(eq(branchesTable.productId, productId))
    .orderBy(branchesTable.displayOrder);

  const concepts = await db
    .select()
    .from(conceptsTable)
    .orderBy(conceptsTable.displayOrder);

  const levels = await db.select().from(conceptLevelsTable)
    .where(or(eq(conceptLevelsTable.reviewStatus, "approved"), isNull(conceptLevelsTable.reviewStatus)));

  let completedLevelIds = new Set<number>();
  if (userId) {
    const progress = await db
      .select()
      .from(userConceptProgressTable)
      .where(
        and(
          eq(userConceptProgressTable.userId, userId),
          eq(userConceptProgressTable.state, "completed"),
        ),
      );
    completedLevelIds = new Set(progress.map((p) => p.conceptLevelId));
  }

  const branchData = branches.map((branch) => {
    const branchConcepts = concepts.filter((c) => c.branchId === branch.id);

    const nodes = branchConcepts.flatMap((concept) => {
      const conceptLevels = levels
        .filter((l) => l.conceptId === concept.id)
        .sort((a, b) => a.levelNumber - b.levelNumber);

      return conceptLevels.map((level) => {
        let state: "unvisited" | "in_progress" | "completed" | "locked" =
          "unvisited";

        if (completedLevelIds.has(level.id)) {
          // This level is done
          state = "completed";
        } else if (level.levelNumber === 1) {
          // L1 is always available to start — unvisited until touched
          state = "unvisited";
        } else {
          // L2+: check whether previous level is completed
          const prevLevel = conceptLevels.find(
            (l) => l.levelNumber === level.levelNumber - 1,
          );
          if (prevLevel && completedLevelIds.has(prevLevel.id)) {
            // Previous level done → this level is unlocked and ready
            state = "in_progress";
          } else {
            // Previous level not yet done → still locked
            state = "locked";
          }
        }

        return {
          id: level.id,
          conceptId: concept.id,
          name: concept.name,
          levelNumber: level.levelNumber,
          isNewAtThisLevel: level.isNewAtThisLevel,
          state,
          pointsEarned: level.pointsReward,
        };
      });
    });

    return {
      branch: {
        id: branch.id,
        name: branch.name,
        description: branch.description,
        icon: branch.icon,
        displayOrder: branch.displayOrder,
      },
      nodes,
    };
  });

  res.json({
    product: {
      id: product[0].id,
      name: product[0].name,
      description: product[0].description,
      coverImage: product[0].coverImage ?? undefined,
      tier: product[0].tier,
      status: product[0].status,
    },
    branches: branchData,
  });
});

export default router;
