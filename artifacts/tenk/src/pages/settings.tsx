import { useGetUserProfile, getGetUserProfileQueryKey, useUpdateUserProfile } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

const profileSchema = z.object({
  name: z.string().min(2),
  platform: z.string().min(1),
  niche: z.string().min(2),
  currentFollowers: z.coerce.number().min(0),
  targetFollowers: z.coerce.number().min(100),
  postingFrequency: z.string().min(1),
  contentTypes: z.string().min(1),
  primaryGoal: z.string().min(1),
});

export default function Settings() {
  const { data: user, isLoading } = useGetUserProfile({ query: { queryKey: getGetUserProfileQueryKey() } });
  const updateMutation = useUpdateUserProfile();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      platform: "",
      niche: "",
      currentFollowers: 0,
      targetFollowers: 10000,
      postingFrequency: "",
      contentTypes: "",
      primaryGoal: "",
    }
  });

  useEffect(() => {
    if (user) {
      form.reset({
        name: user.name,
        platform: user.platform || "",
        niche: user.niche || "",
        currentFollowers: user.currentFollowers || 0,
        targetFollowers: user.targetFollowers || 10000,
        postingFrequency: user.postingFrequency || "",
        contentTypes: user.contentTypes || "",
        primaryGoal: user.primaryGoal || "",
      });
    }
  }, [user, form]);

  const onSubmit = (data: z.infer<typeof profileSchema>) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey() });
        toast({ title: "Settings updated successfully" });
      },
      onError: () => {
        toast({ title: "Failed to update settings", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return (
      <AppLayout>
        <div className="space-y-6 max-w-2xl">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[600px] w-full rounded-2xl" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-2xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Cockpit Settings</h1>
          <p className="text-muted-foreground mt-2">Adjust your parameters and goals.</p>
        </div>

        <div className="glass-card p-8 rounded-2xl border-white/5">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Creator Name</FormLabel>
                    <FormControl><Input {...field} className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="platform" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Platform</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="bg-background/50"><SelectValue /></SelectTrigger></FormControl>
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
                    <FormLabel>Niche</FormLabel>
                    <FormControl><Input {...field} className="bg-background/50" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="postingFrequency" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Posting Frequency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="bg-background/50"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="few_times_week">2-3 times a week</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="inconsistent">Inconsistent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contentTypes" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Format</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="bg-background/50"><SelectValue /></SelectTrigger></FormControl>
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
                <FormField control={form.control} name="primaryGoal" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Goal</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="bg-background/50"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="monetize">Monetize</SelectItem>
                        <SelectItem value="authority">Build Authority</SelectItem>
                        <SelectItem value="fun">Fun / Hobby</SelectItem>
                        <SelectItem value="leads">Generate Leads</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="pt-6 border-t border-white/10 space-y-6">
                <h3 className="text-lg font-medium">Follower Calibration</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField control={form.control} name="currentFollowers" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Current Followers</FormLabel>
                      <FormControl><Input type="number" {...field} className="bg-background/50" /></FormControl>
                      <p className="text-xs text-muted-foreground mt-1">Update this manually or via integrations.</p>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="targetFollowers" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Milestone</FormLabel>
                      <FormControl><Input type="number" {...field} className="bg-background/50" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              <Button type="submit" disabled={updateMutation.isPending} className="bg-primary hover:bg-primary/90">
                {updateMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </AppLayout>
  );
}
