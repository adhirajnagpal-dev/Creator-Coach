import { useState } from "react";
import { useGetExperiments, getGetExperimentsQueryKey, useGenerateExperiment, useCreateExperiment, useUpdateExperiment } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Sparkles, Clock, Target, Play, CheckCircle2, BrainCircuit } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";

const experimentSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  category: z.string().min(1),
  difficulty: z.string().min(1),
  expectedImpact: z.string().min(1),
  timeToImplement: z.string().min(1),
});

export default function Experiments() {
  const { data: experiments, isLoading } = useGetExperiments({ query: { queryKey: getGetExperimentsQueryKey() } });
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createMutation = useCreateExperiment();
  const updateMutation = useUpdateExperiment();
  
  const form = useForm<z.infer<typeof experimentSchema>>({
    resolver: zodResolver(experimentSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "",
      difficulty: "",
      expectedImpact: "",
      timeToImplement: "",
    }
  });

  const onSubmit = (data: z.infer<typeof experimentSchema>) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetExperimentsQueryKey() });
        setIsCreateOpen(false);
        form.reset();
        toast({ title: "Experiment created!" });
      }
    });
  };

  const handleStartExperiment = (id: number) => {
    updateMutation.mutate({ id, data: { status: "active" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetExperimentsQueryKey() });
        toast({ title: "Experiment started!" });
      }
    });
  };

  const handleCompleteExperiment = (id: number) => {
    updateMutation.mutate({ id, data: { status: "completed", results: "Completed manually", learnings: "N/A" } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetExperimentsQueryKey() });
        toast({ title: "Experiment completed!" });
      }
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6">
          <Skeleton className="h-10 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
            <Skeleton className="h-64 rounded-2xl" />
          </div>
        </div>
      </AppLayout>
    );
  }

  const activeExps = experiments?.filter(e => e.status === "active") || [];
  const suggestedExps = experiments?.filter(e => e.status === "suggested") || [];
  const completedExps = experiments?.filter(e => e.status === "completed") || [];

  return (
    <AppLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Experiment Library</h1>
            <p className="text-muted-foreground mt-2">Test hypotheses, measure results, grow faster.</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setIsGenerateOpen(true)} className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
              <Sparkles className="w-4 h-4 mr-2" /> AI Generate
            </Button>
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 mr-2" /> Custom Experiment</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px] bg-background border-white/10">
                <DialogHeader>
                  <DialogTitle>Create Custom Experiment</DialogTitle>
                  <DialogDescription>Define your own hypothesis to test with your audience.</DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField control={form.control} name="title" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl><Input placeholder="e.g. Try posting daily shorts" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="description" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hypothesis / Description</FormLabel>
                        <FormControl><Textarea placeholder="If I do X, then Y will happen because..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={form.control} name="category" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Category" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="Format">Format</SelectItem>
                              <SelectItem value="Timing">Timing</SelectItem>
                              <SelectItem value="Topic">Topic</SelectItem>
                              <SelectItem value="Engagement">Engagement</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="difficulty" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Difficulty</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Difficulty" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="Low">Low</SelectItem>
                              <SelectItem value="Medium">Medium</SelectItem>
                              <SelectItem value="High">High</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="expectedImpact" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expected Impact</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Impact" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="Low">Low</SelectItem>
                              <SelectItem value="Medium">Medium</SelectItem>
                              <SelectItem value="High">High</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="timeToImplement" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl><SelectTrigger><SelectValue placeholder="Duration" /></SelectTrigger></FormControl>
                            <SelectContent>
                              <SelectItem value="1 Week">1 Week</SelectItem>
                              <SelectItem value="2 Weeks">2 Weeks</SelectItem>
                              <SelectItem value="1 Month">1 Month</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                    <DialogFooter>
                      <Button type="submit" disabled={createMutation.isPending}>
                        {createMutation.isPending ? "Creating..." : "Create Experiment"}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Tabs defaultValue="active" className="w-full">
          <TabsList className="bg-secondary/50">
            <TabsTrigger value="active">Active ({activeExps.length})</TabsTrigger>
            <TabsTrigger value="suggested">Suggested ({suggestedExps.length})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({completedExps.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="active" className="mt-6">
            {activeExps.length === 0 ? (
              <div className="glass-card p-12 text-center rounded-2xl flex flex-col items-center justify-center">
                <FlaskConical className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                <h3 className="text-xl font-medium mb-2">No active experiments</h3>
                <p className="text-muted-foreground mb-6">Pick a suggested experiment or create your own to start testing.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {activeExps.map(exp => (
                  <Card key={exp.id} className="glass-card border-primary/30 bg-primary/5 flex flex-col">
                    <CardHeader>
                      <div className="flex justify-between items-start mb-2">
                        <span className="px-2 py-1 bg-primary/20 text-primary text-xs rounded-full font-medium">{exp.category}</span>
                        <span className="flex items-center text-xs text-muted-foreground"><Clock className="w-3 h-3 mr-1" /> {exp.timeToImplement}</span>
                      </div>
                      <CardTitle className="text-xl">{exp.title}</CardTitle>
                      <CardDescription>{exp.description}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="grid grid-cols-2 gap-4 text-sm bg-background/50 p-3 rounded-lg">
                        <div>
                          <span className="text-muted-foreground block text-xs">Difficulty</span>
                          <span className="font-medium">{exp.difficulty}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">Impact</span>
                          <span className="font-medium text-primary">{exp.expectedImpact}</span>
                        </div>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button className="w-full bg-primary/20 text-primary hover:bg-primary/30" onClick={() => handleCompleteExperiment(exp.id)} disabled={updateMutation.isPending}>
                        <CheckCircle2 className="w-4 h-4 mr-2" /> Mark Completed
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="suggested" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {suggestedExps.map(exp => (
                <Card key={exp.id} className="glass-card border-white/5 flex flex-col">
                  <CardHeader>
                    <div className="flex justify-between items-start mb-2">
                      <span className="px-2 py-1 bg-secondary text-secondary-foreground text-xs rounded-full font-medium">{exp.category}</span>
                      <span className="flex items-center text-xs text-muted-foreground"><Clock className="w-3 h-3 mr-1" /> {exp.timeToImplement}</span>
                    </div>
                    <CardTitle className="text-lg">{exp.title}</CardTitle>
                    <CardDescription className="line-clamp-3">{exp.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1">
                    {exp.aiReasoning && (
                      <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/10 mt-2">
                        <BrainCircuit className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <p className="text-xs text-muted-foreground">{exp.aiReasoning}</p>
                      </div>
                    )}
                  </CardContent>
                  <CardFooter>
                    <Button className="w-full" onClick={() => handleStartExperiment(exp.id)} disabled={updateMutation.isPending}>
                      <Play className="w-4 h-4 mr-2" /> Start Experiment
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="completed" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {completedExps.map(exp => (
                <Card key={exp.id} className="glass-card border-white/5 opacity-80">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-green-500" /> {exp.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-medium mb-1">Results</h4>
                        <p className="text-sm text-muted-foreground">{exp.results || "No results recorded."}</p>
                      </div>
                      <div>
                        <h4 className="text-sm font-medium mb-1">Key Learnings</h4>
                        <p className="text-sm text-muted-foreground">{exp.learnings || "No learnings recorded."}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
