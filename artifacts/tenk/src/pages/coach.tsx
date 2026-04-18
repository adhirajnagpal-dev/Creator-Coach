import { useState, useRef, useEffect } from "react";
import { useGetChatMessages, getGetChatMessagesQueryKey, useSendChatMessage } from "@workspace/api-client-react";
import { AppLayout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Brain, User as UserIcon, Send, Sparkles, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";

const SUGGESTED_QUESTIONS = [
  "What type of content should I post today?",
  "How can I improve my engagement rate?",
  "Review my current experiment.",
  "What should my next milestone be?"
];

export default function Coach() {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { data: messages, isLoading } = useGetChatMessages({ query: { queryKey: getGetChatMessagesQueryKey() } });
  const sendMutation = useSendChatMessage();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sendMutation.isPending]);

  const handleSend = (text: string) => {
    if (!text.trim() || sendMutation.isPending) return;
    
    // Optimistic update
    const prevMessages = queryClient.getQueryData(getGetChatMessagesQueryKey()) as any[] || [];
    const tempMsg = { id: Date.now(), role: "user", content: text, createdAt: new Date().toISOString() };
    queryClient.setQueryData(getGetChatMessagesQueryKey(), [...prevMessages, tempMsg]);
    
    setInput("");
    
    sendMutation.mutate({ data: { content: text } }, {
      onSuccess: (newMsg) => {
        queryClient.invalidateQueries({ queryKey: getGetChatMessagesQueryKey() });
      },
      onError: () => {
        // Revert on error
        queryClient.setQueryData(getGetChatMessagesQueryKey(), prevMessages);
      }
    });
  };

  return (
    <AppLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)] glass-card border-white/10 rounded-3xl overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-background pointer-events-none" />
        
        {/* Header */}
        <div className="p-4 border-b border-white/5 flex items-center gap-3 bg-background/50 backdrop-blur-sm z-10">
          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30 shadow-[0_0_15px_rgba(168,85,247,0.3)]">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-bold">TenK Growth Coach</h2>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" /> Online and analyzing your data
            </p>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 z-10" ref={scrollRef}>
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : messages?.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <Sparkles className="w-12 h-12 text-primary mb-4" />
              <h3 className="text-xl font-bold mb-2">Ready to level up?</h3>
              <p className="text-muted-foreground mb-8 max-w-md">
                I'm your personal AI coach. I analyze your data, suggest experiments, and help you map out your content strategy. Ask me anything.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
                {SUGGESTED_QUESTIONS.map((q, i) => (
                  <Button 
                    key={i} 
                    variant="outline" 
                    className="justify-start h-auto py-3 px-4 bg-background/50 border-white/5 hover:border-primary/50 text-left whitespace-normal"
                    onClick={() => handleSend(q)}
                  >
                    {q}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6 pb-4">
              {messages?.map((msg) => (
                <div key={msg.id} className={cn("flex gap-4 max-w-3xl", msg.role === "user" ? "ml-auto flex-row-reverse" : "")}>
                  <Avatar className={cn("w-8 h-8 border", msg.role === "assistant" ? "border-primary/30" : "border-white/10")}>
                    {msg.role === "assistant" ? (
                      <AvatarFallback className="bg-primary/20 text-primary"><Brain className="w-4 h-4" /></AvatarFallback>
                    ) : (
                      <AvatarFallback className="bg-secondary text-foreground"><UserIcon className="w-4 h-4" /></AvatarFallback>
                    )}
                  </Avatar>
                  <div className={cn(
                    "p-4 rounded-2xl", 
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground rounded-tr-sm" 
                      : "bg-secondary/50 text-foreground rounded-tl-sm border border-white/5"
                  )}>
                    <div className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</div>
                  </div>
                </div>
              ))}
              {sendMutation.isPending && (
                <div className="flex gap-4 max-w-3xl">
                  <Avatar className="w-8 h-8 border border-primary/30">
                    <AvatarFallback className="bg-primary/20 text-primary"><Brain className="w-4 h-4" /></AvatarFallback>
                  </Avatar>
                  <div className="p-4 rounded-2xl bg-secondary/50 rounded-tl-sm border border-white/5 flex items-center">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-2 h-2 bg-primary/50 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-2 h-2 bg-primary/50 rounded-full animate-bounce" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="p-4 bg-background/80 backdrop-blur-md border-t border-white/5 z-10">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
            className="flex gap-2 max-w-4xl mx-auto relative"
          >
            <Input 
              value={input} 
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask your coach anything..." 
              className="bg-secondary/50 border-white/10 pr-12 h-12 rounded-xl focus-visible:ring-primary"
              disabled={sendMutation.isPending}
            />
            <Button 
              type="submit" 
              size="icon" 
              className="absolute right-1 top-1 bottom-1 h-10 w-10 rounded-lg bg-primary hover:bg-primary/90 transition-all"
              disabled={!input.trim() || sendMutation.isPending}
            >
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
