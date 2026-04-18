import { Router, type IRouter } from "express";
import { db, chatMessagesTable, usersTable, followerLogsTable, experimentsTable, postsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { SendChatMessageBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/coach/messages", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const messages = await db.select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.userId, req.userId!))
    .orderBy(chatMessagesTable.createdAt);

  res.json(messages.map(m => ({
    id: m.id,
    userId: m.userId,
    role: m.role,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  })));
});

router.post("/coach/messages", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Save user message
  await db.insert(chatMessagesTable).values({
    userId: req.userId!,
    role: "user",
    content: parsed.data.content,
  });

  // Get context for AI response
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  const followerLogs = await db.select()
    .from(followerLogsTable)
    .where(eq(followerLogsTable.userId, req.userId!))
    .orderBy(desc(followerLogsTable.date))
    .limit(10);
  const experiments = await db.select()
    .from(experimentsTable)
    .where(eq(experimentsTable.userId, req.userId!))
    .limit(5);

  // Generate AI response
  const aiResponse = await generateCoachResponse(parsed.data.content, user, followerLogs, experiments);

  const [assistantMessage] = await db.insert(chatMessagesTable).values({
    userId: req.userId!,
    role: "assistant",
    content: aiResponse,
  }).returning();

  res.json({
    id: assistantMessage.id,
    userId: assistantMessage.userId,
    role: assistantMessage.role,
    content: assistantMessage.content,
    createdAt: assistantMessage.createdAt.toISOString(),
  });
});

async function generateCoachResponse(
  userMessage: string,
  user: typeof usersTable.$inferSelect | null,
  followerLogs: typeof followerLogsTable.$inferSelect[],
  experiments: typeof experimentsTable.$inferSelect[],
): Promise<string> {
  const currentFollowers = user?.currentFollowers ?? 0;
  const niche = user?.niche || "your niche";
  const platform = user?.platform || "your platform";
  const targetFollowers = user?.targetFollowers ?? 10000;

  const messageLC = userMessage.toLowerCase();

  // Context-aware responses
  if (messageLC.includes("slow") || messageLC.includes("not growing") || messageLC.includes("stuck")) {
    return `Growth plateaus are normal — even the most successful creators hit them. Here's what the data typically shows for ${niche} creators on ${platform}:

You're at ${currentFollowers.toLocaleString()} followers, heading to ${targetFollowers.toLocaleString()}. At this stage, the most common reasons for slow growth are:

1. **Content-algorithm fit**: The platform may not be distributing your content widely. Try posting at different times and using trending formats for 2 weeks straight.

2. **Hook weakness**: The first 2 seconds of any content determines 80% of watch-through rate. Rewrite your hooks to be more specific and create tension.

3. **Inconsistency dip**: If you missed posting for any stretch recently, platforms can take 1-2 weeks to restore previous reach levels.

What does your current posting schedule look like? That'll help me pinpoint the issue.`;
  }

  if (messageLC.includes("pivot") || messageLC.includes("change niche") || messageLC.includes("switch")) {
    return `Pivoting is a big decision — let's make sure it's the right call and not just frustration talking.

Before pivoting from ${niche}, ask yourself:
- Have you posted at least 50 pieces of content consistently?
- Have you tried at least 5 different content formats?
- Is your engagement rate above 2%?

If you answered "no" to any of these, you may not have given your current niche a full test.

If you answered "yes" to all three and growth is still flat, then a pivot might make sense. The safest approach is a **sub-niche pivot** — stay within ${niche} but narrow your focus to a specific audience or problem within it.

What's driving the thought to pivot? Share some specifics and I'll give you a more tailored take.`;
  }

  if (messageLC.includes("post") || messageLC.includes("content") || messageLC.includes("next")) {
    const completedExp = experiments.filter(e => e.status === "completed");
    return `Great question. Based on your ${niche} content on ${platform}, here are my top recommendations for your next piece:

**High-impact angles right now:**
1. A strong "mistake I made" post — vulnerability drives saves and shares
2. A specific tip that challenges conventional wisdom in ${niche}
3. A "what I wish I knew when starting" retrospective

**Technical focus:** Make sure your hook (first line/frame) states a specific outcome or creates a question in the viewer's mind.

${completedExp.length > 0 ? `You've completed ${completedExp.length} experiment(s) — use those learnings to guide the format choice.` : "Try the active experiment in your dashboard — it's specifically tailored to your growth stage."}

What format are you considering? I can help refine the angle.`;
  }

  if (messageLC.includes("monetize") || messageLC.includes("money") || messageLC.includes("brand deal")) {
    return `Monetization at ${currentFollowers.toLocaleString()} followers is absolutely possible — you don't need to wait for 10K.

**What you can do right now:**
1. **Micro-brand deals**: Brands in ${niche} regularly work with creators at 1K+ followers for product seeding and gifting
2. **Digital products**: An ebook, template, or mini-course priced at $9-29 can convert even small audiences
3. **Services**: If you know your niche well, freelancing or consulting in ${niche} is an immediate income stream

**At your current stage**, the most efficient path is: focus on growing to ${Math.min(5000, targetFollowers).toLocaleString()} first while building an email list. That combination makes brand deals 10x easier to land.

Do you want me to help you create a pitch template for micro-brand deals?`;
  }

  if (messageLC.includes("algorithm") || messageLC.includes("reach") || messageLC.includes("views")) {
    return `The ${platform} algorithm at your stage (${currentFollowers.toLocaleString()} followers) prioritizes these signals in order:

1. **Completion rate** — Do people watch/read to the end? This is weighted most heavily.
2. **Saves** — Content people save has high algorithmic value. Always include a reason to save.
3. **Shares** — Viral growth comes from shares. What would make someone send this to a friend?
4. **Comments** — Ask a genuine question at the end. Not "what do you think?" but something specific.
5. **Follows** — This matters less than the above.

**Quick wins:**
- Make your first 3 seconds/lines impossible to scroll past
- End each piece with a cliffhanger that makes people want more
- Reply to every comment in the first hour after posting

What's your average completion rate looking like?`;
  }

  // Default thoughtful response
  return `Good question. Based on your journey in ${niche} on ${platform} with ${currentFollowers.toLocaleString()} followers, here's my take:

The 0-to-10K journey is really about finding the specific intersection of: what you enjoy creating, what your audience craves, and what the algorithm wants to distribute.

Right now, the highest-leverage thing you can do is **double down on your top-performing format** and ignore everything else for 30 days. Most creators in the ${currentFollowers < 1000 ? "early growth" : "momentum"} phase spread themselves too thin.

What's the specific challenge you're working through right now? The more context you give me, the more specific I can get.`;
}

export default router;
