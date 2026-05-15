import { Router } from "express";
import { db } from "@workspace/db";
import { foodLogsTable, usersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth.js";
import { openai } from "@workspace/integrations-openai-ai-server";
import { eq, and, gte, lte, desc } from "drizzle-orm";

const router = Router();

// Analyze food image using OpenAI Vision
router.post("/food-logs/analyze", requireAuth, async (req, res) => {
  const { imageBase64 } = req.body as { imageBase64?: string };
  if (!imageBase64 || typeof imageBase64 !== "string") {
    res.status(400).json({ error: "imageBase64 is required" });
    return;
  }

  const response = await openai.chat.completions.create({
    model: "gpt-5.4",
    max_completion_tokens: 1024,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: imageBase64 },
          },
          {
            type: "text",
            text: `You are a nutrition expert. Analyze this food image and provide accurate nutritional estimates.

Return ONLY a valid JSON object with these exact fields:
{
  "foodName": "descriptive name of the food/dish",
  "calories": <integer total calories>,
  "protein": <number grams of protein>,
  "carbs": <number grams of carbohydrates>,
  "fat": <number grams of fat>,
  "healthScore": <number 1-10, where 10 is healthiest>,
  "ingredients": ["ingredient1", "ingredient2", ...]
}

Be accurate based on portion sizes visible. Return only the JSON, no markdown.`,
          },
        ],
      },
    ],
  });

  const content = response.choices[0]?.message?.content ?? "";
  let analysis: {
    foodName: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    healthScore: number;
    ingredients: string[];
  };

  try {
    const cleaned = content.replace(/```json\n?|```\n?/g, "").trim();
    analysis = JSON.parse(cleaned);
  } catch {
    res.status(500).json({ error: "Failed to parse nutrition analysis" });
    return;
  }

  res.json(analysis);
});

// Get food logs for a date
router.get("/food-logs", requireAuth, async (req, res) => {
  const dateStr = (req.query["date"] as string) ?? new Date().toISOString().split("T")[0];
  const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

  const logs = await db
    .select()
    .from(foodLogsTable)
    .where(
      and(
        eq(foodLogsTable.userId, req.user!.userId),
        gte(foodLogsTable.loggedAt, startOfDay),
        lte(foodLogsTable.loggedAt, endOfDay),
      ),
    )
    .orderBy(desc(foodLogsTable.loggedAt));

  res.json(
    logs.map((log) => ({
      id: log.id,
      userId: log.userId,
      imageData: log.imageData ?? null,
      foodName: log.foodName,
      calories: log.calories,
      protein: log.protein,
      carbs: log.carbs,
      fat: log.fat,
      healthScore: log.healthScore,
      ingredients: (log.ingredients as string[]) ?? [],
      loggedAt: log.loggedAt.toISOString(),
      createdAt: log.createdAt.toISOString(),
    })),
  );
});

// Create food log
router.post("/food-logs", requireAuth, async (req, res) => {
  const { imageData, foodName, calories, protein, carbs, fat, healthScore, ingredients, loggedAt } =
    req.body as {
      imageData?: string;
      foodName: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      healthScore: number;
      ingredients: string[];
      loggedAt?: string;
    };

  if (!foodName || calories === undefined || protein === undefined || carbs === undefined || fat === undefined) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const [log] = await db
    .insert(foodLogsTable)
    .values({
      userId: req.user!.userId,
      imageData: imageData ?? null,
      foodName,
      calories,
      protein,
      carbs,
      fat,
      healthScore: healthScore ?? 5,
      ingredients: ingredients ?? [],
      loggedAt: loggedAt ? new Date(loggedAt) : new Date(),
    })
    .returning();

  if (!log) {
    res.status(500).json({ error: "Failed to create food log" });
    return;
  }

  res.status(201).json({
    id: log.id,
    userId: log.userId,
    imageData: log.imageData ?? null,
    foodName: log.foodName,
    calories: log.calories,
    protein: log.protein,
    carbs: log.carbs,
    fat: log.fat,
    healthScore: log.healthScore,
    ingredients: (log.ingredients as string[]) ?? [],
    loggedAt: log.loggedAt.toISOString(),
    createdAt: log.createdAt.toISOString(),
  });
});

// Delete food log
router.delete("/food-logs/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] ?? "", 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [log] = await db
    .select({ id: foodLogsTable.id, userId: foodLogsTable.userId })
    .from(foodLogsTable)
    .where(and(eq(foodLogsTable.id, id), eq(foodLogsTable.userId, req.user!.userId)))
    .limit(1);

  if (!log) {
    res.status(404).json({ error: "Food log not found" });
    return;
  }

  await db.delete(foodLogsTable).where(eq(foodLogsTable.id, id));
  res.json({ success: true });
});

export default router;
