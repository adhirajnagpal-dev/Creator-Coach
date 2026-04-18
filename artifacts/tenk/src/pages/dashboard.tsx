import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { Trophy, TrendingUp, AlertTriangle, FlaskConical, Target, CalendarDays, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data, isLoading } = useGetDashboard({ query: { queryKey: getGetDashboardQueryKey() } });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!data) return null;

  return (
    <AppLayout>
      <div className="flex flex-col gap-8">
        
        {/* Header & Progress */}
        <div className="space-y-4">
          <div className="flex justify-between items-end">
            <div>
              <h1 className="text-3xl font-bold">Welcome back, {data.user.name}</h1>
              <p className="text-muted-foreground mt-1">Level {data.progress.completedMilestones.length + 1} • {data.progress.currentMilestone?.label}</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground mb-1">Total Followers</div>
              <div className="text-3xl font-bold text-gradient">{data.progress.currentFollowers.toLocaleString()}</div>
            </div>
          </div>

          <div className="glass-card p-6 rounded-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex justify-between text-sm mb-3">
              <span className="font-medium flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" /> Journey to {data.progress.targetFollowers.toLocaleString()}
              </span>
              <span className="font-bold text-primary">{Math.round(data.progress.percentage)}%</span>
            </div>
            <div className="h-4 bg-secondary rounded-full overflow-hidden shadow-inner">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${data.progress.percentage}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 relative"
              >
                <div className="absolute inset-0 bg-white/20 animate-[shimmer_2s_infinite]" />
              </motion.div>
            </div>
            <div className="flex justify-between mt-3 text-xs text-muted-foreground">
              <span>0</span>
              <span>{data.progress.nextMilestone?.followerCount.toLocaleString() || "Next"}</span>
              <span>{data.progress.targetFollowers.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="glass-card border-white/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-green-500/10 text-green-500"><TrendingUp className="w-5 h-5" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Growth Rate</p>
                <p className="text-xl font-bold">+{data.stats.growthRate}%/wk</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/10 text-primary"><CalendarDays className="w-5 h-5" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Days Active</p>
                <p className="text-xl font-bold">{data.stats.daysOnTenK}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-pink-500/10 text-pink-500"><FlaskConical className="w-5 h-5" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Experiments</p>
                <p className="text-xl font-bold">{data.stats.completedExperiments} / {data.stats.totalExperiments}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card border-white/5">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-blue-500/10 text-blue-500"><Activity className="w-5 h-5" /></div>
              <div>
                <p className="text-sm text-muted-foreground">Proj. 10K In</p>
                <p className="text-xl font-bold">{data.stats.projectedDaysTo10K ? `${data.stats.projectedDaysTo10K}d` : '--'}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Current Mission */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Card className="glass-card border-primary/20 bg-primary/5 flex-1 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] -z-10" />
              <CardHeader>
                <div className="flex items-center gap-2 text-primary font-semibold mb-2">
                  <Trophy className="w-5 h-5" /> Current Mission
                </div>
                <CardTitle className="text-2xl">{data.progress.currentMilestone?.label || "No Active Milestone"}</CardTitle>
                <CardDescription className="text-base mt-2">{data.progress.currentMilestone?.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Strategies</h4>
                  <ul className="space-y-2">
                    {data.progress.currentMilestone?.strategies.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 bg-background/50 p-3 rounded-lg border border-white/5">
                        <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                        <span className="text-sm">{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            {data.currentExperiment && (
              <Card className="glass-card border-white/10">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-muted-foreground font-semibold">
                      <FlaskConical className="w-5 h-5" /> Active Experiment
                    </div>
                    <span className="px-2 py-1 bg-secondary rounded text-xs">{data.currentExperiment.timeToImplement}</span>
                  </div>
                  <CardTitle className="text-xl mt-2">{data.currentExperiment.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{data.currentExperiment.description}</p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar Area */}
          <div className="flex flex-col gap-6">
            <Card className="glass-card border-white/10">
              <CardHeader>
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-5 h-5 text-amber-500" /> Pivot Signals
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {data.pivotSignals.length > 0 ? (
                  data.pivotSignals.map((signal) => (
                    <div key={signal.id} className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <h4 className="font-bold text-amber-500 text-sm mb-1">{signal.title}</h4>
                      <p className="text-xs text-muted-foreground mb-2">{signal.insight}</p>
                      <div className="text-xs bg-background/80 p-2 rounded text-foreground font-medium">
                        → {signal.recommendation}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-muted-foreground text-sm">
                    No pivot signals yet. Keep posting to gather data.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
