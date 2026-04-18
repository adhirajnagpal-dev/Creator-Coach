import { useGetRoadmap, getGetRoadmapQueryKey } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Circle, Lock, Target } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export default function Roadmap() {
  const { data: roadmap, isLoading } = useGetRoadmap({ query: { queryKey: getGetRoadmapQueryKey() } });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-full min-h-[500px] w-full rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  if (!roadmap) return null;

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Creator Roadmap</h1>
          <p className="text-muted-foreground mt-2">Your 0 to 10K journey, broken down by phases.</p>
        </div>

        <div className="glass-card p-8 rounded-2xl border-white/5 relative">
          <div className="absolute top-0 bottom-0 left-[39px] md:left-[50%] w-0.5 bg-secondary -z-10" />
          
          <div className="space-y-12">
            {roadmap.milestones.map((milestone, index) => {
              const isCompleted = milestone.status === "completed";
              const isCurrent = milestone.status === "current";
              const isUpcoming = milestone.status === "upcoming";
              
              return (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  key={milestone.id} 
                  className={cn(
                    "flex flex-col md:flex-row gap-6 md:gap-12 relative",
                    index % 2 === 0 ? "md:flex-row-reverse" : ""
                  )}
                >
                  <div className="hidden md:block flex-1" />
                  
                  {/* Timeline Node */}
                  <div className="absolute left-[39px] md:left-[50%] -translate-x-1/2 flex items-center justify-center">
                    <div className={cn(
                      "w-12 h-12 rounded-full border-4 border-background flex items-center justify-center z-10 shadow-xl",
                      isCompleted ? "bg-primary text-primary-foreground" : 
                      isCurrent ? "bg-background border-primary text-primary" : 
                      "bg-secondary text-muted-foreground"
                    )}>
                      {isCompleted ? <CheckCircle2 className="w-6 h-6" /> : 
                       isCurrent ? <Target className="w-6 h-6" /> : 
                       <Lock className="w-5 h-5" />}
                    </div>
                  </div>

                  <div className={cn("flex-1 pl-20 md:pl-0", index % 2 === 0 ? "md:pr-12 text-left md:text-right" : "md:pl-12 text-left")}>
                    <div className={cn(
                      "p-6 rounded-2xl border transition-all",
                      isCurrent ? "bg-primary/5 border-primary/30 shadow-[0_0_30px_rgba(168,85,247,0.15)]" :
                      isCompleted ? "bg-card/50 border-white/10" :
                      "bg-card/30 border-white/5 opacity-50"
                    )}>
                      <div className="flex flex-col gap-1 mb-4">
                        <span className="text-sm font-semibold tracking-wider text-primary uppercase">{milestone.phase}</span>
                        <h3 className="text-2xl font-bold">{milestone.label}</h3>
                        <p className="text-muted-foreground text-sm">{milestone.description}</p>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-medium mb-2 opacity-80">Strategies to focus on:</h4>
                          <ul className="space-y-2">
                            {milestone.strategies.map((strategy, i) => (
                              <li key={i} className={cn(
                                "text-sm flex items-start gap-2",
                                index % 2 === 0 ? "md:flex-row-reverse" : ""
                              )}>
                                <span className="text-primary mt-1">•</span>
                                <span>{strategy}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        
                        <div className={cn(
                          "p-3 rounded-lg text-sm flex items-center gap-3",
                          isCompleted ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"
                        )}>
                          <div className="w-8 h-8 rounded-full bg-background flex items-center justify-center shrink-0">
                            {isUpcoming ? <Lock className="w-4 h-4" /> : <Target className="w-4 h-4" />}
                          </div>
                          <div>
                            <span className="block font-medium">Unlocks at {milestone.followerCount.toLocaleString()}</span>
                            <span className="opacity-80">{milestone.unlocks}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
