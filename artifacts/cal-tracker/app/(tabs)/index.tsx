import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { DonutChart } from "@/components/DonutChart";
import { FoodLogItem } from "@/components/FoodLogItem";
import {
  useGetFoodLogs,
  useGetDailyAnalytics,
  useDeleteFoodLog,
} from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";

function todayStr() {
  return new Date().toISOString().split("T")[0]!;
}
function yesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0]!;
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<"today" | "yesterday">("today");
  const [refreshing, setRefreshing] = useState(false);

  const dateStr = selectedDate === "today" ? todayStr() : yesterdayStr();
  const { data: analytics, refetch: refetchAnalytics } = useGetDailyAnalytics({ date: dateStr });
  const { data: foodLogs, refetch: refetchLogs } = useGetFoodLogs({ date: dateStr });
  const { mutate: deleteMutate } = useDeleteFoodLog();

  const calorieGoal = analytics?.calorieGoal ?? user?.dailyCalorieGoal ?? 2000;
  const totalCalories = analytics?.totalCalories ?? 0;
  const totalProtein = analytics?.totalProtein ?? 0;
  const totalCarbs = analytics?.totalCarbs ?? 0;
  const totalFat = analytics?.totalFat ?? 0;
  const proteinGoal = analytics?.proteinGoal ?? user?.dailyProteinGoal ?? 150;
  const carbsGoal = analytics?.carbsGoal ?? user?.dailyCarbsGoal ?? 250;
  const fatGoal = analytics?.fatGoal ?? user?.dailyFatGoal ?? 65;

  const caloriesLeft = calorieGoal - totalCalories;
  const calorieProgress = Math.min(totalCalories / calorieGoal, 1);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchAnalytics(), refetchLogs()]);
    setRefreshing(false);
  }, [refetchAnalytics, refetchLogs]);

  const handleDelete = (id: number) => {
    Alert.alert("Delete Entry", "Remove this food log?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          deleteMutate(
            { id },
            {
              onSuccess: () => {
                refetchLogs();
                refetchAnalytics();
              },
            },
          );
        },
      },
    ]);
  };

  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={{ paddingBottom: bottomPad + 110 }}
      >
        {/* ── Header ── */}
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <Text style={[styles.appName, { color: colors.foreground }]}>Cal AI</Text>
          <View style={[styles.fireBadge, { backgroundColor: colors.primary }]}>
            <Feather name="zap" size={13} color="#FFF" />
            <Text style={styles.fireBadgeText}>{analytics?.logCount ?? 0}</Text>
          </View>
        </View>

        {/* ── Date toggle ── */}
        <View style={styles.dateRow}>
          {(["today", "yesterday"] as const).map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDate(d)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.dateTab,
                  {
                    color:
                      selectedDate === d
                        ? colors.foreground
                        : colors.mutedForeground,
                    fontFamily:
                      selectedDate === d ? "Inter_700Bold" : "Inter_400Regular",
                  },
                ]}
              >
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Calorie card ── */}
        <View style={[styles.calorieCard, { backgroundColor: colors.card }]}>
          <View style={styles.calorieLeft}>
            <Text style={[styles.calorieNum, { color: colors.foreground }]}>
              {Math.max(caloriesLeft, 0).toLocaleString()}
            </Text>
            <Text style={[styles.calorieLabel, { color: colors.mutedForeground }]}>
              {caloriesLeft < 0 ? "Calories over goal" : "Calories left"}
            </Text>
          </View>
          <DonutChart
            progress={calorieProgress}
            size={96}
            strokeWidth={10}
            color={caloriesLeft < 0 ? colors.destructive : colors.primary}
            backgroundColor="#2C2C2E"
          >
            <Feather
              name="zap"
              size={22}
              color={caloriesLeft < 0 ? colors.destructive : colors.primary}
            />
          </DonutChart>
        </View>

        {/* ── Macro cards ── */}
        <View style={styles.macroRow}>
          <MacroCard
            label="Protein left"
            value={Math.round(Math.max(proteinGoal - totalProtein, 0))}
            goal={proteinGoal}
            consumed={totalProtein}
            unit="g"
            color={colors.protein}
            iconName="zap"
          />
          <MacroCard
            label="Carbs left"
            value={Math.round(Math.max(carbsGoal - totalCarbs, 0))}
            goal={carbsGoal}
            consumed={totalCarbs}
            unit="g"
            color={colors.carbs}
            iconName="sun"
          />
          <MacroCard
            label="Fats left"
            value={Math.round(Math.max(fatGoal - totalFat, 0))}
            goal={fatGoal}
            consumed={totalFat}
            unit="g"
            color={colors.fat}
            iconName="droplet"
          />
        </View>

        {/* ── Recent logs ── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Recently uploaded
          </Text>
          {!foodLogs || foodLogs.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card }]}>
              <Feather name="camera" size={36} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                No meals yet
              </Text>
              <Text style={[styles.emptySubtext, { color: colors.mutedForeground }]}>
                Tap + to scan your first meal
              </Text>
            </View>
          ) : (
            foodLogs.map((log) => (
              <FoodLogItem
                key={log.id}
                id={log.id}
                imageData={log.imageData ?? null}
                foodName={log.foodName}
                calories={log.calories}
                protein={log.protein}
                carbs={log.carbs}
                fat={log.fat}
                healthScore={log.healthScore}
                loggedAt={
                  typeof log.loggedAt === "string"
                    ? log.loggedAt
                    : (log.loggedAt as Date).toISOString()
                }
                onDelete={handleDelete}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* ── FAB ── */}
      {selectedDate === "today" && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary, bottom: bottomPad + 80 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/scan");
          }}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={30} color="#FFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

function MacroCard({
  label,
  value,
  goal,
  consumed,
  unit,
  color,
  iconName,
}: {
  label: string;
  value: number;
  goal: number;
  consumed: number;
  unit: string;
  color: string;
  iconName: "zap" | "sun" | "droplet";
}) {
  const colors = useColors();
  const isOver = consumed > goal;

  return (
    <View style={[styles.macroCard, { backgroundColor: colors.card }]}>
      <Text style={[styles.macroValue, { color: colors.foreground }]}>
        {value}
        {unit}
      </Text>
      <Text style={[styles.macroLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={[styles.macroIconBg, { backgroundColor: isOver ? "#FF453A22" : `${color}22` }]}>
        <Feather name={iconName} size={16} color={isOver ? colors.destructive : color} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  appName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  fireBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  fireBadgeText: {
    color: "#FFF",
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },

  dateRow: {
    flexDirection: "row",
    gap: 20,
    paddingHorizontal: 20,
    marginBottom: 14,
  },
  dateTab: {
    fontSize: 17,
  },

  calorieCard: {
    marginHorizontal: 16,
    borderRadius: 22,
    padding: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  calorieLeft: { gap: 6 },
  calorieNum: {
    fontSize: 52,
    fontFamily: "Inter_700Bold",
    letterSpacing: -2.5,
    lineHeight: 56,
  },
  calorieLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },

  macroRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 28,
  },
  macroCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  macroValue: {
    fontSize: 19,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  macroLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  macroIconBg: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 6,
  },

  section: {
    paddingHorizontal: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 4,
  },
  emptyCard: {
    borderRadius: 22,
    padding: 44,
    alignItems: "center",
    gap: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  emptySubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },

  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#FF6B00",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 10,
  },
});
