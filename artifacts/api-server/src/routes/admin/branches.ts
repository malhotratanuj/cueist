import { Router } from "express";
import { db } from "@workspace/db";
import { branchesTable, conceptsTable, conceptLevelsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/branches", async (req, res) => {
  const productId = req.query.productId ? Number(req.query.productId) : undefined;
  const q = db.select().from(branchesTable).orderBy(branchesTable.displayOrder);
  const rows = productId
    ? await q.where(eq(branchesTable.productId, productId))
    : await q;
  res.json(rows);
});

router.post("/admin/branches", async (req, res) => {
  const { productId, name, description, icon, displayOrder } = req.body as {
    productId: number; name: string; description: string; icon: string; displayOrder?: number;
  };
  const [created] = await db.insert(branchesTable).values({ productId, name, description, icon, displayOrder: displayOrder ?? 0 }).returning();
  res.json(created);
});

router.put("/admin/branches/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, description, icon, displayOrder } = req.body as { name?: string; description?: string; icon?: string; displayOrder?: number };
  const [updated] = await db.update(branchesTable).set({ name, description, icon, displayOrder }).where(eq(branchesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/branches/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(branchesTable).where(eq(branchesTable.id, id));
  res.json({ ok: true });
});

router.get("/admin/branches/:id/concepts", async (req, res) => {
  const branchId = Number(req.params.id);
  const concepts = await db.select().from(conceptsTable).where(eq(conceptsTable.branchId, branchId)).orderBy(conceptsTable.displayOrder);
  const result = await Promise.all(concepts.map(async (c) => {
    const levels = await db.select().from(conceptLevelsTable).where(eq(conceptLevelsTable.conceptId, c.id)).orderBy(conceptLevelsTable.levelNumber);
    return { ...c, levels };
  }));
  res.json(result);
});

export default router;
