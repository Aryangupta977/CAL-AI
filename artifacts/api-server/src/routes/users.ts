import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth.js";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/users/me", requireAuth, async (req, res) => {
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.userId))
    .limit(1);

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    dailyCalorieGoal: user.dailyCalorieGoal,
    dailyProteinGoal: user.dailyProteinGoal,
    dailyCarbsGoal: user.dailyCarbsGoal,
    dailyFatGoal: user.dailyFatGoal,
    createdAt: user.createdAt.toISOString(),
  });
});

router.put("/users/me", requireAuth, async (req, res) => {
  const { name, dailyCalorieGoal, dailyProteinGoal, dailyCarbsGoal, dailyFatGoal } = req.body as {
    name?: string;
    dailyCalorieGoal?: number;
    dailyProteinGoal?: number;
    dailyCarbsGoal?: number;
    dailyFatGoal?: number;
  };

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (dailyCalorieGoal !== undefined) updates.dailyCalorieGoal = dailyCalorieGoal;
  if (dailyProteinGoal !== undefined) updates.dailyProteinGoal = dailyProteinGoal;
  if (dailyCarbsGoal !== undefined) updates.dailyCarbsGoal = dailyCarbsGoal;
  if (dailyFatGoal !== undefined) updates.dailyFatGoal = dailyFatGoal;

  const [user] = await db
    .update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, req.user!.userId))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    id: user.id,
    email: user.email,
    name: user.name,
    dailyCalorieGoal: user.dailyCalorieGoal,
    dailyProteinGoal: user.dailyProteinGoal,
    dailyCarbsGoal: user.dailyCarbsGoal,
    dailyFatGoal: user.dailyFatGoal,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
