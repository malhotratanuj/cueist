import { Router } from "express";
import { db } from "@workspace/db";
import { mcqsTable, conceptLevelsTable, conceptsTable, branchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/mcqs", async (req, res) => {
  const conceptLevelId = req.query.conceptLevelId ? Number(req.query.conceptLevelId) : undefined;
  const reviewStatus = req.query.reviewStatus as string | undefined;

  const rows = await db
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
      pointsReward: mcqsTable.pointsReward,
      displayOrder: mcqsTable.displayOrder,
      reviewStatus: mcqsTable.reviewStatus,
      reviewNote: mcqsTable.reviewNote,
    })
    .from(mcqsTable)
    .innerJoin(conceptLevelsTable, eq(mcqsTable.conceptLevelId, conceptLevelsTable.id))
    .innerJoin(conceptsTable, eq(conceptLevelsTable.conceptId, conceptsTable.id))
    .innerJoin(branchesTable, eq(conceptsTable.branchId, branchesTable.id));

  let filtered = rows;
  if (conceptLevelId) filtered = filtered.filter(r => r.conceptLevelId === conceptLevelId);
  if (reviewStatus) filtered = filtered.filter(r => r.reviewStatus === reviewStatus);

  res.json(filtered);
});

router.post("/admin/mcqs", async (req, res) => {
  const { conceptLevelId, question, optionA, optionB, optionC, optionD, correctOption, explanation, pointsReward, displayOrder, reviewStatus } = req.body as {
    conceptLevelId: number; question: string; optionA: string; optionB: string; optionC: string; optionD: string;
    correctOption: "a" | "b" | "c" | "d"; explanation: string; pointsReward?: number; displayOrder?: number;
    reviewStatus?: "pending_review" | "approved" | "rejected";
  };
  const [created] = await db.insert(mcqsTable).values({
    conceptLevelId, question, optionA, optionB, optionC, optionD, correctOption, explanation,
    pointsReward: pointsReward ?? 5, displayOrder: displayOrder ?? 0, reviewStatus: reviewStatus ?? "approved",
  }).returning();
  res.json(created);
});

router.put("/admin/mcqs/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { question, optionA, optionB, optionC, optionD, correctOption, explanation, pointsReward, displayOrder, reviewStatus, reviewNote } = req.body as {
    question?: string; optionA?: string; optionB?: string; optionC?: string; optionD?: string;
    correctOption?: "a" | "b" | "c" | "d"; explanation?: string; pointsReward?: number; displayOrder?: number;
    reviewStatus?: "pending_review" | "approved" | "rejected"; reviewNote?: string;
  };
  const [updated] = await db.update(mcqsTable).set({ question, optionA, optionB, optionC, optionD, correctOption, explanation, pointsReward, displayOrder, reviewStatus, reviewNote }).where(eq(mcqsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/mcqs/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(mcqsTable).where(eq(mcqsTable.id, id));
  res.json({ ok: true });
});

export default router;
