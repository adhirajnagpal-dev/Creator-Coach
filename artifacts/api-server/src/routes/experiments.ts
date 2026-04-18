import { Router, type IRouter } from "express";
import { db, experimentsTable, usersTable, followerLogsTable, postsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { CreateExperimentBody, UpdateExperimentBody, GetExperimentsQueryParams, UpdateExperimentParams } from "@workspace/api-zod";

const router: IRouter = Router();

const EXPERIMENT_LIBRARY = [
  {
    title: "Post with a controversial opinion",
    description: "Share a take that polarizes your audience. Frame it as your genuine perspective on a common misconception. Controversial content drives 3x more comments.",
    category: "Hooks",
    difficulty: "Beginner",
    expectedImpact: "High",
    timeToImplement: "1 day",
  },
  {
    title: "Behind-the-scenes day-in-the-life",
    description: "Show your process, workspace, or a typical day. Authenticity builds parasocial connection which increases follow rate by 40%.",
    category: "Formats",
    difficulty: "Beginner",
    expectedImpact: "Medium",
    timeToImplement: "2 days",
  },
  {
    title: "Post at 3 different times for 1 week",
    description: "Test morning (7-9AM), afternoon (12-2PM), and evening (7-9PM) posting times. Track reach and saves for each. Find your optimal window.",
    category: "Posting Times",
    difficulty: "Intermediate",
    expectedImpact: "Medium",
    timeToImplement: "1 week",
  },
  {
    title: "Reply to every comment within the first hour",
    description: "Engage with every comment in the first 60 minutes after posting. This signals strong engagement to the algorithm and boosts reach by 25-50%.",
    category: "Engagement",
    difficulty: "Beginner",
    expectedImpact: "High",
    timeToImplement: "Ongoing",
  },
  {
    title: "Collab post with a similar-sized creator",
    description: "Find a creator in your niche with 50-200% your follower count. Propose a collaboration where you both create content about each other.",
    category: "Collaborations",
    difficulty: "Intermediate",
    expectedImpact: "High",
    timeToImplement: "1-2 weeks",
  },
  {
    title: "Tutorial or how-to in your niche",
    description: "Create a step-by-step tutorial post. Educational content gets 2x more saves than entertainment content, which boosts algorithmic distribution.",
    category: "Formats",
    difficulty: "Beginner",
    expectedImpact: "High",
    timeToImplement: "2-3 days",
  },
  {
    title: "Use a trending audio/sound from your niche",
    description: "Find a trending audio track used by creators in your niche. Apply it to a relevant piece of content. Trending audio gives 40-60% algorithmic boost.",
    category: "Trends",
    difficulty: "Beginner",
    expectedImpact: "Medium",
    timeToImplement: "1 day",
  },
  {
    title: "Create a 5-part content series",
    description: "Plan and publish a series of related posts over 5 days. Series content drives subscribers/followers to come back, increasing return visitor rate.",
    category: "Formats",
    difficulty: "Advanced",
    expectedImpact: "High",
    timeToImplement: "1 week",
  },
];

router.get("/experiments", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const queryParams = GetExperimentsQueryParams.safeParse(req.query);

  let query = db.select()
    .from(experimentsTable)
    .where(eq(experimentsTable.userId, req.userId!))
    .$dynamic();

  if (queryParams.success && queryParams.data.status) {
    query = query.where(
      and(
        eq(experimentsTable.userId, req.userId!),
        eq(experimentsTable.status, queryParams.data.status),
      )
    );
  }

  const experiments = await query.orderBy(desc(experimentsTable.startDate));

  res.json(experiments.map(formatExperiment));
});

router.post("/experiments", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateExperimentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [experiment] = await db.insert(experimentsTable).values({
    userId: req.userId!,
    ...parsed.data,
    status: "active",
  }).returning();

  res.status(201).json(formatExperiment(experiment));
});

router.get("/experiments/generate", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  const posts = await db.select()
    .from(postsTable)
    .where(eq(postsTable.userId, req.userId!))
    .orderBy(desc(postsTable.postedAt))
    .limit(10);

  // Pick an experiment not yet done by user
  const existing = await db.select()
    .from(experimentsTable)
    .where(eq(experimentsTable.userId, req.userId!));
  const existingTitles = new Set(existing.map(e => e.title));

  const unused = EXPERIMENT_LIBRARY.filter(e => !existingTitles.has(e.title));
  const pool = unused.length > 0 ? unused : EXPERIMENT_LIBRARY;

  // Pick based on context
  let selected = pool[Math.floor(Math.random() * pool.length)];

  // If no posts, recommend tracking
  if (posts.length === 0) {
    selected = EXPERIMENT_LIBRARY.find(e => e.category === "Formats") || selected;
  }

  const niche = user?.niche || "your niche";
  const platform = user?.platform || "your platform";

  const reasoning = `Based on your ${niche} content on ${platform}, this experiment targets a high-impact area with minimal implementation friction. ${
    posts.length > 0
      ? `With ${posts.length} posts tracked, I can see you're building momentum — this experiment will help you identify your next growth lever.`
      : "Starting with this experiment will give you concrete data to optimize your content strategy."
  }`;

  res.json({
    ...selected,
    aiReasoning: reasoning,
  });
});

router.put("/experiments/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid experiment ID" });
    return;
  }

  const parsed = UpdateExperimentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.results !== undefined) updateData.results = parsed.data.results;
  if (parsed.data.learnings !== undefined) updateData.learnings = parsed.data.learnings;
  if (parsed.data.endDate !== undefined) updateData.endDate = new Date(parsed.data.endDate);

  const [experiment] = await db.update(experimentsTable)
    .set(updateData)
    .where(and(
      eq(experimentsTable.id, id),
      eq(experimentsTable.userId, req.userId!),
    ))
    .returning();

  if (!experiment) {
    res.status(404).json({ error: "Experiment not found" });
    return;
  }

  res.json(formatExperiment(experiment));
});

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

export default router;
