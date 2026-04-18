import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { computeMilestones } from "../lib/milestones";

const router: IRouter = Router();

router.get("/roadmap", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const currentFollowers = user.currentFollowers ?? 0;
  const targetFollowers = user.targetFollowers;
  const milestones = computeMilestones(currentFollowers, targetFollowers, user.createdAt);

  const currentMilestone = milestones.find(m => m.status === "current");
  const upcomingMilestones = milestones.filter(m => m.status === "upcoming");

  const estimatedCompletion = upcomingMilestones.length > 0
    ? upcomingMilestones[upcomingMilestones.length - 1].estimatedDate
    : null;

  res.json({
    milestones,
    currentPhase: currentMilestone?.phase || "Foundation Phase",
    estimatedCompletion,
  });
});

router.get("/roadmap/milestones", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const currentFollowers = user.currentFollowers ?? 0;
  const targetFollowers = user.targetFollowers;
  const milestones = computeMilestones(currentFollowers, targetFollowers, user.createdAt);

  res.json(milestones);
});

export default router;
