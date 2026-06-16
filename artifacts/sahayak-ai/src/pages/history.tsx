import { motion } from "framer-motion";
import { Link } from "wouter";
import { useListConversations, useDeleteConversation } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Search, Sprout, HeartPulse, BookOpen, MessageSquare, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getListConversationsQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

const PERSONA_ICONS = {
  farmer: Sprout,
  asha_worker: HeartPulse,
  teacher: BookOpen,
};

const PERSONA_COLORS = {
  farmer: "text-[#2e7d32] bg-[#e8f5e9]",
  asha_worker: "text-[#c2185b] bg-[#fce4ec]",
  teacher: "text-[#1565c0] bg-[#e3f2fd]",
};

export default function History() {
  const { data: conversations, isLoading } = useListConversations();
  const [search, setSearch] = useState("");
  const deleteConversation = useDeleteConversation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const filtered = conversations?.filter(c => 
    c.title?.toLowerCase().includes(search.toLowerCase()) ||
    c.persona.toLowerCase().includes(search.toLowerCase())
  ) || [];

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    try {
      await deleteConversation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      toast({ title: "Conversation deleted" });
    } catch (err) {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  return (
    <div className="flex-1 w-full max-w-4xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Conversation History</h1>
          <p className="text-muted-foreground mt-1">Review your past chats across all personas.</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search conversations..." 
            className="pl-9 bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center p-12 bg-card rounded-2xl border border-border border-dashed">
          <MessageSquare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">No conversations found</h3>
          <p className="text-muted-foreground">Start a new chat to see history here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((conv, index) => {
            const Icon = PERSONA_ICONS[conv.persona as keyof typeof PERSONA_ICONS] || MessageSquare;
            const colors = PERSONA_COLORS[conv.persona as keyof typeof PERSONA_COLORS] || "bg-muted text-muted-foreground";

            return (
              <motion.div
                key={conv.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
              >
                <Link href={`/chat/${conv.persona}`}>
                  <div className="group block bg-card rounded-xl p-4 border shadow-sm hover:shadow-md hover:border-primary/30 transition-all cursor-pointer">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl shrink-0 ${colors}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-semibold text-foreground truncate">
                            {conv.title || "New Conversation"}
                          </h3>
                          <span className="text-xs font-medium text-muted-foreground shrink-0 bg-muted px-2 py-1 rounded-full">
                            {conv.language === 'hindi' ? 'Hindi' : 'English'}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="capitalize">{conv.persona.replace('_', ' ')}</span>
                          <span className="w-1 h-1 rounded-full bg-border" />
                          <span>{format(new Date(conv.updatedAt), 'MMM d, yyyy')}</span>
                          <span className="w-1 h-1 rounded-full bg-border" />
                          <span>{conv.messageCount} messages</span>
                        </div>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10 transition-opacity shrink-0"
                        onClick={(e) => handleDelete(e, conv.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
