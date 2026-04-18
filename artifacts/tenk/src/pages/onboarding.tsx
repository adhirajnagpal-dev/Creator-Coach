import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useCompleteOnboarding } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Target, ArrowRight, ArrowLeft } from "lucide-react";

const onboardingSchema = z.object({
  platform: z.string().min(1, "Select a platform"),
  niche: z.string().min(2, "Enter your niche"),
  currentFollowers: z.coerce.number().min(0),
  targetFollowers: z.coerce.number().min(100).default(10000),
  postingFrequency: z.string().min(1, "Select posting frequency"),
  contentTypes: z.string().min(1, "Select content type"),
  creatingDuration: z.string().min(1, "Select duration"),
  primaryGoal: z.string().min(1, "Select primary goal"),
  targetTimeline: z.string().min(1, "Select timeline"),
});

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const completeMutation = useCompleteOnboarding();
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const form = useForm<z.infer<typeof onboardingSchema>>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      platform: "",
      niche: "",
      currentFollowers: 0,
      targetFollowers: 10000,
      postingFrequency: "",
      contentTypes: "",
      creatingDuration: "",
      primaryGoal: "",
      targetTimeline: "",
    },
  });

  const onSubmit = (data: z.infer<typeof onboardingSchema>) => {
    completeMutation.mutate({ data }, {
      onSuccess: () => {
        setLocation("/dashboard");
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to save profile. Try again.",
          variant: "destructive",
        });
      }
    });
  };

  const nextStep = async () => {
    let fieldsToValidate: any[] = [];
    if (step === 1) fieldsToValidate = ["platform", "niche"];
    if (step === 2) fieldsToValidate = ["currentFollowers", "targetFollowers"];
    if (step === 3) fieldsToValidate = ["postingFrequency", "contentTypes", "creatingDuration"];
    if (step === 4) fieldsToValidate = ["primaryGoal", "targetTimeline"];

    const isStepValid = await form.trigger(fieldsToValidate as any);
    if (isStepValid) {
      if (step < totalSteps) setStep(step + 1);
      else form.handleSubmit(onSubmit)();
    }
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
      
      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="flex justify-center mb-8">
          <Target className="w-12 h-12 text-primary" />
        </div>
        
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-muted-foreground">Step {step} of {totalSteps}</span>
            <span className="text-sm font-medium text-primary">{Math.round((step / totalSteps) * 100)}%</span>
          </div>
          <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-primary"
              initial={{ width: `${((step - 1) / totalSteps) * 100}%` }}
              animate={{ width: `${(step / totalSteps) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        <div className="glass-card py-10 px-8 shadow sm:rounded-3xl border border-white/10 relative overflow-hidden">
          <Form {...form}>
            <form className="space-y-6">
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Welcome. Let's set up your cockpit.</h2>
                      <p className="text-muted-foreground">Tell us about where you create.</p>
                    </div>
                    
                    <FormField control={form.control} name="platform" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Platform</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select platform" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="twitter">X (Twitter)</SelectItem>
                            <SelectItem value="youtube">YouTube</SelectItem>
                            <SelectItem value="instagram">Instagram</SelectItem>
                            <SelectItem value="tiktok">TikTok</SelectItem>
                            <SelectItem value="linkedin">LinkedIn</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <FormField control={form.control} name="niche" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Your Niche / Topic</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Tech, Fitness, Finance" {...field} className="bg-background/50" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Where are you starting?</h2>
                      <p className="text-muted-foreground">Every great player starts somewhere.</p>
                    </div>
                    
                    <FormField control={form.control} name="currentFollowers" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Current Followers</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} className="bg-background/50" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <FormField control={form.control} name="targetFollowers" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Milestone (Default: 10,000)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} className="bg-background/50" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Your Playstyle</h2>
                      <p className="text-muted-foreground">How do you approach content?</p>
                    </div>
                    
                    <FormField control={form.control} name="postingFrequency" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Posting Frequency</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select frequency" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="few_times_week">2-3 times a week</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="inconsistent">Inconsistent (Needs work!)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <FormField control={form.control} name="contentTypes" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Format</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select format" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="short_video">Short-form Video</SelectItem>
                            <SelectItem value="long_video">Long-form Video</SelectItem>
                            <SelectItem value="threads">Threads / Long Text</SelectItem>
                            <SelectItem value="images">Images / Carousels</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="creatingDuration" render={({ field }) => (
                      <FormItem>
                        <FormLabel>How long have you been creating?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select duration" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="just_started">Just started</SelectItem>
                            <SelectItem value="months">A few months</SelectItem>
                            <SelectItem value="year">About a year</SelectItem>
                            <SelectItem value="years">Multiple years</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="step4"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="space-y-6"
                  >
                    <div>
                      <h2 className="text-2xl font-bold mb-2">Final details</h2>
                      <p className="text-muted-foreground">Set your sights on the goal.</p>
                    </div>
                    
                    <FormField control={form.control} name="primaryGoal" render={({ field }) => (
                      <FormItem>
                        <FormLabel>What is your primary goal?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select goal" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="monetize">Monetization / Full-time income</SelectItem>
                            <SelectItem value="authority">Authority / Build a brand</SelectItem>
                            <SelectItem value="fun">Just for fun / Hobby</SelectItem>
                            <SelectItem value="leads">Generate leads for business</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <FormField control={form.control} name="targetTimeline" render={({ field }) => (
                      <FormItem>
                        <FormLabel>When do you want to hit your target?</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/50"><SelectValue placeholder="Select timeline" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="3_months">3 Months (Aggressive)</SelectItem>
                            <SelectItem value="6_months">6 Months (Balanced)</SelectItem>
                            <SelectItem value="12_months">1 Year (Steady)</SelectItem>
                            <SelectItem value="no_rush">No rush, just growing</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex gap-4 pt-4 mt-8 border-t border-white/10">
                {step > 1 && (
                  <Button type="button" variant="outline" onClick={prevStep} className="flex-1 bg-background/50">
                    <ArrowLeft className="w-4 h-4 mr-2" /> Back
                  </Button>
                )}
                <Button 
                  type="button" 
                  onClick={nextStep} 
                  disabled={completeMutation.isPending}
                  className="flex-1 bg-primary hover:bg-primary/90 shadow-[0_0_15px_rgba(168,85,247,0.3)]"
                >
                  {completeMutation.isPending ? "Generating Plan..." : step === totalSteps ? "Enter Cockpit" : "Continue"} 
                  {!completeMutation.isPending && step < totalSteps && <ArrowRight className="w-4 h-4 ml-2" />}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
