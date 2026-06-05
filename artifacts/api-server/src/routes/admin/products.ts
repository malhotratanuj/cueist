import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/admin/products", async (req, res) => {
  const rows = await db.select().from(productsTable).orderBy(productsTable.id);
  res.json(rows);
});

router.post("/admin/products", async (req, res) => {
  const { name, description, coverImage, tier, status } = req.body as {
    name: string; description: string; coverImage?: string; tier?: "free" | "paid"; status?: "active" | "coming_soon" | "archived";
  };
  const [created] = await db.insert(productsTable).values({ name, description, coverImage, tier: tier ?? "free", status: status ?? "active" }).returning();
  res.json(created);
});

router.put("/admin/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { name, description, coverImage, tier, status } = req.body as {
    name?: string; description?: string; coverImage?: string; tier?: "free" | "paid"; status?: "active" | "coming_soon" | "archived";
  };
  const [updated] = await db.update(productsTable).set({ name, description, coverImage, tier, status }).where(eq(productsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/admin/products/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.json({ ok: true });
});

export default router;
