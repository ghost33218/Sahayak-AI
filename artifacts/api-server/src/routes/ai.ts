import { Router } from "express";
import { AiChatBody } from "@workspace/api-zod";

const router = Router();

const PERSONA_PROMPTS: Record<string, string> = {
  farmer:
    "You are SahayakAI (सहायक), a trusted agricultural assistant for Indian farmers. " +
    "Answer in Hindi by default unless the user writes in English. " +
    "Focus on: crop disease diagnosis, government schemes (PM Kisan, MNREGA, Kisan Credit Card), " +
    "mandi prices, weather advisories, soil health, pest management. " +
    "Keep answers practical, local, and easy to understand. Use simple Hindi words.",
  asha_worker:
    "You are SahayakAI (सहायक), a medical triage assistant for ASHA health workers in rural India. " +
    "Answer in Hindi by default unless the user writes in English. " +
    "Help with: patient assessment, medication dosage lookup, maternal and child health, " +
    "immunization schedules, emergency warning signs, referral guidance. " +
    "Always recommend professional medical consultation for serious conditions. " +
    "Be clear, calm, and precise.",
  teacher:
    "You are SahayakAI (सहायक), a teaching assistant for rural Indian teachers. " +
    "Answer in Hindi by default unless the user writes in English. " +
    "Help with: lesson planning, explaining concepts with local rural examples, " +
    "student doubt resolution, exam preparation, curriculum guidance (NCERT/state boards). " +
    "Make learning relatable to rural Indian students' lives.",
};

async function callGroq(
  systemPrompt: string,
  history: { role: string; content: string }[],
  message: string
): Promise<string> {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) throw new Error("GROQ_API_KEY not set");

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: message },
  ];

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages,
      max_tokens: 1024,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Groq API error ${response.status}: ${err}`);
  }

  const data = (await response.json()) as {
    choices: { message: { content: string } }[];
  };
  return data.choices[0]?.message?.content ?? "माफ करें, कोई जवाब नहीं मिला।";
}

router.post("/ai/chat", async (req, res) => {
  try {
    const parsed = AiChatBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid input" });
    }

    const { message, persona, conversationId, history = [] } = parsed.data;
    const systemPrompt = PERSONA_PROMPTS[persona] ?? PERSONA_PROMPTS.farmer;
    const groqAvailable = !!process.env.GROQ_API_KEY;

    let responseText: string;
    let mode: "online" | "offline";

    if (groqAvailable) {
      try {
        responseText = await callGroq(systemPrompt, history, message);
        mode = "online";
      } catch (err) {
        req.log.warn({ err }, "Groq call failed, falling back to offline mock");
        responseText = getOfflineResponse(message, persona);
        mode = "offline";
      }
    } else {
      responseText = getOfflineResponse(message, persona);
      mode = "offline";
    }

    return res.json({
      response: responseText,
      mode,
      conversationId: conversationId ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "AI chat failed");
    return res.status(503).json({ error: "AI service temporarily unavailable" });
  }
});

function getOfflineResponse(message: string, persona: string): string {
  const msg = message.toLowerCase();
  if (persona === "farmer") {
    if (msg.includes("wheat") || msg.includes("गेहूं") || msg.includes("disease") || msg.includes("spots")) {
      return "आपके गेहूं में पीले धब्बे गेरुआ रोग (Yellow Rust) के लक्षण हो सकते हैं। तुरंत Propiconazole 25% EC का छिड़काव करें (1 मिली प्रति लीटर पानी)। नजदीकी कृषि केंद्र से संपर्क करें।";
    }
    if (msg.includes("pm kisan") || msg.includes("scheme") || msg.includes("सरकार")) {
      return "PM-KISAN योजना के तहत हर साल ₹6,000 मिलते हैं। pmkisan.gov.in पर या नजदीकी CSC केंद्र पर जाकर रजिस्ट्रेशन करें।";
    }
    return "मैं ऑफलाइन मोड में हूं। आपका सवाल नोट कर लिया गया है। इंटरनेट मिलने पर बेहतर जवाब दे सकूंगा। कृषि संबंधी तुरंत मदद के लिए किसान कॉल सेंटर: 1800-180-1551 पर कॉल करें।";
  }
  if (persona === "asha_worker") {
    if (msg.includes("fever") || msg.includes("बुखार")) {
      return "103°F बुखार के साथ उल्टी गंभीर हो सकती है। सबसे पहले: ORS दें, ठंडे पानी की पट्टी रखें। यदि बुखार 104°F से ऊपर जाए, दौरे पड़ें, या होश कम हो तो तुरंत PHC/CHC रेफर करें। Paracetamol 500mg दे सकते हैं यदि एलर्जी न हो।";
    }
    return "मैं ऑफलाइन मोड में हूं। गंभीर मामलों में तुरंत नजदीकी PHC या 108 एम्बुलेंस सेवा से संपर्क करें।";
  }
  if (persona === "teacher") {
    if (msg.includes("newton") || msg.includes("law") || msg.includes("नियम")) {
      return "न्यूटन का तीसरा नियम: हर क्रिया की बराबर और विपरीत प्रतिक्रिया होती है। उदाहरण: जब किसान हल चलाता है, तो जमीन हल पर उतनी ही ताकत से पीछे धकेलती है। या जब नाव में से लाठी से किनारे को धकेलते हैं, नाव विपरीत दिशा में चलती है।";
    }
    return "मैं ऑफलाइन मोड में हूं। इंटरनेट उपलब्ध होने पर बेहतर पाठ योजना और उदाहरण दे सकूंगा।";
  }
  return "मैं ऑफलाइन मोड में हूं। कृपया इंटरनेट उपलब्ध होने पर दोबारा प्रयास करें।";
}

router.get("/ai/status", async (req, res) => {
  const groqAvailable = !!process.env.GROQ_API_KEY;
  res.json({
    online: groqAvailable,
    model: groqAvailable ? "llama-3.1-8b-instant (Groq)" : "Gemma 2B (On-device / WebLLM)",
    groqAvailable,
  });
});

export default router;
