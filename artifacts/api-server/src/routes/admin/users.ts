import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, userBadgesTable, userConceptProgressTable } from "@workspace/db";
import { eq, count, ilike, or, sql } from "drizzle-orm";

const router = Router();

const PAGE_SIZE = 20;

router.get("/admin/users", async (req, res) => {
  const search = (req.query.search as string | undefined)?.trim() ?? "";
  const page = Math.max(1, Number(req.query.page ?? 1));
  const offset = (page - 1) * PAGE_SIZE;

  const baseQuery = db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      email: usersTable.email,
      totalPoints: usersTable.totalPoints,
      bannedAt: usersTable.bannedAt,
      banReason: usersTable.banReason,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable);

  const withSearch = search
    ? baseQuery.where(or(ilike(usersTable.username, `%${search}%`), ilike(usersTable.email, `%${search}%`)))
    : baseQuery;

  const [users, [{ total }]] = await Promise.all([
    withSearch.orderBy(usersTable.createdAt).limit(PAGE_SIZE).offset(offset),
    search
      ? db.select({ total: count() }).from(usersTable).where(or(ilike(usersTable.username, `%${search}%`), ilike(usersTable.email, `%${search}%`)))
      : db.select({ total: count() }).from(usersTable),
  ]);

  const withCounts = await Promise.all(users.map(async (u) => {
    const [{ badgeCount }] = await db.select({ badgeCount: count() }).from(userBadgesTable).where(eq(userBadgesTable.userId, u.id));
    const [{ progressCount }] = await db.select({ progressCount: count() }).from(userConceptProgressTable).where(eq(userConceptProgressTable.userId, u.id));
    return { ...u, badgeCount: badgeCount ?? 0, conceptsCompleted: progressCount ?? 0 };
  }));

  res.json({
    users: withCounts,
    total: Number(total),
    page,
    pageSize: PAGE_SIZE,
    totalPages: Math.ceil(Number(total) / PAGE_SIZE),
  });
});

router.post("/admin/users/:id/ban", async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body as { reason?: string };
  const [updated] = await db.update(usersTable).set({ bannedAt: new Date(), banReason: reason ?? "Banned by admin" }).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.post("/admin/users/:id/unban", async (req, res) => {
  const { id } = req.params;
  const [updated] = await db.update(usersTable).set({ bannedAt: null, banReason: null }).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.post("/admin/users/:id/reset", async (req, res) => {
  const { id } = req.params;
  await db.delete(userConceptProgressTable).where(eq(userConceptProgressTable.userId, id));
  await db.delete(userBadgesTable).where(eq(userBadgesTable.userId, id));
  const [updated] = await db.update(usersTable).set({ totalPoints: 0 }).where(eq(usersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ok: true });
});

export default router;
