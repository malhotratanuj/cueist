import { Router } from "express";
import { db } from "@workspace/db";
import { conceptLevelsTable, mcqsTable, conceptsTable, branchesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import OpenAI from "openai";

const router = Router();

function getOpenAI(): OpenAI {
  return new OpenAI({
    apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  });
}

router.post("/admin/generate", async (req, res) => {
  const { conceptId, levelNumber } = req.body as { conceptId: number; levelNumber: number };

  if (!conceptId || !levelNumber) {
    res.status(400).json({ error: "conceptId and levelNumber are required" });
    return;
  }

  const [concept] = await db.select({ concept: conceptsTable, branch: branchesTable })
    .from(conceptsTable)
    .innerJoin(branchesTable, eq(conceptsTable.branchId, branchesTable.id))
    .where(eq(conceptsTable.id, conceptId));

  if (!concept) {
    res.status(404).json({ error: "Concept not found" });
    return;
  }

  const openai = getOpenAI();

  const prompt = `You are an expert PM educator. Generate educational content for the following PM concept:

Concept: "${concept.concept.name}"
Branch: "${concept.branch.name}"
Level: ${levelNumber} ${levelNumber === 1 ? "(ELI5 - Beginner level, simple analogies)" : "(Advanced - deeper dive, technical details)"}

Produce a JSON object with this exact structure:
{
  "card": {
    "analogy": "A simple relatable analogy explaining the concept (2-3 sentences)",
    "bridge": "Bridge from the analogy to the real PM world (1-2 sentences)",
    "formalDefinition": "Formal PM definition (1-2 sentences)",
    "productExample": "Real product example using WhatsApp or a similar popular app (2-3 sentences)"
  },
  "mcqs": [
    {
      "question": "MCQ question text",
      "optionA": "First option",
      "optionB": "Second option", 
      "optionC": "Third option",
      "optionD": "Fourth option",
      "correctOption": "a|b|c|d",
      "explanation": "Why this answer is correct (1-2 sentences)"
    },
    {
      "question": "Second MCQ question",
      "optionA": "...",
      "optionB": "...",
      "optionC": "...",
      "optionD": "...",
      "correctOption": "a|b|c|d",
      "explanation": "..."
    }
  ]
}

Return only the JSON object, no markdown.`;

  let generated: { card: { analogy: string; bridge: string; formalDefinition: string; productExample: string }; mcqs: Array<{ question: string; optionA: string; optionB: string; optionC: string; optionD: string; correctOption: string; explanation: string }> };

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("No content in response");
    generated = JSON.parse(content);
  } catch (err) {
    const error = err as Error;
    res.status(500).json({ error: `AI generation failed: ${error.message}` });
    return;
  }

  const [conceptLevel] = await db.insert(conceptLevelsTable).values({
    conceptId,
    levelNumber,
    analogy: generated.card.analogy,
    bridge: generated.card.bridge,
    formalDefinition: generated.card.formalDefinition,
    productExample: generated.card.productExample,
    isNewAtThisLevel: levelNumber === 1,
    pointsReward: 10,
    reviewStatus: "pending_review",
    generatedAt: new Date(),
  }).returning();

  const mcqs = await db.insert(mcqsTable).values(
    generated.mcqs.map((mcq, idx) => ({
      conceptLevelId: conceptLevel.id,
      question: mcq.question,
      optionA: mcq.optionA,
      optionB: mcq.optionB,
      optionC: mcq.optionC,
      optionD: mcq.optionD,
      correctOption: mcq.correctOption as "a" | "b" | "c" | "d",
      explanation: mcq.explanation,
      pointsReward: 5,
      displayOrder: idx,
      reviewStatus: "pending_review" as const,
    }))
  ).returning();

  res.json({
    conceptLevelId: conceptLevel.id,
    conceptLevel,
    mcqs,
  });
});

export default router;
