import { Router } from "express";
import { db } from "@workspace/db";
import { conceptsTable, conceptLevelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/concepts", async (req, res) => {
  const branchId = req.query.branchId ? Number(req.query.branchId) : undefined;
  const q = db.select().from(conceptsTable).orderBy(conceptsTable.displayOrder);
  const rows = branchId
    ? await q.where(eq(conceptsTable.branchId, branchId))
    : await q;
  res.json(rows);
});

router.post("/admin/concepts", async (req, res) => {
  const { branchId, name, displayOrder } = req.body as { branchId: number; name: string; displayOrder?: number };
  const [created] = await db.insert(conceptsTable).values({ branchId, name, displayOrder: displayOrder ?? 0 }).returning();
  res.json(created);
});

router.put("/admin/concepts/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, displayOrder } = req.body as { name?: string; displayOrder?: number };
  const [updated] = await db.update(conceptsTable).set({ name, displayOrder }).where(eq(conceptsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/concepts/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(conceptsTable).where(eq(conceptsTable.id, id));
  res.json({ ok: true });
});

router.get("/admin/concepts/:id/levels", async (req, res) => {
  const conceptId = Number(req.params.id);
  const levels = await db.select().from(conceptLevelsTable).where(eq(conceptLevelsTable.conceptId, conceptId)).orderBy(conceptLevelsTable.levelNumber);
  res.json(levels);
});

export default router;
