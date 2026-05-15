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
  const proteinLeft = proteinGoal - totalProtein;
  const carbsLeft = carbsGoal - totalCarbs;
  const fatLeft = fatGoal - totalFat;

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
          deleteMutate({ id }, { onSuccess: () => { refetchLogs(); refetchAnalytics(); } });
        },
      },
    ]);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: bottomPad + 100 }}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad + 16 }]}>
          <View style={styles.headerLeft}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary }]}>
              <Feather name="zap" size={16} color="#FFF" />
            </View>
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>Cal AI</Text>
          </View>
          <View style={styles.headerRight}>
            <View style={[styles.streakBadge, { backgroundColor: colors.card }]}>
              <Feather name="zap" size={14} color={colors.primary} />
              <Text style={[styles.streakText, { color: colors.foreground }]}>
                {analytics?.logCount ?? 0}
              </Text>
            </View>
          </View>
        </View>

        {/* Date Toggle */}
        <View style={styles.dateToggle}>
          {["today", "yesterday"].map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDate(d as "today" | "yesterday")}
            >
              <Text
                style={[
                  styles.dateTab,
                  { color: selectedDate === d ? colors.foreground : colors.mutedForeground },
                ]}
              >
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Calorie Card */}
        <View style={[styles.calorieCard, { backgroundColor: colors.card }]}>
          <View style={styles.calorieLeft}>
            <Text style={[styles.calorieNumber, { color: colors.foreground }]}>
              {Math.max(caloriesLeft, 0)}
            </Text>
            <Text style={[styles.calorieLabel, { color: colors.mutedForeground }]}>
              {caloriesLeft < 0 ? "Calories over" : "Calories left"}
            </Text>
          </View>
          <DonutChart
            progress={totalCalories / calorieGoal}
            size={90}
            strokeWidth={10}
            color={caloriesLeft < 0 ? colors.destructive : colors.primary}
            backgroundColor={colors.border}
          >
            <Feather name="zap" size={20} color={colors.primary} />
          </DonutChart>
        </View>

        {/* Macros Row */}
        <View style={styles.macrosRow}>
          <MacroCard
            label="Protein"
            value={Math.round(totalProtein)}
            goal={proteinGoal}
            left={Math.round(proteinLeft)}
            unit="g"
            color={colors.protein}
            overLabel="over"
          />
          <MacroCard
            label="Carbs"
            value={Math.round(totalCarbs)}
            goal={carbsGoal}
            left={Math.round(carbsLeft)}
            unit="g"
            color={colors.carbs}
            overLabel="left"
          />
          <MacroCard
            label="Fat"
            value={Math.round(totalFat)}
            goal={fatGoal}
            left={Math.round(fatLeft)}
            unit="g"
            color={colors.fat}
            overLabel="left"
          />
        </View>

        {/* Recent Logs */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            {selectedDate === "today" ? "Today's meals" : "Yesterday's meals"}
          </Text>
          {!foodLogs || foodLogs.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <Feather name="camera" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                No meals logged yet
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
                loggedAt={typeof log.loggedAt === "string" ? log.loggedAt : log.loggedAt.toISOString()}
                onDelete={handleDelete}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* FAB */}
      {selectedDate === "today" && (
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: colors.primary }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/scan");
          }}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={28} color="#FFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

function MacroCard({
  label,
  value,
  goal,
  left,
  unit,
  color,
  overLabel,
}: {
  label: string;
  value: number;
  goal: number;
  left: number;
  unit: string;
  color: string;
  overLabel: string;
}) {
  const colors = useColors();
  const progress = goal > 0 ? value / goal : 0;
  const isOver = left < 0;

  return (
    <View style={[styles.macroCard, { backgroundColor: colors.card }]}>
      <Text style={[styles.macroValue, { color: colors.foreground }]}>
        {Math.abs(left)}{unit}
      </Text>
      <Text style={[styles.macroSubLabel, { color: colors.mutedForeground }]}>
        {isOver ? label + " over" : label + " left"}
      </Text>
      <View style={styles.macroChartContainer}>
        <DonutChart
          progress={progress}
          size={52}
          strokeWidth={6}
          color={isOver ? colors.destructive : color}
          backgroundColor={colors.border}
        >
          <Feather name="zap" size={10} color={color} />
        </DonutChart>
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
    paddingBottom: 16,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  headerRight: { flexDirection: "row", gap: 10 },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  streakText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  dateToggle: {
    flexDirection: "row",
    paddingHorizontal: 20,
    gap: 20,
    marginBottom: 16,
  },
  dateTab: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  calorieCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  calorieLeft: { gap: 4 },
  calorieNumber: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    letterSpacing: -2,
  },
  calorieLabel: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  macrosRow: {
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
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  macroSubLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  macroChartContainer: {
    marginTop: 8,
  },
  section: {
    paddingHorizontal: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 4,
  },
  emptyState: {
    borderRadius: 20,
    padding: 40,
    alignItems: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  emptySubtext: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 100,
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#FF6B00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
});
