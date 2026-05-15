import { Router } from "express";
import { db } from "@workspace/db";
import { foodLogsTable, usersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth.js";
import { eq, and, gte, lte } from "drizzle-orm";

const router = Router();

function getDateRange(daysBack: number) {
  const dates: string[] = [];
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - i);
    dates.push(d.toISOString().split("T")[0]!);
  }
  return dates;
}

router.get("/analytics/daily", requireAuth, async (req, res) => {
  const dateStr = (req.query["date"] as string) ?? new Date().toISOString().split("T")[0];
  const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
  const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

  const [user] = await db
    .select({
      dailyCalorieGoal: usersTable.dailyCalorieGoal,
      dailyProteinGoal: usersTable.dailyProteinGoal,
      dailyCarbsGoal: usersTable.dailyCarbsGoal,
      dailyFatGoal: usersTable.dailyFatGoal,
    })
    .from(usersTable)
    .where(eq(usersTable.id, req.user!.userId))
    .limit(1);

  const logs = await db
    .select()
    .from(foodLogsTable)
    .where(
      and(
        eq(foodLogsTable.userId, req.user!.userId),
        gte(foodLogsTable.loggedAt, startOfDay),
        lte(foodLogsTable.loggedAt, endOfDay),
      ),
    );

  const totalCalories = logs.reduce((s, l) => s + l.calories, 0);
  const totalProtein = logs.reduce((s, l) => s + l.protein, 0);
  const totalCarbs = logs.reduce((s, l) => s + l.carbs, 0);
  const totalFat = logs.reduce((s, l) => s + l.fat, 0);

  res.json({
    date: dateStr,
    totalCalories,
    totalProtein: Math.round(totalProtein * 10) / 10,
    totalCarbs: Math.round(totalCarbs * 10) / 10,
    totalFat: Math.round(totalFat * 10) / 10,
    calorieGoal: user?.dailyCalorieGoal ?? 2000,
    proteinGoal: user?.dailyProteinGoal ?? 150,
    carbsGoal: user?.dailyCarbsGoal ?? 250,
    fatGoal: user?.dailyFatGoal ?? 65,
    logCount: logs.length,
  });
});

router.get("/analytics/weekly", requireAuth, async (req, res) => {
  const dates = getDateRange(7);
  const startDate = new Date(`${dates[0]}T00:00:00.000Z`);
  const endDate = new Date(`${dates[dates.length - 1]}T23:59:59.999Z`);

  const logs = await db
    .select()
    .from(foodLogsTable)
    .where(
      and(
        eq(foodLogsTable.userId, req.user!.userId),
        gte(foodLogsTable.loggedAt, startDate),
        lte(foodLogsTable.loggedAt, endDate),
      ),
    );

  const dayMap = new Map<string, { calories: number; protein: number; carbs: number; fat: number; logCount: number }>();
  for (const d of dates) {
    dayMap.set(d, { calories: 0, protein: 0, carbs: 0, fat: 0, logCount: 0 });
  }

  for (const log of logs) {
    const d = log.loggedAt.toISOString().split("T")[0]!;
    const entry = dayMap.get(d);
    if (entry) {
      entry.calories += log.calories;
      entry.protein += log.protein;
      entry.carbs += log.carbs;
      entry.fat += log.fat;
      entry.logCount += 1;
    }
  }

  const days = dates.map((d) => ({
    date: d,
    ...dayMap.get(d)!,
    protein: Math.round((dayMap.get(d)?.protein ?? 0) * 10) / 10,
    carbs: Math.round((dayMap.get(d)?.carbs ?? 0) * 10) / 10,
    fat: Math.round((dayMap.get(d)?.fat ?? 0) * 10) / 10,
  }));

  const activeDays = days.filter((d) => d.logCount > 0);
  const avg = (arr: number[]) => (arr.length === 0 ? 0 : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length));

  res.json({
    days,
    averageCalories: avg(activeDays.map((d) => d.calories)),
    averageProtein: Math.round(avg(activeDays.map((d) => d.protein)) * 10) / 10,
    averageCarbs: Math.round(avg(activeDays.map((d) => d.carbs)) * 10) / 10,
    averageFat: Math.round(avg(activeDays.map((d) => d.fat)) * 10) / 10,
  });
});

router.get("/analytics/monthly", requireAuth, async (req, res) => {
  const dates = getDateRange(30);
  const startDate = new Date(`${dates[0]}T00:00:00.000Z`);
  const endDate = new Date(`${dates[dates.length - 1]}T23:59:59.999Z`);

  const logs = await db
    .select()
    .from(foodLogsTable)
    .where(
      and(
        eq(foodLogsTable.userId, req.user!.userId),
        gte(foodLogsTable.loggedAt, startDate),
        lte(foodLogsTable.loggedAt, endDate),
      ),
    );

  const dayMap = new Map<string, { calories: number; protein: number; carbs: number; fat: number; logCount: number }>();
  for (const d of dates) {
    dayMap.set(d, { calories: 0, protein: 0, carbs: 0, fat: 0, logCount: 0 });
  }

  for (const log of logs) {
    const d = log.loggedAt.toISOString().split("T")[0]!;
    const entry = dayMap.get(d);
    if (entry) {
      entry.calories += log.calories;
      entry.protein += log.protein;
      entry.carbs += log.carbs;
      entry.fat += log.fat;
      entry.logCount += 1;
    }
  }

  const days = dates.map((d) => ({
    date: d,
    ...dayMap.get(d)!,
    protein: Math.round((dayMap.get(d)?.protein ?? 0) * 10) / 10,
    carbs: Math.round((dayMap.get(d)?.carbs ?? 0) * 10) / 10,
    fat: Math.round((dayMap.get(d)?.fat ?? 0) * 10) / 10,
  }));

  const activeDays = days.filter((d) => d.logCount > 0);
  const avg = (arr: number[]) => (arr.length === 0 ? 0 : Math.round(arr.reduce((a, b) => a + b, 0) / arr.length));

  res.json({
    days,
    averageCalories: avg(activeDays.map((d) => d.calories)),
    averageProtein: Math.round(avg(activeDays.map((d) => d.protein)) * 10) / 10,
    averageCarbs: Math.round(avg(activeDays.map((d) => d.carbs)) * 10) / 10,
    averageFat: Math.round(avg(activeDays.map((d) => d.fat)) * 10) / 10,
    totalLogs: logs.length,
  });
});

export default router;
