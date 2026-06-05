import { Router } from "express";
import { db } from "@workspace/db";
import { resourcesTable, conceptResourcesTable, conceptLevelsTable, conceptsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/resources", async (req, res) => {
  const rows = await db.select().from(resourcesTable).orderBy(resourcesTable.id);
  res.json(rows);
});

router.post("/admin/resources", async (req, res) => {
  const { title, url, type, author } = req.body as { title: string; url: string; type: "newsletter" | "podcast" | "article" | "video" | "book"; author?: string };
  const [created] = await db.insert(resourcesTable).values({ title, url, type, author }).returning();
  res.json(created);
});

router.put("/admin/resources/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { title, url, type, author } = req.body as { title?: string; url?: string; type?: "newsletter" | "podcast" | "article" | "video" | "book"; author?: string };
  const [updated] = await db.update(resourcesTable).set({ title, url, type, author }).where(eq(resourcesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/resources/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(resourcesTable).where(eq(resourcesTable.id, id));
  res.json({ ok: true });
});

router.get("/admin/concept-resources", async (req, res) => {
  const conceptLevelId = req.query.conceptLevelId ? Number(req.query.conceptLevelId) : undefined;
  let rows = await db
    .select({
      id: conceptResourcesTable.id,
      conceptLevelId: conceptResourcesTable.conceptLevelId,
      bestForLevel: conceptResourcesTable.bestForLevel,
      resource: resourcesTable,
      conceptName: conceptsTable.name,
      levelNumber: conceptLevelsTable.levelNumber,
    })
    .from(conceptResourcesTable)
    .innerJoin(resourcesTable, eq(conceptResourcesTable.resourceId, resourcesTable.id))
    .innerJoin(conceptLevelsTable, eq(conceptResourcesTable.conceptLevelId, conceptLevelsTable.id))
    .innerJoin(conceptsTable, eq(conceptLevelsTable.conceptId, conceptsTable.id));
  if (conceptLevelId) rows = rows.filter(r => r.conceptLevelId === conceptLevelId);
  res.json(rows.map(r => ({
    id: r.id,
    conceptLevelId: r.conceptLevelId,
    conceptName: r.conceptName,
    levelNumber: r.levelNumber,
    bestForLevel: r.bestForLevel,
    resource: r.resource,
  })));
});

router.post("/admin/concept-resources", async (req, res) => {
  const { conceptLevelId, resourceId, bestForLevel } = req.body as { conceptLevelId: number; resourceId: number; bestForLevel?: boolean };
  const [created] = await db.insert(conceptResourcesTable).values({ conceptLevelId, resourceId, bestForLevel: bestForLevel ?? false }).returning();
  res.json(created);
});

router.put("/admin/concept-resources/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { bestForLevel } = req.body as { bestForLevel: boolean };
  const [updated] = await db.update(conceptResourcesTable).set({ bestForLevel }).where(eq(conceptResourcesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/concept-resources/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(conceptResourcesTable).where(eq(conceptResourcesTable.id, id));
  res.json({ ok: true });
});

export default router;
