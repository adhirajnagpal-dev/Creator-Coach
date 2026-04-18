import { Router, type IRouter } from "express";
import { db, postsTable, followerLogsTable, usersTable } from "@workspace/db";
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

router.post("/analytics/feedback", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { currentFollowers, avgReach, avgEngagementRate, avgSaves, avgShares, topContentType, postingFrequency } = req.body as {
    currentFollowers?: number;
    avgReach?: number;
    avgEngagementRate?: number;
    avgSaves?: number;
    avgShares?: number;
    topContentType?: string;
    postingFrequency?: string;
  };

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  const niche = user?.niche || "your niche";
  const platform = user?.platform || "your platform";
  const followers = currentFollowers ?? user?.currentFollowers ?? 0;

  const tips: { id: string; title: string; body: string; priority: "high" | "medium" | "low" }[] = [];

  // Engagement rate feedback
  if (avgEngagementRate !== undefined) {
    if (avgEngagementRate < 1) {
      tips.push({
        id: "eng-low",
        title: "Engagement rate is below benchmark",
        body: `Your ${avgEngagementRate.toFixed(1)}% engagement rate is below the ${niche} average of 2-4%. Focus your next 10 posts on ending with a specific question. Avoid vague CTAs like "what do you think?" — ask something answerable in one sentence.`,
        priority: "high",
      });
    } else if (avgEngagementRate < 3) {
      tips.push({
        id: "eng-mid",
        title: "Engagement has room to grow",
        body: `At ${avgEngagementRate.toFixed(1)}%, you're in the average zone for ${niche}. To push above 4%, try posting a "debate-style" piece that invites disagreement. Controversial takes drive 3x more comments than agreeable content.`,
        priority: "medium",
      });
    } else {
      tips.push({
        id: "eng-high",
        title: "Strong engagement — capitalize on it",
        body: `${avgEngagementRate.toFixed(1)}% engagement is excellent for ${platform}. This means your audience is highly connected. Now is the time to ask them what content they want to see more of — a poll or direct question post will give you a goldmine of content ideas.`,
        priority: "low",
      });
    }
  }

  // Reach feedback
  if (avgReach !== undefined) {
    const reachToFollowerRatio = followers > 0 ? (avgReach / followers) * 100 : 0;
    if (reachToFollowerRatio < 20) {
      tips.push({
        id: "reach-low",
        title: "Reach is limited — algorithmic boost needed",
        body: `Your posts reach about ${reachToFollowerRatio.toFixed(0)}% of your followers, which suggests the algorithm isn't distributing widely. Try posting at 3 different time slots over the next 2 weeks to find your optimal window. Also check if your hook (first line/frame) creates genuine curiosity within the first second.`,
        priority: "high",
      });
    } else if (reachToFollowerRatio < 50) {
      tips.push({
        id: "reach-mid",
        title: "Reach is solid — now optimize for shares",
        body: `You're reaching ${reachToFollowerRatio.toFixed(0)}% of your audience per post. To push beyond your follower circle, create content specifically designed to be shared — a surprising stat, a tool your niche doesn't know about, or a hot take with a clear side to take.`,
        priority: "medium",
      });
    }
  }

  // Saves feedback
  if (avgSaves !== undefined && avgReach !== undefined && avgReach > 0) {
    const saveRate = (avgSaves / avgReach) * 100;
    if (saveRate < 1) {
      tips.push({
        id: "saves-low",
        title: "Low save rate — create more 'bookmark-worthy' content",
        body: `Saves are the single highest-weighted signal on most platforms right now. Your ${saveRate.toFixed(1)}% save rate has room to grow. Add explicit value that people want to return to: checklists, step-by-step frameworks, resource lists, or "save this for when you need it" prompts.`,
        priority: "high",
      });
    }
  }

  // Content type feedback
  if (topContentType) {
    tips.push({
      id: "content-type",
      title: `Double down on ${topContentType}`,
      body: `Your data shows ${topContentType} performs best. For the next 30 days, commit to 70% of your posts being ${topContentType}. Creators who specialize in one format see 40% faster growth than those who spread across formats.`,
      priority: "medium",
    });
  }

  // Posting frequency feedback
  if (postingFrequency) {
    const freqMap: Record<string, number> = { "Daily": 7, "3-5x/week": 4, "1-2x/week": 1.5, "Inconsistent": 0.5 };
    const postsPerWeek = freqMap[postingFrequency] ?? 1;
    if (postsPerWeek < 3) {
      tips.push({
        id: "freq-low",
        title: "Post more consistently to trigger momentum",
        body: `At ${postingFrequency} posting, you're not giving the algorithm enough data to distribute your content. Creators in the ${followers < 1000 ? "0-1K" : "1K-5K"} range need minimum 3 posts/week to stay in the distribution pool. Even lower-quality content posted consistently beats high-quality content posted rarely.`,
        priority: "high",
      });
    }
  }

  // Growth stage tip
  if (followers < 100) {
    tips.push({
      id: "stage-foundation",
      title: "Foundation phase: focus on voice, not virality",
      body: "At this stage, your only job is to find your specific angle. Don't chase trends — post the same type of content 20 times and see which resonates. Use the experiments section to run structured tests so you have data, not just feelings.",
      priority: "medium",
    });
  } else if (followers < 1000) {
    tips.push({
      id: "stage-early",
      title: "Early traction: amplify what already works",
      body: `You have early signal. Look at your top 3 posts and extract the pattern — is it the topic, the format, the hook style? Replicate that pattern for the next 2 weeks. Resist the urge to experiment with new formats until you've milked your current winners.`,
      priority: "medium",
    });
  } else if (followers < 5000) {
    tips.push({
      id: "stage-growth",
      title: "Growth mode: collaborations will accelerate you",
      body: `At ${followers.toLocaleString()} followers, you have enough credibility for collabs. Reach out to 5 creators in ${niche} with 1K-5K followers this week. A simple shoutout swap or co-created post can add 100-300 followers in a single day.`,
      priority: "high",
    });
  }

  res.json({ tips });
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
