export interface MilestoneConfig {
  id: string;
  followerCount: number;
  label: string;
  phase: string;
  description: string;
  strategies: string[];
  unlocks: string;
}

export const MILESTONES: MilestoneConfig[] = [
  {
    id: "m-100",
    followerCount: 100,
    label: "First 100",
    phase: "Foundation Phase",
    description: "Find your voice and establish your content style",
    strategies: [
      "Post consistently at least 3x/week",
      "Experiment with different content formats",
      "Engage with every comment you receive",
      "Study top creators in your niche",
    ],
    unlocks: "Content audit badge + Niche fit analysis",
  },
  {
    id: "m-500",
    followerCount: 500,
    label: "500 Followers",
    phase: "Early Traction",
    description: "Identify what resonates and double down",
    strategies: [
      "Analyze your top 5 performing posts",
      "Find your unique angle in the niche",
      "Start building an email list",
      "Collaborate with 1-2 small creators",
    ],
    unlocks: "Performance analytics + Benchmark comparisons",
  },
  {
    id: "m-1k",
    followerCount: 1000,
    label: "1K Followers",
    phase: "Growth Mode",
    description: "You have proof of concept — now scale what works",
    strategies: [
      "Post your best content type exclusively for 30 days",
      "Optimize posting times based on analytics",
      "Use trending audio/formats in your niche",
      "Create a content series",
    ],
    unlocks: "Growth velocity tracker + 30-day momentum report",
  },
  {
    id: "m-2500",
    followerCount: 2500,
    label: "2.5K Followers",
    phase: "Momentum Building",
    description: "Consistency compounds — your audience is forming a habit",
    strategies: [
      "Increase posting frequency by 20%",
      "Engage in niche conversations daily",
      "Create shareable content (saves > likes)",
      "Start building brand partnerships deck",
    ],
    unlocks: "Audience insights + Engagement quality score",
  },
  {
    id: "m-5k",
    followerCount: 5000,
    label: "5K Followers",
    phase: "Niche Authority",
    description: "You are becoming known — brands and creators notice you",
    strategies: [
      "Pitch micro-brand deals",
      "Create a flagship piece of content",
      "Build your community (group, Discord, newsletter)",
      "Optimize your profile for conversion",
    ],
    unlocks: "Brand partnership tracker + Authority score",
  },
  {
    id: "m-7500",
    followerCount: 7500,
    label: "7.5K Followers",
    phase: "Pre-Monetization",
    description: "The finish line is in sight — brands are actively watching",
    strategies: [
      "Create a media kit",
      "Pitch 5 brands per week",
      "Go deeper (not broader) on your niche",
      "Focus on saves and shares metrics",
    ],
    unlocks: "Monetization readiness score + Brand deal templates",
  },
  {
    id: "m-10k",
    followerCount: 10000,
    label: "10K Unlocked",
    phase: "Final Push",
    description: "Optimize every post for the algorithm at this threshold",
    strategies: [
      "Analyze your highest-reach posts of all time",
      "Post 5-7x/week",
      "Use all platform features (Stories, Lives, etc.)",
      "Collaborate with creators already at 10K+",
    ],
    unlocks: "Full monetization features + Achievement badge",
  },
];

export function computeMilestones(currentFollowers: number, targetFollowers: number, createdAt: Date) {
  const joinedDaysAgo = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
  const growthPerDay = joinedDaysAgo > 0 ? currentFollowers / joinedDaysAgo : 0;

  return MILESTONES.filter(m => m.followerCount <= targetFollowers).map(milestone => {
    let status: "completed" | "current" | "upcoming" = "upcoming";
    if (currentFollowers >= milestone.followerCount) {
      status = "completed";
    } else {
      const previousMilestone = MILESTONES[MILESTONES.indexOf(milestone) - 1];
      const prevCount = previousMilestone ? previousMilestone.followerCount : 0;
      if (currentFollowers >= prevCount) {
        status = "current";
      }
    }

    let estimatedDate: string | null = null;
    if (status !== "completed" && growthPerDay > 0) {
      const daysNeeded = Math.ceil((milestone.followerCount - currentFollowers) / growthPerDay);
      const est = new Date();
      est.setDate(est.getDate() + daysNeeded);
      estimatedDate = est.toISOString();
    }

    return {
      id: milestone.id,
      followerCount: milestone.followerCount,
      label: milestone.label,
      phase: milestone.phase,
      description: milestone.description,
      strategies: milestone.strategies,
      unlocks: milestone.unlocks,
      status,
      estimatedDate,
    };
  });
}
