import { Router } from "express";
import { db } from "@workspace/db";
import { badgesTable, branchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/badges", async (req, res) => {
  const rows = await db
    .select({ badge: badgesTable, branchName: branchesTable.name })
    .from(badgesTable)
    .innerJoin(branchesTable, eq(badgesTable.branchId, branchesTable.id))
    .orderBy(badgesTable.id);
  res.json(rows.map(r => ({ ...r.badge, branchName: r.branchName })));
});

router.post("/admin/badges", async (req, res) => {
  const { branchId, name, description, iconUrl, levelRequired } = req.body as {
    branchId: number; name: string; description: string; iconUrl?: string; levelRequired?: number;
  };
  const [created] = await db.insert(badgesTable).values({ branchId, name, description, iconUrl, levelRequired: levelRequired ?? 1 }).returning();
  res.json(created);
});

router.put("/admin/badges/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { branchId, name, description, iconUrl, levelRequired } = req.body as {
    branchId?: number; name?: string; description?: string; iconUrl?: string; levelRequired?: number;
  };
  const [updated] = await db.update(badgesTable).set({ branchId, name, description, iconUrl, levelRequired }).where(eq(badgesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/badges/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(badgesTable).where(eq(badgesTable.id, id));
  res.json({ ok: true });
});

export default router;
