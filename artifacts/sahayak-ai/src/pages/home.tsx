import { motion } from "framer-motion";
import { Link } from "wouter";
import { Sprout, HeartPulse, BookOpen } from "lucide-react";
import { useGetStatsOverview } from "@workspace/api-client-react";

const PERSONAS = [
  {
    id: "farmer",
    nameEn: "Farmer",
    nameHi: "किसान",
    description: "Get advice on crops, weather, and mandi prices.",
    icon: Sprout,
    colorClass: "text-[#2e7d32]",
    bgClass: "bg-[#e8f5e9]",
    borderClass: "border-[#2e7d32]/20",
    hoverClass: "hover:border-[#2e7d32]/40 hover:bg-[#e8f5e9]/80",
    sample: "What schemes are available for my wheat crop?",
  },
  {
    id: "asha_worker",
    nameEn: "ASHA Worker",
    nameHi: "ASHA कार्यकर्ता",
    description: "Assistance with maternal health and triage.",
    icon: HeartPulse,
    colorClass: "text-[#c2185b]",
    bgClass: "bg-[#fce4ec]",
    borderClass: "border-[#c2185b]/20",
    hoverClass: "hover:border-[#c2185b]/40 hover:bg-[#fce4ec]/80",
    sample: "What are the emergency signs during early pregnancy?",
  },
  {
    id: "teacher",
    nameEn: "Teacher",
    nameHi: "शिक्षक",
    description: "Help with lesson planning and curriculum.",
    icon: BookOpen,
    colorClass: "text-[#1565c0]",
    bgClass: "bg-[#e3f2fd]",
    borderClass: "border-[#1565c0]/20",
    hoverClass: "hover:border-[#1565c0]/40 hover:bg-[#e3f2fd]/80",
    sample: "How can I explain fractions to 4th graders simply?",
  },
];

export default function Home() {
  const { data: stats } = useGetStatsOverview();

  return (
    <div className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 md:py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center mb-12"
      >
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground mb-4">
          Welcome to <span className="text-primary">SahayakAI</span>
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Your offline-first AI assistant for rural India. Choose your persona to get started with tailored assistance in Hindi or English.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        {PERSONAS.map((persona, index) => (
          <motion.div
            key={persona.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.1 }}
          >
            <Link href={`/chat/${persona.id}`}>
              <div
                className={`group flex flex-col h-full rounded-2xl border-2 ${persona.borderClass} ${persona.bgClass} p-6 transition-all duration-200 ${persona.hoverClass} cursor-pointer`}
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className={`p-3 rounded-xl bg-white/60 backdrop-blur-sm ${persona.colorClass}`}>
                    <persona.icon className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-foreground">{persona.nameEn}</h3>
                    <p className="text-sm font-medium text-muted-foreground">{persona.nameHi}</p>
                  </div>
                </div>
                <p className="text-muted-foreground mb-6 flex-1">
                  {persona.description}
                </p>
                <div className="bg-white/50 rounded-xl p-4 mb-6">
                  <p className="text-sm text-foreground italic">"{persona.sample}"</p>
                </div>
                <div className="mt-auto">
                  <div className={`w-full py-3 px-4 rounded-xl text-center font-bold bg-white/60 text-foreground transition-colors group-hover:bg-white`}>
                    Start Talking
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {stats && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="border rounded-2xl p-6 bg-card max-w-3xl mx-auto text-center"
        >
          <h2 className="text-lg font-semibold mb-4 text-muted-foreground">Community Impact</h2>
          <div className="flex flex-wrap justify-center gap-8 md:gap-16">
            <div>
              <p className="text-3xl font-bold text-foreground">{stats.totalConversations.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Conversations</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-foreground">{stats.totalMessages.toLocaleString()}</p>
              <p className="text-sm text-muted-foreground">Messages</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
