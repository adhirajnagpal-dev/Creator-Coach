import { Router, type IRouter } from "express";
import { db, usersTable, followerLogsTable, experimentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { CompleteOnboardingBody, UpdateUserProfileBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/onboarding", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CompleteOnboardingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.update(usersTable)
    .set({
      ...parsed.data,
      onboardingCompleted: true,
    })
    .where(eq(usersTable.id, req.userId!))
    .returning();

  // Create initial follower log
  await db.insert(followerLogsTable).values({
    userId: req.userId!,
    count: parsed.data.currentFollowers,
    date: new Date(),
  });

  // Create a default starting experiment
  await db.insert(experimentsTable).values({
    userId: req.userId!,
    title: "Post a bold opinion in your niche",
    description: "Share a take that polarizes your audience. Controversial content typically gets 3x more engagement. Frame it as your genuine perspective on a common misconception in your niche.",
    category: "Hooks",
    difficulty: "Beginner",
    expectedImpact: "High",
    timeToImplement: "1 day",
    status: "active",
    aiReasoning: "Polarizing content drives engagement through comments and shares from both sides of the debate. This works especially well in the early growth phase when you need algorithmic momentum.",
  });

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    platform: user.platform,
    niche: user.niche,
    currentFollowers: user.currentFollowers,
    targetFollowers: user.targetFollowers,
    postingFrequency: user.postingFrequency,
    contentTypes: user.contentTypes,
    creatingDuration: user.creatingDuration,
    primaryGoal: user.primaryGoal,
    targetTimeline: user.targetTimeline,
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.createdAt.toISOString(),
  });
});

router.get("/user/profile", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    platform: user.platform,
    niche: user.niche,
    currentFollowers: user.currentFollowers,
    targetFollowers: user.targetFollowers,
    postingFrequency: user.postingFrequency,
    contentTypes: user.contentTypes,
    creatingDuration: user.creatingDuration,
    primaryGoal: user.primaryGoal,
    targetTimeline: user.targetTimeline,
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.createdAt.toISOString(),
  });
});

router.put("/user/profile", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = UpdateUserProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, req.userId!))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    platform: user.platform,
    niche: user.niche,
    currentFollowers: user.currentFollowers,
    targetFollowers: user.targetFollowers,
    postingFrequency: user.postingFrequency,
    contentTypes: user.contentTypes,
    creatingDuration: user.creatingDuration,
    primaryGoal: user.primaryGoal,
    targetTimeline: user.targetTimeline,
    onboardingCompleted: user.onboardingCompleted,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
