import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { BarChart } from "@/components/BarChart";
import { useGetWeeklyAnalytics, useGetMonthlyAnalytics } from "@workspace/api-client-react";
import { Feather } from "@expo/vector-icons";

type Period = "weekly" | "monthly";

function shortDay(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00Z");
  return ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][d.getUTCDay()]!;
}

function shortDate(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00Z");
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

export default function AnalyticsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>("weekly");
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { data: weekly } = useGetWeeklyAnalytics();
  const { data: monthly } = useGetMonthlyAnalytics();

  const data = period === "weekly" ? weekly : monthly;
  const days = data?.days ?? [];

  const calorieData = days.map((d) => ({
    label: period === "weekly" ? shortDay(d.date) : shortDate(d.date),
    value: d.calories,
  }));

  const proteinData = days.map((d) => ({
    label: period === "weekly" ? shortDay(d.date) : shortDate(d.date),
    value: d.protein,
  }));

  const carbsData = days.map((d) => ({
    label: period === "weekly" ? shortDay(d.date) : shortDate(d.date),
    value: d.carbs,
  }));

  const fatData = days.map((d) => ({
    label: period === "weekly" ? shortDay(d.date) : shortDate(d.date),
    value: d.fat,
  }));

  const avgCalories = data?.averageCalories ?? 0;
  const avgProtein = data?.averageProtein ?? 0;
  const avgCarbs = data?.averageCarbs ?? 0;
  const avgFat = data?.averageFat ?? 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPad + 100 }}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad + 16 }]}>
          <Text style={[styles.title, { color: colors.foreground }]}>Analytics</Text>
        </View>

        {/* Period toggle */}
        <View style={[styles.periodToggle, { backgroundColor: colors.card }]}>
          {(["weekly", "monthly"] as const).map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.periodBtn, period === p && { backgroundColor: colors.primary }]}
              onPress={() => setPeriod(p)}
              activeOpacity={0.8}
            >
              <Text style={[styles.periodBtnText, { color: period === p ? "#FFF" : colors.mutedForeground }]}>
                {p === "weekly" ? "7 Days" : "30 Days"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Average summary cards */}
        <View style={styles.summaryRow}>
          <SummaryCard label="Avg Calories" value={`${avgCalories}`} unit="kcal" color={colors.primary} />
          <SummaryCard label="Avg Protein" value={`${avgProtein}g`} unit="" color={colors.protein} />
        </View>
        <View style={styles.summaryRow}>
          <SummaryCard label="Avg Carbs" value={`${avgCarbs}g`} unit="" color={colors.carbs} />
          <SummaryCard label="Avg Fat" value={`${avgFat}g`} unit="" color={colors.fat} />
        </View>

        {/* Charts */}
        <ChartSection title="Calories" color={colors.primary} data={calorieData} period={period} />
        <ChartSection title="Protein" color={colors.protein} data={proteinData} period={period} />
        <ChartSection title="Carbs" color={colors.carbs} data={carbsData} period={period} />
        <ChartSection title="Fat" color={colors.fat} data={fatData} period={period} />
      </ScrollView>
    </View>
  );
}

function SummaryCard({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  const colors = useColors();
  return (
    <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
      <View style={[styles.summaryDot, { backgroundColor: color }]} />
      <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: colors.foreground }]}>{value} {unit}</Text>
    </View>
  );
}

function ChartSection({ title, color, data, period }: { title: string; color: string; data: { label: string; value: number }[]; period: Period }) {
  const colors = useColors();
  const visibleData = period === "monthly" ? data.slice(-14) : data;

  return (
    <View style={[styles.chartSection, { backgroundColor: colors.card }]}>
      <Text style={[styles.chartTitle, { color: colors.foreground }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <BarChart data={visibleData} height={100} barColor={color} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  periodToggle: {
    flexDirection: "row",
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  periodBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  summaryRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    gap: 6,
  },
  summaryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  summaryLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  summaryValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  chartSection: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },
  chartTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
