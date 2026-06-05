import { Router } from "express";
import { db } from "@workspace/db";
import { conceptLevelsTable, mcqsTable, conceptResourcesTable, resourcesTable, conceptsTable, branchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/concept-levels/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [cl] = await db.select().from(conceptLevelsTable).where(eq(conceptLevelsTable.id, id));
  if (!cl) { res.status(404).json({ error: "Not found" }); return; }
  const mcqs = await db.select().from(mcqsTable).where(eq(mcqsTable.conceptLevelId, id));
  const crRows = await db.select({ resource: resourcesTable }).from(conceptResourcesTable).innerJoin(resourcesTable, eq(conceptResourcesTable.resourceId, resourcesTable.id)).where(eq(conceptResourcesTable.conceptLevelId, id));
  res.json({ ...cl, mcqs, resources: crRows.map(r => r.resource) });
});

router.post("/admin/concept-levels", async (req, res) => {
  const { conceptId, levelNumber, analogy, bridge, formalDefinition, productExample, isNewAtThisLevel, pointsReward, reviewStatus } = req.body as {
    conceptId: number; levelNumber: number; analogy: string; bridge: string; formalDefinition: string; productExample: string;
    isNewAtThisLevel?: boolean; pointsReward?: number; reviewStatus?: "pending_review" | "approved" | "rejected";
  };
  const [created] = await db.insert(conceptLevelsTable).values({
    conceptId, levelNumber, analogy, bridge, formalDefinition, productExample,
    isNewAtThisLevel: isNewAtThisLevel ?? true, pointsReward: pointsReward ?? 10,
    reviewStatus: reviewStatus ?? "approved",
  }).returning();
  res.json(created);
});

router.put("/admin/concept-levels/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { analogy, bridge, formalDefinition, productExample, isNewAtThisLevel, pointsReward, reviewStatus, reviewNote } = req.body as {
    analogy?: string; bridge?: string; formalDefinition?: string; productExample?: string;
    isNewAtThisLevel?: boolean; pointsReward?: number; reviewStatus?: "pending_review" | "approved" | "rejected"; reviewNote?: string;
  };
  const [updated] = await db.update(conceptLevelsTable).set({ analogy, bridge, formalDefinition, productExample, isNewAtThisLevel, pointsReward, reviewStatus, reviewNote }).where(eq(conceptLevelsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/concept-levels/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(conceptLevelsTable).where(eq(conceptLevelsTable.id, id));
  res.json({ ok: true });
});

router.get("/admin/concept-levels", async (req, res) => {
  const conceptId = req.query.conceptId ? Number(req.query.conceptId) : undefined;
  const reviewStatus = req.query.reviewStatus as string | undefined;

  let query = db
    .select({
      id: conceptLevelsTable.id,
      conceptId: conceptLevelsTable.conceptId,
      conceptName: conceptsTable.name,
      branchName: branchesTable.name,
      levelNumber: conceptLevelsTable.levelNumber,
      analogy: conceptLevelsTable.analogy,
      bridge: conceptLevelsTable.bridge,
      formalDefinition: conceptLevelsTable.formalDefinition,
      productExample: conceptLevelsTable.productExample,
      isNewAtThisLevel: conceptLevelsTable.isNewAtThisLevel,
      pointsReward: conceptLevelsTable.pointsReward,
      reviewStatus: conceptLevelsTable.reviewStatus,
      reviewNote: conceptLevelsTable.reviewNote,
      generatedAt: conceptLevelsTable.generatedAt,
    })
    .from(conceptLevelsTable)
    .innerJoin(conceptsTable, eq(conceptLevelsTable.conceptId, conceptsTable.id))
    .innerJoin(branchesTable, eq(conceptsTable.branchId, branchesTable.id))
    .$dynamic();

  const rows = await query;

  let filtered = rows;
  if (conceptId) filtered = filtered.filter(r => r.conceptId === conceptId);
  if (reviewStatus) filtered = filtered.filter(r => r.reviewStatus === reviewStatus);

  res.json(filtered);
});

export default router;
