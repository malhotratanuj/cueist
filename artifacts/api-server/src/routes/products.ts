import { Router } from "express";
import { db } from "@workspace/db";
import { productsTable } from "@workspace/db/schema";

const router = Router();

router.get("/products", async (_req, res) => {
  const products = await db.select().from(productsTable);
  const result = products.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    coverImage: p.coverImage ?? undefined,
    tier: p.tier,
    status: p.status,
  }));
  res.json(result);
});

export default router;
