import { useGetAnalytics, getGetAnalyticsQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from "recharts";
import { TrendingUp, Users, Eye, MousePointerClick } from "lucide-react";

export default function Analytics() {
  const { data, isLoading } = useGetAnalytics({ query: { queryKey: getGetAnalyticsQueryKey() } });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-[400px] rounded-xl" />
            <Skeleton className="h-[400px] rounded-xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!data) return null;

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Analytics</h1>
          <p className="text-muted-foreground mt-2">Measure what matters, ignore the noise.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <CardDescription>Avg Reach / Post</CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <Eye className="w-5 h-5 text-blue-500" />
                {data.avgReach.toLocaleString()}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <CardDescription>Engagement Rate</CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <MousePointerClick className="w-5 h-5 text-pink-500" />
                {data.avgEngagementRate}%
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <CardDescription>Top Content Type</CardDescription>
              <CardTitle className="text-2xl text-primary">{data.topContentType}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="glass-card border-white/5">
            <CardHeader className="pb-2">
              <CardDescription>W/W Growth</CardDescription>
              <CardTitle className="text-3xl flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-500" />
                +{data.weekOverWeekGrowth}%
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="glass-card border-white/5 col-span-1 lg:col-span-2">
            <CardHeader>
              <CardTitle>Growth Velocity vs Benchmark</CardTitle>
              <CardDescription>Are you growing faster than average creators in your niche?</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.growthVelocity} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorFollowers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorBenchmark" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#888" stopOpacity={0.1} />
                        <stop offset="95%" stopColor="#888" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                    <XAxis dataKey="week" stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} />
                    <YAxis stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} tickFormatter={(v) => `+${v}`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                      itemStyle={{ color: 'white' }}
                    />
                    <Area type="monotone" dataKey="benchmarkGained" name="Benchmark" stroke="#888" fillOpacity={1} fill="url(#colorBenchmark)" />
                    <Area type="monotone" dataKey="followersGained" name="Your Growth" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorFollowers)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-white/5">
            <CardHeader>
              <CardTitle>Content Type Performance</CardTitle>
              <CardDescription>Average reach by format</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.contentTypeBreakdown} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" horizontal={false} />
                    <XAxis type="number" stroke="rgba(255,255,255,0.5)" tickLine={false} axisLine={false} />
                    <YAxis dataKey="type" type="category" stroke="rgba(255,255,255,0.8)" tickLine={false} axisLine={false} width={100} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px' }}
                      cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    />
                    <Bar dataKey="avgReach" name="Avg Reach" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
