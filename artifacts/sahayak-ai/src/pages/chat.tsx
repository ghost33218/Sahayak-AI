import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Send, Mic, MicOff, Plus, Menu, ArrowLeft, 
  Sprout, HeartPulse, BookOpen, Loader2
} from "lucide-react";
import {
  useCreateConversation,
  useAddMessage,
  useAiChat,
  useGetAiStatus,
  useListConversations,
  useGetMessages,
  getGetMessagesQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

type PersonaId = "farmer" | "asha_worker" | "teacher";

const PERSONAS: Record<PersonaId, any> = {
  farmer: {
    id: "farmer",
    nameEn: "Farmer",
    nameHi: "किसान",
    icon: Sprout,
    color: "text-[#2e7d32]",
    bg: "bg-[#e8f5e9]",
    primary: "bg-[#2e7d32]",
  },
  asha_worker: {
    id: "asha_worker",
    nameEn: "ASHA Worker",
    nameHi: "ASHA कार्यकर्ता",
    icon: HeartPulse,
    color: "text-[#c2185b]",
    bg: "bg-[#fce4ec]",
    primary: "bg-[#c2185b]",
  },
  teacher: {
    id: "teacher",
    nameEn: "Teacher",
    nameHi: "शिक्षक",
    icon: BookOpen,
    color: "text-[#1565c0]",
    bg: "bg-[#e3f2fd]",
    primary: "bg-[#1565c0]",
  },
};

export default function Chat() {
  const params = useParams();
  const personaId = params.persona as PersonaId;
  const persona = PERSONAS[personaId];
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [conversationId, setConversationId] = useState<number | null>(null);
  const [inputText, setInputText] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [language, setLanguage] = useState<"hindi" | "english">("hindi");
  
  // Local messages state to allow optimistic updates
  const [localMessages, setLocalMessages] = useState<Array<{role: "user"|"assistant", content: string}>>([]);

  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { data: aiStatus } = useGetAiStatus();
  const { data: historyList, refetch: refetchHistory } = useListConversations({ persona: personaId });
  const { data: dbMessages } = useGetMessages(conversationId!, { 
    query: { enabled: !!conversationId, queryKey: getGetMessagesQueryKey(conversationId!) } 
  });

  const createConversation = useCreateConversation();
  const addMessage = useAddMessage();
  const aiChat = useAiChat();

  // Load db messages into local state when conversation changes
  useEffect(() => {
    if (dbMessages) {
      setLocalMessages(dbMessages.map(m => ({ role: m.role, content: m.content })));
    } else {
      setLocalMessages([]);
    }
  }, [dbMessages, conversationId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [localMessages, aiChat.isPending]);

  const initConversation = async () => {
    try {
      const res = await createConversation.mutateAsync({
        data: {
          persona: personaId,
          language: language
        }
      });
      setConversationId(res.id);
      refetchHistory();
    } catch (e) {
      toast({ title: "Failed to create conversation", variant: "destructive" });
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || aiChat.isPending) return;

    let currentConvId = conversationId;
    if (!currentConvId) {
      try {
        const res = await createConversation.mutateAsync({
          data: { persona: personaId, language }
        });
        currentConvId = res.id;
        setConversationId(res.id);
        refetchHistory();
      } catch (e) {
        toast({ title: "Error starting conversation", variant: "destructive" });
        return;
      }
    }

    const userMessage = inputText.trim();
    setInputText("");
    
    // Optimistic UI update
    setLocalMessages(prev => [...prev, { role: "user", content: userMessage }]);

    try {
      // 1. Send user message to DB
      await addMessage.mutateAsync({
        id: currentConvId,
        data: { role: "user", content: userMessage }
      });

      // 2. Get AI response
      const reply = await aiChat.mutateAsync({
        data: {
          message: userMessage,
          persona: personaId,
          conversationId: currentConvId,
          language,
          history: localMessages
        }
      });

      // 3. Update UI
      setLocalMessages(prev => [...prev, { role: "assistant", content: reply.response }]);

      // 4. Save AI response to DB
      await addMessage.mutateAsync({
        id: currentConvId,
        data: { role: "assistant", content: reply.response }
      });

    } catch (e) {
      toast({ title: "Failed to get AI response", variant: "destructive" });
      // Remove the optimistically added message
      setLocalMessages(prev => prev.slice(0, -1));
    }
  };

  const toggleListen = useCallback(() => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast({ title: "Speech recognition not supported in this browser.", variant: "destructive" });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === "hindi" ? "hi-IN" : "en-IN";
    recognition.interimResults = true;
    
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      toast({ title: "Speech recognition error", variant: "destructive" });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    setIsListening(true);
  }, [language, isListening, toast]);

  if (!persona) return <div className="p-8 text-center">Persona not found.</div>;

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] md:h-[calc(100dvh-4rem)] w-full overflow-hidden bg-background">
      {/* Header */}
      <header className={`shrink-0 h-16 flex items-center px-4 border-b ${persona.bg} shadow-sm`}>
        <div className="flex items-center gap-3 flex-1">
          <Link href="/">
            <Button variant="ghost" size="icon" className="shrink-0 md:hidden" data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className={`p-2 rounded-lg bg-white/60 ${persona.color}`}>
            <persona.icon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-foreground leading-tight">{persona.nameEn}</h1>
            <p className="text-xs font-medium text-muted-foreground">{persona.nameHi}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {aiStatus && (
            <div className={`text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1.5 ${aiStatus.groqAvailable ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`} data-testid="status-indicator">
              <div className={`w-2 h-2 rounded-full ${aiStatus.groqAvailable ? 'bg-green-500' : 'bg-amber-500'}`} />
              <span className="hidden sm:inline">{aiStatus.groqAvailable ? "Online · Groq" : "Offline · On-device"}</span>
            </div>
          )}
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setLanguage(l => l === "hindi" ? "english" : "hindi")}
            className="font-bold bg-white/50 border-0 shadow-sm"
            data-testid="button-toggle-lang"
          >
            {language === "hindi" ? "अ/A" : "A/अ"}
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" data-testid="button-menu">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <SheetHeader>
                <SheetTitle>History</SheetTitle>
              </SheetHeader>
              <div className="mt-6 flex flex-col gap-4">
                <Button 
                  onClick={() => { setConversationId(null); setLocalMessages([]); }} 
                  className={`w-full justify-start gap-2 ${persona.primary} text-white hover:opacity-90`}
                  data-testid="button-new-chat"
                >
                  <Plus className="w-4 h-4" /> New Chat
                </Button>
                <ScrollArea className="h-[calc(100vh-140px)]">
                  <div className="flex flex-col gap-2 pb-4">
                    {historyList?.map(conv => (
                      <Button
                        key={conv.id}
                        variant="ghost"
                        className={`justify-start h-auto py-3 px-4 ${conv.id === conversationId ? 'bg-accent/50' : ''}`}
                        onClick={() => setConversationId(conv.id)}
                        data-testid={`link-conv-${conv.id}`}
                      >
                        <div className="flex flex-col items-start gap-1 w-full overflow-hidden">
                          <span className="font-semibold truncate w-full text-left">{conv.title || "New Chat"}</span>
                          <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                            <span>{new Date(conv.createdAt).toLocaleDateString()}</span>
                            <span>{conv.messageCount} msgs</span>
                          </div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Chat Area */}
      <div 
        ref={scrollRef} 
        className="flex-1 overflow-y-auto p-4 md:p-6 pb-20 md:pb-6 space-y-6"
      >
        <AnimatePresence>
          {localMessages.length === 0 && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }}
              className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto opacity-50"
            >
              <div className={`p-4 rounded-full ${persona.bg} ${persona.color} mb-4`}>
                <persona.icon className="w-12 h-12" />
              </div>
              <h2 className="text-xl font-bold mb-2">How can I help you today?</h2>
              <p className="text-sm text-muted-foreground">
                Ask a question in {language === 'hindi' ? 'Hindi' : 'English'} to get started.
              </p>
            </motion.div>
          )}

          {localMessages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex w-full ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`flex gap-3 max-w-[85%] ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                <Avatar className="w-8 h-8 shrink-0">
                  <AvatarFallback className={msg.role === "assistant" ? `${persona.bg} ${persona.color}` : "bg-primary/10 text-primary"}>
                    {msg.role === "assistant" ? <persona.icon className="w-4 h-4" /> : "U"}
                  </AvatarFallback>
                </Avatar>
                <div 
                  className={`rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed shadow-sm whitespace-pre-wrap break-words ${
                    msg.role === "user" 
                      ? `${persona.primary} text-white rounded-tr-sm` 
                      : "bg-white border border-border/50 text-foreground rounded-tl-sm"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            </motion.div>
          ))}
          
          {aiChat.isPending && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="flex gap-3 max-w-[85%]">
                <Avatar className="w-8 h-8 shrink-0">
                  <AvatarFallback className={`${persona.bg} ${persona.color}`}>
                    <persona.icon className="w-4 h-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-white border border-border/50 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Input Area */}
      <div className="shrink-0 p-3 md:p-4 bg-background/80 backdrop-blur-md border-t md:border-t-0 pb-safe">
        <div className="max-w-3xl mx-auto flex items-end gap-2 bg-white rounded-3xl border shadow-sm p-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={`shrink-0 rounded-full w-10 h-10 transition-all ${isListening ? 'bg-red-100 text-red-600 hover:bg-red-200 hover:text-red-700 animate-pulse' : 'text-muted-foreground hover:bg-muted'}`}
            onClick={toggleListen}
            data-testid="button-mic"
            disabled={aiChat.isPending}
          >
            {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>
          <Input
            value={inputText}
            onChange={e => setInputText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={isListening ? "Listening..." : "Type your message..."}
            className="flex-1 border-0 shadow-none focus-visible:ring-0 px-2 h-10"
            data-testid="input-chat"
            disabled={aiChat.isPending || isListening}
          />
          <Button
            onClick={handleSend}
            disabled={!inputText.trim() || aiChat.isPending}
            className={`shrink-0 rounded-full w-10 h-10 p-0 ${persona.primary} text-white hover:opacity-90`}
            data-testid="button-send"
          >
            {aiChat.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
