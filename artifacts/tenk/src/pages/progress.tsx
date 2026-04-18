import { useState, useRef, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetFollowerLogs,
  useAddFollowerLog,
  useGetDashboardProgress,
  getGetFollowerLogsQueryKey,
  getGetDashboardProgressQueryKey,
  getGetDashboardQueryKey,
} from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import {
  TrendingUp,
  Users,
  Target,
  CheckCircle2,
  Lightbulb,
  AlertTriangle,
  ChevronUp,
  Save,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import confetti from "canvas-confetti";

const MILESTONES = [100, 500, 1000, 2500, 5000, 7500, 10000];
const MILESTONE_LABELS: Record<number, string> = {
  100: "First 100",
  500: "500 Club",
  1000: "1K Milestone",
  2500: "2.5K Rising",
  5000: "5K Creator",
  7500: "7.5K Pre-Monetization",
  10000: "10K Unlocked",
};

function fireCelebration() {
  const count = 200;
  const defaults = { origin: { y: 0.7 }, zIndex: 9999 };

  function fire(particleRatio: number, opts: confetti.Options) {
    confetti({ ...defaults, ...opts, particleCount: Math.floor(count * particleRatio) });
  }

  fire(0.25, { spread: 26, startVelocity: 55, colors: ["#a855f7", "#ec4899", "#7c3aed"] });
  fire(0.2, { spread: 60, colors: ["#a855f7", "#f472b6", "#8b5cf6"] });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, colors: ["#c084fc", "#e879f9", "#a855f7"] });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2, colors: ["#a855f7", "#ec4899"] });
  fire(0.1, { spread: 120, startVelocity: 45, colors: ["#7c3aed", "#db2777"] });
}

interface FeedbackTip {
  id: string;
  title: string;
  body: string;
  priority: "high" | "medium" | "low";
}

export default function Progress() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const { data: logsData, isLoading: logsLoading } = useGetFollowerLogs({
    query: { queryKey: getGetFollowerLogsQueryKey() },
  });
  const { data: progressData, isLoading: progressLoading } = useGetDashboardProgress({
    query: { queryKey: getGetDashboardProgressQueryKey() },
  });
  const addLog = useAddFollowerLog();

  // Form state
  const [newFollowers, setNewFollowers] = useState("");
  const [avgReach, setAvgReach] = useState("");
  const [avgEngagement, setAvgEngagement] = useState("");
  const [avgSaves, setAvgSaves] = useState("");
  const [avgShares, setAvgShares] = useState("");
  const [topContentType, setTopContentType] = useState("");
  const [postingFrequency, setPostingFrequency] = useState("");

  const [feedback, setFeedback] = useState<FeedbackTip[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [justHitMilestone, setJustHitMilestone] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const prevFollowersRef = useRef<number | null>(null);

  // Set initial follower count
  useEffect(() => {
    if (progressData && prevFollowersRef.current === null) {
      prevFollowersRef.current = progressData.currentFollowers;
      setNewFollowers(String(progressData.currentFollowers));
    }
  }, [progressData]);

  const checkMilestone = useCallback((oldCount: number, newCount: number) => {
    for (const m of MILESTONES) {
      if (oldCount < m && newCount >= m) {
        return m;
      }
    }
    return null;
  }, []);

  async function fetchFeedback(followers: number) {
    if (!token) return;
    setLoadingFeedback(true);
    try {
      const res = await fetch("/api/analytics/feedback", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentFollowers: followers,
          avgReach: avgReach ? Number(avgReach) : undefined,
          avgEngagementRate: avgEngagement ? Number(avgEngagement) : undefined,
          avgSaves: avgSaves ? Number(avgSaves) : undefined,
          avgShares: avgShares ? Number(avgShares) : undefined,
          topContentType: topContentType || undefined,
          postingFrequency: postingFrequency || undefined,
        }),
      });
      const json = await res.json();
      setFeedback(json.tips ?? []);
    } catch {
      // silent
    } finally {
      setLoadingFeedback(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const count = parseInt(newFollowers, 10);
    if (isNaN(count) || count < 0) return;

    setSubmitting(true);
    const oldCount = prevFollowersRef.current ?? 0;

    addLog.mutate(
      { data: { count } },
      {
        onSuccess: async () => {
          queryClient.invalidateQueries({ queryKey: getGetFollowerLogsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardProgressQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });

          const hit = checkMilestone(oldCount, count);
          if (hit) {
            setJustHitMilestone(hit);
            fireCelebration();
            setTimeout(() => setJustHitMilestone(null), 6000);
          }

          prevFollowersRef.current = count;
          await fetchFeedback(count);
          setSubmitting(false);
        },
        onError: () => setSubmitting(false),
      }
    );
  }

  // Chart data — oldest to newest
  const chartData = [...(logsData ?? [])]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((l) => ({
      date: new Date(l.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      followers: l.count,
    }));

  const currentFollowers = progressData?.currentFollowers ?? 0;
  const targetFollowers = progressData?.targetFollowers ?? 10000;
  const completedMilestones = MILESTONES.filter((m) => currentFollowers >= m);
  const nextMilestone = MILESTONES.find((m) => m > currentFollowers) ?? 10000;
  const progressToNext = ((currentFollowers - (MILESTONES[MILESTONES.indexOf(nextMilestone) - 1] ?? 0)) /
    (nextMilestone - (MILESTONES[MILESTONES.indexOf(nextMilestone) - 1] ?? 0))) * 100;

  const isLoading = logsLoading || progressLoading;

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-80 rounded-2xl" />
            <Skeleton className="h-80 rounded-2xl" />
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Milestone Celebration Banner */}
      <AnimatePresence>
        {justHitMilestone && (
          <motion.div
            initial={{ opacity: 0, y: -60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -60, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 glass-card border border-primary/40 rounded-2xl px-8 py-5 text-center shadow-2xl shadow-primary/30"
            style={{ background: "linear-gradient(135deg, rgba(168,85,247,0.25) 0%, rgba(236,72,153,0.15) 100%)" }}
          >
            <div className="text-2xl font-bold text-gradient mb-1">
              {MILESTONE_LABELS[justHitMilestone]} Unlocked
            </div>
            <div className="text-muted-foreground text-sm">
              You hit {justHitMilestone.toLocaleString()} followers — a real milestone. Keep going.
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Progress Tracker</h1>
          <p className="text-muted-foreground mt-1">
            Log your stats and get personalized growth feedback
          </p>
        </div>

        {/* Top stats strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Current Followers", value: currentFollowers.toLocaleString(), icon: Users },
            { label: "Target", value: targetFollowers.toLocaleString(), icon: Target },
            { label: "Milestones Hit", value: `${completedMilestones.length} / ${MILESTONES.length}`, icon: CheckCircle2 },
            { label: "Next Milestone", value: nextMilestone.toLocaleString(), icon: TrendingUp },
          ].map((stat) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card rounded-xl p-4 border border-border/50"
            >
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2">
                <stat.icon className="w-3.5 h-3.5" />
                {stat.label}
              </div>
              <div className="text-2xl font-bold text-gradient">{stat.value}</div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
            <Card className="glass-card border-border/50 h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Save className="w-5 h-5 text-primary" />
                  Update Your Stats
                </CardTitle>
                <CardDescription>
                  Enter your latest numbers to get personalized growth advice
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="followers" className="text-sm font-medium">
                      Current Followers <span className="text-primary">*</span>
                    </Label>
                    <Input
                      id="followers"
                      data-testid="input-followers"
                      type="number"
                      min="0"
                      placeholder="e.g. 1240"
                      value={newFollowers}
                      onChange={(e) => setNewFollowers(e.target.value)}
                      className="bg-background/50"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="reach" className="text-sm">Avg Reach / Post</Label>
                      <Input
                        id="reach"
                        data-testid="input-reach"
                        type="number"
                        min="0"
                        placeholder="e.g. 800"
                        value={avgReach}
                        onChange={(e) => setAvgReach(e.target.value)}
                        className="bg-background/50"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="engagement" className="text-sm">Engagement Rate %</Label>
                      <Input
                        id="engagement"
                        data-testid="input-engagement"
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        placeholder="e.g. 3.2"
                        value={avgEngagement}
                        onChange={(e) => setAvgEngagement(e.target.value)}
                        className="bg-background/50"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="saves" className="text-sm">Avg Saves / Post</Label>
                      <Input
                        id="saves"
                        data-testid="input-saves"
                        type="number"
                        min="0"
                        placeholder="e.g. 45"
                        value={avgSaves}
                        onChange={(e) => setAvgSaves(e.target.value)}
                        className="bg-background/50"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="shares" className="text-sm">Avg Shares / Post</Label>
                      <Input
                        id="shares"
                        data-testid="input-shares"
                        type="number"
                        min="0"
                        placeholder="e.g. 12"
                        value={avgShares}
                        onChange={(e) => setAvgShares(e.target.value)}
                        className="bg-background/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-sm">Best Content Type</Label>
                    <Select value={topContentType} onValueChange={setTopContentType}>
                      <SelectTrigger className="bg-background/50" data-testid="select-content-type">
                        <SelectValue placeholder="Select best format" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Reels">Reels / Short Videos</SelectItem>
                        <SelectItem value="Carousels">Carousels / Slideshows</SelectItem>
                        <SelectItem value="Static Posts">Static Posts / Photos</SelectItem>
                        <SelectItem value="Stories">Stories</SelectItem>
                        <SelectItem value="Long-form Video">Long-form Video</SelectItem>
                        <SelectItem value="Live">Live Streams</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-sm">Posting Frequency</Label>
                    <Select value={postingFrequency} onValueChange={setPostingFrequency}>
                      <SelectTrigger className="bg-background/50" data-testid="select-frequency">
                        <SelectValue placeholder="How often do you post?" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Daily">Daily</SelectItem>
                        <SelectItem value="3-5x/week">3-5x per week</SelectItem>
                        <SelectItem value="1-2x/week">1-2x per week</SelectItem>
                        <SelectItem value="Inconsistent">Inconsistent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-gradient-to-r from-primary to-pink-500 hover:from-primary/90 hover:to-pink-500/90 text-white font-medium"
                    disabled={submitting || addLog.isPending}
                    data-testid="button-update-stats"
                  >
                    {submitting || addLog.isPending ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Updating...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <ChevronUp className="w-4 h-4" />
                        Update Stats & Get Feedback
                      </span>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>

          {/* Milestone Progress */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}>
            <Card className="glass-card border-border/50 h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-primary" />
                  Milestone Map
                </CardTitle>
                <CardDescription>
                  {completedMilestones.length} of {MILESTONES.length} milestones unlocked
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {MILESTONES.map((milestone, i) => {
                    const completed = currentFollowers >= milestone;
                    const isCurrent = !completed && (i === 0 || currentFollowers >= MILESTONES[i - 1]);
                    const pct = isCurrent ? Math.min(100, progressToNext) : completed ? 100 : 0;

                    return (
                      <motion.div
                        key={milestone}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.05 * i }}
                        className={`relative flex items-center gap-3 p-3 rounded-xl border transition-all ${
                          completed
                            ? "border-primary/30 bg-primary/5"
                            : isCurrent
                            ? "border-primary/50 bg-primary/10"
                            : "border-border/30 bg-muted/20 opacity-60"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                            completed
                              ? "bg-primary text-white"
                              : isCurrent
                              ? "bg-primary/20 border-2 border-primary text-primary"
                              : "bg-muted/40 text-muted-foreground"
                          }`}
                        >
                          {completed ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <span className="text-xs font-bold">{i + 1}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center mb-1">
                            <span className={`text-sm font-medium ${completed ? "text-foreground" : isCurrent ? "text-primary" : "text-muted-foreground"}`}>
                              {MILESTONE_LABELS[milestone]}
                            </span>
                            <span className="text-xs text-muted-foreground">{milestone.toLocaleString()}</span>
                          </div>
                          {isCurrent && (
                            <div className="w-full bg-muted/40 rounded-full h-1.5 overflow-hidden">
                              <motion.div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-pink-500"
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.8, ease: "easeOut" }}
                              />
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Follower Growth Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Follower Growth Over Time
              </CardTitle>
              <CardDescription>
                Your journey charted — milestone lines show key thresholds
              </CardDescription>
            </CardHeader>
            <CardContent>
              {chartData.length < 2 ? (
                <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                  Update your stats at least twice to see your growth chart appear here.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={320}>
                  <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="followerGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(1)}K` : v}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "12px",
                        fontSize: 13,
                      }}
                      formatter={(val: number) => [val.toLocaleString(), "Followers"]}
                    />
                    {/* Milestone reference lines */}
                    {MILESTONES.map((m) => {
                      const maxChart = Math.max(...chartData.map((d) => d.followers));
                      if (m > maxChart * 1.5) return null;
                      return (
                        <ReferenceLine
                          key={m}
                          y={m}
                          stroke={currentFollowers >= m ? "#a855f7" : "rgba(168,85,247,0.3)"}
                          strokeDasharray="4 4"
                          label={{
                            value: `${m >= 1000 ? `${m / 1000}K` : m}`,
                            fill: "hsl(var(--muted-foreground))",
                            fontSize: 10,
                            position: "right",
                          }}
                        />
                      );
                    })}
                    <Area
                      type="monotone"
                      dataKey="followers"
                      stroke="#a855f7"
                      strokeWidth={2.5}
                      fill="url(#followerGrad)"
                      dot={{ fill: "#a855f7", r: 4 }}
                      activeDot={{ r: 6, fill: "#ec4899" }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* AI Feedback */}
        <AnimatePresence>
          {loadingFeedback && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {feedback.length > 0 && !loadingFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="glass-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-primary" />
                  Your Growth Feedback
                </CardTitle>
                <CardDescription>
                  Personalized recommendations based on your stats
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {feedback.map((tip, i) => {
                    const Icon =
                      tip.priority === "high"
                        ? AlertTriangle
                        : tip.priority === "medium"
                        ? TrendingUp
                        : CheckCircle2;
                    const colors = {
                      high: "border-red-500/20 bg-red-500/5 text-red-400",
                      medium: "border-yellow-500/20 bg-yellow-500/5 text-yellow-400",
                      low: "border-green-500/20 bg-green-500/5 text-green-400",
                    };
                    const badgeColors = {
                      high: "bg-red-500/15 text-red-400",
                      medium: "bg-yellow-500/15 text-yellow-400",
                      low: "bg-green-500/15 text-green-400",
                    };

                    return (
                      <motion.div
                        key={tip.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className={`p-4 rounded-xl border ${colors[tip.priority]}`}
                      >
                        <div className="flex items-start gap-3">
                          <Icon className="w-5 h-5 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-semibold text-sm text-foreground">{tip.title}</span>
                              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeColors[tip.priority]}`}>
                                {tip.priority === "high" ? "High impact" : tip.priority === "medium" ? "Medium impact" : "Good news"}
                              </span>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">{tip.body}</p>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {feedback.length === 0 && !loadingFeedback && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass-card border border-border/40 rounded-2xl p-8 text-center"
          >
            <Lightbulb className="w-10 h-10 text-primary/40 mx-auto mb-3" />
            <p className="text-muted-foreground text-sm">
              Submit your stats above to unlock personalized growth feedback and actionable tips.
            </p>
          </motion.div>
        )}
      </div>
    </AppLayout>
  );
}
