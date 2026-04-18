import { Router, type IRouter } from "express";
import { db, followerLogsTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { AddFollowerLogBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/follower-logs", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const logs = await db.select()
    .from(followerLogsTable)
    .where(eq(followerLogsTable.userId, req.userId!))
    .orderBy(desc(followerLogsTable.date));

  res.json(logs.map(l => ({
    id: l.id,
    userId: l.userId,
    count: l.count,
    date: l.date.toISOString(),
  })));
});

router.post("/follower-logs", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = AddFollowerLogBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Update user's current followers
  await db.update(usersTable)
    .set({ currentFollowers: parsed.data.count })
    .where(eq(usersTable.id, req.userId!));

  const [log] = await db.insert(followerLogsTable).values({
    userId: req.userId!,
    count: parsed.data.count,
    date: new Date(),
  }).returning();

  res.status(201).json({
    id: log.id,
    userId: log.userId,
    count: log.count,
    date: log.date.toISOString(),
  });
});

export default router;
