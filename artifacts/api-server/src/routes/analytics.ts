import { Router, type IRouter } from "express";
import { db, postsTable, followerLogsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { AddPostBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/analytics", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const posts = await db.select()
    .from(postsTable)
    .where(eq(postsTable.userId, req.userId!))
    .orderBy(desc(postsTable.postedAt));

  const followerLogs = await db.select()
    .from(followerLogsTable)
    .where(eq(followerLogsTable.userId, req.userId!))
    .orderBy(followerLogsTable.date);

  if (posts.length === 0) {
    res.json({
      avgReach: 0,
      avgEngagementRate: 0,
      bestPostingTime: "Not enough data",
      topContentType: "Not enough data",
      weekOverWeekGrowth: 0,
      contentTypeBreakdown: [],
      growthVelocity: generateGrowthVelocity(followerLogs),
    });
    return;
  }

  const avgReach = posts.reduce((sum, p) => sum + (p.reach ?? 0), 0) / posts.length;
  const avgEngagementRate = posts.reduce((sum, p) => {
    const eng = (p.likes ?? 0) + (p.comments ?? 0) + (p.saves ?? 0);
    const reach = p.reach ?? 1;
    return sum + (eng / reach) * 100;
  }, 0) / posts.length;

  // Content type breakdown
  const byType: Record<string, { count: number; reach: number[]; engagement: number[] }> = {};
  for (const post of posts) {
    if (!byType[post.type]) byType[post.type] = { count: 0, reach: [], engagement: [] };
    byType[post.type].count++;
    if (post.reach) byType[post.type].reach.push(post.reach);
    const eng = (post.likes ?? 0) + (post.comments ?? 0) + (post.saves ?? 0);
    byType[post.type].engagement.push(eng);
  }

  const contentTypeBreakdown = Object.entries(byType).map(([type, data]) => ({
    type,
    count: data.count,
    avgReach: data.reach.length > 0 ? data.reach.reduce((a, b) => a + b, 0) / data.reach.length : 0,
    avgEngagement: data.engagement.length > 0 ? data.engagement.reduce((a, b) => a + b, 0) / data.engagement.length : 0,
  }));

  contentTypeBreakdown.sort((a, b) => b.avgReach - a.avgReach);
  const topContentType = contentTypeBreakdown[0]?.type || "Not enough data";

  // Best posting time (by day of week for now)
  const byDayHour: Record<string, number[]> = {};
  for (const post of posts) {
    const d = post.postedAt;
    const key = `${d.getHours()}`;
    if (!byDayHour[key]) byDayHour[key] = [];
    byDayHour[key].push(post.reach ?? 0);
  }

  let bestHour = "7-9 AM";
  let bestAvgReach = 0;
  for (const [hour, reaches] of Object.entries(byDayHour)) {
    const avg = reaches.reduce((a, b) => a + b, 0) / reaches.length;
    if (avg > bestAvgReach) {
      bestAvgReach = avg;
      const h = parseInt(hour);
      bestHour = h < 12 ? `${h === 0 ? 12 : h} AM` : `${h === 12 ? 12 : h - 12} PM`;
    }
  }

  // Week-over-week growth
  let weekOverWeekGrowth = 0;
  if (followerLogs.length >= 2) {
    const now = Date.now();
    const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const twoWeeksAgo = now - 14 * 24 * 60 * 60 * 1000;

    const recentLogs = followerLogs.filter(l => l.date.getTime() >= oneWeekAgo);
    const previousLogs = followerLogs.filter(l => l.date.getTime() >= twoWeeksAgo && l.date.getTime() < oneWeekAgo);

    if (recentLogs.length > 0 && previousLogs.length > 0) {
      const recentGain = recentLogs[recentLogs.length - 1].count - recentLogs[0].count;
      const previousGain = previousLogs[previousLogs.length - 1].count - previousLogs[0].count;
      if (previousGain > 0) {
        weekOverWeekGrowth = ((recentGain - previousGain) / previousGain) * 100;
      }
    }
  }

  res.json({
    avgReach: Math.round(avgReach),
    avgEngagementRate: Math.round(avgEngagementRate * 10) / 10,
    bestPostingTime: bestHour,
    topContentType,
    weekOverWeekGrowth: Math.round(weekOverWeekGrowth * 10) / 10,
    contentTypeBreakdown,
    growthVelocity: generateGrowthVelocity(followerLogs),
  });
});

router.get("/analytics/posts", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const posts = await db.select()
    .from(postsTable)
    .where(eq(postsTable.userId, req.userId!))
    .orderBy(desc(postsTable.postedAt));

  res.json(posts.map(formatPost));
});

router.post("/analytics/posts", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = AddPostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [post] = await db.insert(postsTable).values({
    userId: req.userId!,
    ...parsed.data,
    postedAt: new Date(parsed.data.postedAt),
  }).returning();

  res.status(201).json(formatPost(post));
});

function generateGrowthVelocity(followerLogs: typeof followerLogsTable.$inferSelect[]) {
  if (followerLogs.length < 2) {
    // Return placeholder data
    const weeks = [];
    const now = new Date();
    for (let i = 7; i >= 0; i--) {
      const weekDate = new Date(now);
      weekDate.setDate(weekDate.getDate() - i * 7);
      weeks.push({
        week: weekDate.toISOString().split("T")[0],
        followersGained: Math.floor(Math.random() * 20 + 5),
        benchmarkGained: 15,
      });
    }
    return weeks;
  }

  // Group logs by week
  const weeklyData: Record<string, number[]> = {};
  for (const log of followerLogs) {
    const weekStart = new Date(log.date);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toISOString().split("T")[0];
    if (!weeklyData[weekKey]) weeklyData[weekKey] = [];
    weeklyData[weekKey].push(log.count);
  }

  const sortedWeeks = Object.entries(weeklyData).sort((a, b) => a[0].localeCompare(b[0]));

  return sortedWeeks.map(([week, counts], i) => {
    const gain = i === 0 ? counts[counts.length - 1] - counts[0] :
      counts[counts.length - 1] - (sortedWeeks[i - 1][1].at(-1) ?? counts[0]);
    return {
      week,
      followersGained: Math.max(0, gain),
      benchmarkGained: 15,
    };
  });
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
        ? "Above average. Replicate this format and hook."
        : performanceScore > 2
        ? "Average performance. Optimize the hook next time."
        : "Below average. Try a different format or time."
      : null,
  };
}

export default router;
