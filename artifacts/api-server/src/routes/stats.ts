import { Router } from "express";
import { db } from "@workspace/db";
import { conversationsTable, messagesTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/stats/overview", async (req, res) => {
  try {
    const [totalConvRow] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(conversationsTable);

    const [totalMsgRow] = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(messagesTable);

    const personaRows = await db
      .select({
        persona: conversationsTable.persona,
        count: sql<number>`COUNT(*)::int`,
      })
      .from(conversationsTable)
      .groupBy(conversationsTable.persona);

    const byPersona = { farmer: 0, asha_worker: 0, teacher: 0 };
    for (const row of personaRows) {
      const p = row.persona as keyof typeof byPersona;
      if (p in byPersona) byPersona[p] = row.count;
    }

    return res.json({
      totalConversations: totalConvRow?.count ?? 0,
      totalMessages: totalMsgRow?.count ?? 0,
      byPersona,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get stats overview");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
