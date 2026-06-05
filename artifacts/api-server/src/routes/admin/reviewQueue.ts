import { Router } from "express";
import { db } from "@workspace/db";
import { conceptLevelsTable, mcqsTable, conceptsTable, branchesTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";

const router = Router();

router.get("/admin/review-queue", async (req, res) => {
  const conceptLevelRows = await db
    .select({
      id: conceptLevelsTable.id,
      type: conceptLevelsTable.id,
      conceptName: conceptsTable.name,
      branchName: branchesTable.name,
      levelNumber: conceptLevelsTable.levelNumber,
      reviewStatus: conceptLevelsTable.reviewStatus,
      reviewNote: conceptLevelsTable.reviewNote,
      generatedAt: conceptLevelsTable.generatedAt,
      analogy: conceptLevelsTable.analogy,
      bridge: conceptLevelsTable.bridge,
      formalDefinition: conceptLevelsTable.formalDefinition,
      productExample: conceptLevelsTable.productExample,
    })
    .from(conceptLevelsTable)
    .innerJoin(conceptsTable, eq(conceptLevelsTable.conceptId, conceptsTable.id))
    .innerJoin(branchesTable, eq(conceptsTable.branchId, branchesTable.id))
    .where(eq(conceptLevelsTable.reviewStatus, "pending_review"));

  const mcqRows = await db
    .select({
      id: mcqsTable.id,
      conceptLevelId: mcqsTable.conceptLevelId,
      conceptName: conceptsTable.name,
      branchName: branchesTable.name,
      levelNumber: conceptLevelsTable.levelNumber,
      question: mcqsTable.question,
      optionA: mcqsTable.optionA,
      optionB: mcqsTable.optionB,
      optionC: mcqsTable.optionC,
      optionD: mcqsTable.optionD,
      correctOption: mcqsTable.correctOption,
      explanation: mcqsTable.explanation,
      reviewStatus: mcqsTable.reviewStatus,
      reviewNote: mcqsTable.reviewNote,
    })
    .from(mcqsTable)
    .innerJoin(conceptLevelsTable, eq(mcqsTable.conceptLevelId, conceptLevelsTable.id))
    .innerJoin(conceptsTable, eq(conceptLevelsTable.conceptId, conceptsTable.id))
    .innerJoin(branchesTable, eq(conceptsTable.branchId, branchesTable.id))
    .where(eq(mcqsTable.reviewStatus, "pending_review"));

  const cards = conceptLevelRows.map(r => ({
    kind: "card" as const,
    id: r.id,
    conceptName: r.conceptName,
    branchName: r.branchName,
    levelNumber: r.levelNumber,
    reviewStatus: r.reviewStatus,
    reviewNote: r.reviewNote,
    generatedAt: r.generatedAt,
    preview: r.analogy?.slice(0, 120),
    data: { analogy: r.analogy, bridge: r.bridge, formalDefinition: r.formalDefinition, productExample: r.productExample },
  }));

  const mcqs = mcqRows.map(r => ({
    kind: "mcq" as const,
    id: r.id,
    conceptLevelId: r.conceptLevelId,
    conceptName: r.conceptName,
    branchName: r.branchName,
    levelNumber: r.levelNumber,
    reviewStatus: r.reviewStatus,
    reviewNote: r.reviewNote,
    generatedAt: null,
    preview: r.question?.slice(0, 120),
    data: { question: r.question, optionA: r.optionA, optionB: r.optionB, optionC: r.optionC, optionD: r.optionD, correctOption: r.correctOption, explanation: r.explanation },
  }));

  const all = [...cards, ...mcqs].sort((a, b) => {
    const ta = a.generatedAt ? new Date(a.generatedAt).getTime() : 0;
    const tb = b.generatedAt ? new Date(b.generatedAt).getTime() : 0;
    return tb - ta;
  });

  res.json(all);
});

router.post("/admin/review-queue/bulk", async (req, res) => {
  const { action, conceptLevelIds = [], mcqIds = [], note } = req.body as {
    action: "approve" | "reject";
    conceptLevelIds?: number[];
    mcqIds?: number[];
    note?: string;
  };

  if (action !== "approve" && action !== "reject") {
    res.status(400).json({ error: "action must be 'approve' or 'reject'" });
    return;
  }
  if (action === "reject" && !note) {
    res.status(400).json({ error: "note is required when rejecting" });
    return;
  }
  if (conceptLevelIds.length === 0 && mcqIds.length === 0) {
    res.status(400).json({ error: "No IDs provided" });
    return;
  }

  const status = (action === "approve" ? "approved" : "rejected") as "approved" | "rejected";
  const updates = {
    reviewStatus: status,
    reviewNote: note ?? null,
  } as const satisfies { reviewStatus: "approved" | "rejected"; reviewNote: string | null };

  if (conceptLevelIds.length > 0) {
    await db
      .update(conceptLevelsTable)
      .set(updates)
      .where(inArray(conceptLevelsTable.id, conceptLevelIds));
  }

  if (mcqIds.length > 0) {
    await db
      .update(mcqsTable)
      .set(updates)
      .where(inArray(mcqsTable.id, mcqIds));
  }

  res.json({ ok: true, updated: conceptLevelIds.length + mcqIds.length });
});

export default router;
