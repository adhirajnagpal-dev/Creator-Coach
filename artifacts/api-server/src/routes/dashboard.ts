import { Router, type IRouter } from "express";
import { db, usersTable, followerLogsTable, experimentsTable, postsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { computeMilestones } from "../lib/milestones";

const router: IRouter = Router();

router.get("/dashboard", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const currentFollowers = user.currentFollowers ?? 0;
  const targetFollowers = user.targetFollowers;

  const followerHistory = await db.select()
    .from(followerLogsTable)
    .where(eq(followerLogsTable.userId, req.userId!))
    .orderBy(followerLogsTable.date);

  const recentPosts = await db.select()
    .from(postsTable)
    .where(eq(postsTable.userId, req.userId!))
    .orderBy(desc(postsTable.postedAt))
    .limit(5);

  const allExperiments = await db.select()
    .from(experimentsTable)
    .where(eq(experimentsTable.userId, req.userId!));

  const activeExperiment = allExperiments.find(e => e.status === "active") || null;
  const completedExperiments = allExperiments.filter(e => e.status === "completed");

  // Compute growth rate (followers gained per week as %)
  const daysOnTenK = Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24));
  let growthRate = 0;
  let projectedDaysTo10K: number | null = null;

  if (followerHistory.length >= 2) {
    const oldest = followerHistory[0];
    const newest = followerHistory[followerHistory.length - 1];
    const daysDiff = Math.max(1, (newest.date.getTime() - oldest.date.getTime()) / (1000 * 60 * 60 * 24));
    const followersGained = newest.count - oldest.count;
    const dailyGrowth = followersGained / daysDiff;
    growthRate = oldest.count > 0 ? (followersGained / oldest.count) * 100 : 0;

    if (dailyGrowth > 0 && currentFollowers < 10000) {
      projectedDaysTo10K = Math.ceil((10000 - currentFollowers) / dailyGrowth);
    }
  }

  const milestones = computeMilestones(currentFollowers, targetFollowers, user.createdAt);
  const completedMilestones = milestones.filter(m => m.status === "completed");
  const currentMilestone = milestones.find(m => m.status === "current") || null;
  const nextMilestone = milestones.find(m => m.status === "upcoming") || null;
  const upcomingMilestones = milestones.filter(m => m.status === "upcoming");

  const percentage = Math.min(100, (currentFollowers / targetFollowers) * 100);

  // Generate pivot signals based on post performance
  const pivotSignals = generatePivotSignals(user, recentPosts);

  res.json({
    user: {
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
    },
    progress: {
      currentFollowers,
      targetFollowers,
      percentage,
      currentMilestone,
      nextMilestone,
      completedMilestones,
      upcomingMilestones,
    },
    currentExperiment: activeExperiment ? formatExperiment(activeExperiment) : null,
    pivotSignals,
    followerHistory: followerHistory.map(l => ({
      id: l.id,
      userId: l.userId,
      count: l.count,
      date: l.date.toISOString(),
    })),
    recentPosts: recentPosts.map(formatPost),
    stats: {
      daysOnTenK,
      growthRate: Math.round(growthRate * 10) / 10,
      projectedDaysTo10K,
      totalExperiments: allExperiments.length,
      completedExperiments: completedExperiments.length,
    },
  });
});

router.get("/dashboard/progress", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const currentFollowers = user.currentFollowers ?? 0;
  const targetFollowers = user.targetFollowers;
  const milestones = computeMilestones(currentFollowers, targetFollowers, user.createdAt);

  res.json({
    currentFollowers,
    targetFollowers,
    percentage: Math.min(100, (currentFollowers / targetFollowers) * 100),
    currentMilestone: milestones.find(m => m.status === "current") || null,
    nextMilestone: milestones.find(m => m.status === "upcoming") || null,
    completedMilestones: milestones.filter(m => m.status === "completed"),
    upcomingMilestones: milestones.filter(m => m.status === "upcoming"),
  });
});

router.get("/dashboard/experiment", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [experiment] = await db.select()
    .from(experimentsTable)
    .where(and(
      eq(experimentsTable.userId, req.userId!),
      eq(experimentsTable.status, "active"),
    ))
    .limit(1);

  if (!experiment) {
    res.status(404).json({ error: "No active experiment" });
    return;
  }

  res.json(formatExperiment(experiment));
});

router.get("/dashboard/pivot-signals", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  const recentPosts = await db.select()
    .from(postsTable)
    .where(eq(postsTable.userId, req.userId!))
    .orderBy(desc(postsTable.postedAt))
    .limit(20);

  res.json(generatePivotSignals(user!, recentPosts));
});

function generatePivotSignals(user: typeof usersTable.$inferSelect, posts: typeof postsTable.$inferSelect[]) {
  const signals = [];

  if (posts.length === 0) {
    signals.push({
      id: "signal-start",
      title: "Start Tracking Your Posts",
      insight: "You haven't logged any posts yet. Adding post data enables AI-powered performance analysis.",
      recommendation: "Add your recent posts in the Analytics section to unlock personalized recommendations.",
      confidence: 0.9,
      category: "Data",
    });
    return signals;
  }

  // Group by content type
  const byType: Record<string, { reach: number[]; engagement: number[] }> = {};
  for (const post of posts) {
    if (!byType[post.type]) byType[post.type] = { reach: [], engagement: [] };
    if (post.reach) byType[post.type].reach.push(post.reach);
    const eng = (post.likes ?? 0) + (post.comments ?? 0) + (post.saves ?? 0);
    byType[post.type].engagement.push(eng);
  }

  const typePerformance = Object.entries(byType).map(([type, data]) => ({
    type,
    avgReach: data.reach.length > 0 ? data.reach.reduce((a, b) => a + b, 0) / data.reach.length : 0,
    avgEngagement: data.engagement.length > 0 ? data.engagement.reduce((a, b) => a + b, 0) / data.engagement.length : 0,
  }));

  if (typePerformance.length >= 2) {
    typePerformance.sort((a, b) => b.avgReach - a.avgReach);
    const best = typePerformance[0];
    const worst = typePerformance[typePerformance.length - 1];
    if (best.avgReach > worst.avgReach * 1.5) {
      signals.push({
        id: "signal-content-type",
        title: "Content Format Imbalance Detected",
        insight: `Your ${best.type} content averages ${Math.round(best.avgReach)} reach vs ${Math.round(worst.avgReach)} for ${worst.type} content.`,
        recommendation: `Shift to 70-80% ${best.type} content. The algorithm is already rewarding your ${best.type} format.`,
        confidence: 0.85,
        category: "Content Mix",
      });
    }
  }

  const niche = user.niche || "your niche";
  signals.push({
    id: "signal-consistency",
    title: "Posting Consistency Score",
    insight: `Consistent posting is the #1 growth driver for ${niche} creators in the 0-10K phase.`,
    recommendation: `Based on your current frequency (${user.postingFrequency || "unknown"}), aim for at least 4 posts/week to trigger algorithmic momentum.`,
    confidence: 0.78,
    category: "Consistency",
  });

  signals.push({
    id: "signal-engagement",
    title: "Engagement Depth Strategy",
    insight: "Saves and shares are weighted 5x more than likes by most platform algorithms at your follower level.",
    recommendation: "Add a specific call-to-action in your next 5 posts: 'Save this for later.' Track if save rate improves.",
    confidence: 0.82,
    category: "Engagement",
  });

  return signals;
}

function formatExperiment(e: typeof experimentsTable.$inferSelect) {
  return {
    id: e.id,
    userId: e.userId,
    title: e.title,
    description: e.description,
    category: e.category,
    difficulty: e.difficulty,
    expectedImpact: e.expectedImpact,
    timeToImplement: e.timeToImplement,
    status: e.status,
    startDate: e.startDate.toISOString(),
    endDate: e.endDate?.toISOString() ?? null,
    results: e.results,
    learnings: e.learnings,
    aiReasoning: e.aiReasoning,
  };
}

function formatPost(p: typeof postsTable.$inferSelect) {
  const totalEngagement = (p.likes ?? 0) + (p.comments ?? 0) + (p.saves ?? 0) + (p.shares ?? 0);
  const performanceScore = p.reach ? Math.round((totalEngagement / p.reach) * 100 * 10) / 10 : null;

  return {
    id: p.id,
    userId: p.userId,
    platform: p.platform,
    type: p.type,
    postedAt: p.postedAt.toISOString(),
    reach: p.reach,
    likes: p.likes,
    comments: p.comments,
    saves: p.saves,
    shares: p.shares,
    url: p.url,
    performanceScore,
    aiInsight: performanceScore !== null
      ? performanceScore > 5
        ? "This post performed above your average. Consider creating similar content."
        : performanceScore > 2
        ? "This post had average performance. Experiment with the hook next time."
        : "This post underperformed. Try a different format or posting time."
      : null,
  };
}

export default router;
