import { motion } from "framer-motion";
import { ShieldCheck, WifiOff, Globe, HeartHandshake } from "lucide-react";

export default function About() {
  return (
    <div className="flex-1 w-full max-w-4xl mx-auto px-4 py-8 md:py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-16"
      >
        <h1 className="text-4xl md:text-5xl font-extrabold text-foreground mb-4">About SahayakAI</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Bridging the digital divide in rural India with an offline-first AI assistant designed for community lifelines.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-8 mb-16">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-primary/10 rounded-3xl p-8 border border-primary/20"
        >
          <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center text-primary-foreground mb-6">
            <WifiOff className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-4">Built for Zero Connectivity</h2>
          <p className="text-muted-foreground leading-relaxed">
            700 million Indians lack reliable internet. SahayakAI uses local on-device models (via WebLLM) to ensure farmers, health workers, and teachers have access to critical knowledge even when the network drops.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-secondary rounded-3xl p-8 border border-secondary-border"
        >
          <div className="w-12 h-12 bg-secondary-foreground rounded-2xl flex items-center justify-center text-secondary mb-6">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-4">Private & Secure</h2>
          <p className="text-muted-foreground leading-relaxed">
            By running inferences locally on the device, sensitive health queries and personal agricultural data never leave the user's phone, ensuring complete privacy by design.
          </p>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-card rounded-3xl p-8 md:p-12 border shadow-sm mb-16 text-center"
      >
        <HeartHandshake className="w-12 h-12 text-primary mx-auto mb-6" />
        <h2 className="text-3xl font-bold text-foreground mb-6">Tailored for Bharat</h2>
        <div className="grid md:grid-cols-3 gap-8 text-left mt-8">
          <div>
            <h3 className="font-bold text-foreground text-lg mb-2">Language Native</h3>
            <p className="text-sm text-muted-foreground">Speaks Hindi naturally, with support for voice dictation to overcome literacy barriers.</p>
          </div>
          <div>
            <h3 className="font-bold text-foreground text-lg mb-2">Context Aware</h3>
            <p className="text-sm text-muted-foreground">Personas are pre-prompted with deep context about Indian government schemes, local crops, and rural health guidelines.</p>
          </div>
          <div>
            <h3 className="font-bold text-foreground text-lg mb-2">Accessible UI</h3>
            <p className="text-sm text-muted-foreground">Large touch targets, clear contrast, and minimal clutter designed for entry-level smartphones.</p>
          </div>
        </div>
      </motion.div>
      
      <div className="text-center text-sm text-muted-foreground">
        <Globe className="w-4 h-4 inline-block mr-2" />
        SahayakAI
      </div>
    </div>
  );
}
