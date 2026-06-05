import { Router } from "express";
import { db } from "@workspace/db";
import {
  conceptLevelsTable,
  conceptsTable,
  mcqsTable,
  conceptResourcesTable,
  resourcesTable,
} from "@workspace/db/schema";
import { eq, and, or, isNull } from "drizzle-orm";

const router = Router();

router.get("/concepts/:conceptLevelId", async (req, res): Promise<void> => {
  const conceptLevelId = parseInt(req.params.conceptLevelId, 10);
  if (isNaN(conceptLevelId)) {
    res.status(400).json({ error: "Invalid conceptLevelId" });
    return;
  }

  const levels = await db
    .select()
    .from(conceptLevelsTable)
    .where(and(eq(conceptLevelsTable.id, conceptLevelId), or(eq(conceptLevelsTable.reviewStatus, "approved"), isNull(conceptLevelsTable.reviewStatus))))
    .limit(1);

  if (!levels.length) {
    res.status(404).json({ error: "Concept level not found" });
    return;
  }

  const level = levels[0];

  const concept = await db
    .select()
    .from(conceptsTable)
    .where(eq(conceptsTable.id, level.conceptId))
    .limit(1);

  if (!concept.length) {
    res.status(404).json({ error: "Concept not found" });
    return;
  }

  const conceptResources = await db
    .select({
      resource: resourcesTable,
    })
    .from(conceptResourcesTable)
    .innerJoin(
      resourcesTable,
      eq(conceptResourcesTable.resourceId, resourcesTable.id),
    )
    .where(eq(conceptResourcesTable.conceptLevelId, conceptLevelId));

  res.json({
    id: level.id,
    conceptId: concept[0].id,
    conceptName: concept[0].name,
    levelNumber: level.levelNumber,
    analogy: level.analogy,
    bridge: level.bridge,
    formalDefinition: level.formalDefinition,
    productExample: level.productExample,
    isNewAtThisLevel: level.isNewAtThisLevel,
    resources: conceptResources.map((cr) => ({
      id: cr.resource.id,
      title: cr.resource.title,
      url: cr.resource.url,
      type: cr.resource.type,
      author: cr.resource.author ?? undefined,
    })),
  });
});

router.get("/concepts/:conceptLevelId/mcqs", async (req, res): Promise<void> => {
  const conceptLevelId = parseInt(req.params.conceptLevelId, 10);
  if (isNaN(conceptLevelId)) {
    res.status(400).json({ error: "Invalid conceptLevelId" });
    return;
  }

  const questions = await db
    .select()
    .from(mcqsTable)
    .where(and(
      eq(mcqsTable.conceptLevelId, conceptLevelId),
      or(eq(mcqsTable.reviewStatus, "approved"), isNull(mcqsTable.reviewStatus)),
    ))
    .orderBy(mcqsTable.displayOrder);

  res.json(
    questions.map((q) => ({
      id: q.id,
      question: q.question,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
    })),
  );
});

export default router;
