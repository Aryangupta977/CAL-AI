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
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useGetWeeklyAnalytics, useGetMonthlyAnalytics } from "@workspace/api-client-react";
import Svg, { Rect, G, Line, Text as SvgText } from "react-native-svg";

type Period = "weekly" | "monthly";

function shortDay(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00Z");
  return ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][d.getUTCDay()]!;
}
function shortDate(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00Z");
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

interface BarItem {
  label: string;
  value: number;
}

function MiniBarChart({
  data,
  color,
  height = 110,
}: {
  data: BarItem[];
  color: string;
  height?: number;
}) {
  const barW = 16;
  const gap = 8;
  const chartH = height - 24;
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const totalW = data.length * (barW + gap);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Svg width={Math.max(totalW, 10)} height={height}>
        <G>
          {data.map((item, i) => {
            const barH = Math.max((item.value / maxVal) * chartH, item.value > 0 ? 4 : 0);
            const x = i * (barW + gap);
            const y = chartH - barH;
            return (
              <G key={i}>
                <Rect
                  x={x}
                  y={y}
                  width={barW}
                  height={Math.max(barH, 0)}
                  rx={5}
                  fill={item.value === 0 ? "#2C2C2E" : color}
                  opacity={item.value === 0 ? 0.4 : 1}
                />
                <SvgText
                  x={x + barW / 2}
                  y={height - 2}
                  textAnchor="middle"
                  fontSize={9}
                  fill="#8E8E93"
                  fontFamily="Inter_400Regular"
                >
                  {item.label}
                </SvgText>
              </G>
            );
          })}
        </G>
      </Svg>
    </ScrollView>
  );
}

export default function AnalyticsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [period, setPeriod] = useState<Period>("weekly");
  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { data: weekly } = useGetWeeklyAnalytics();
  const { data: monthly } = useGetMonthlyAnalytics();

  const data = period === "weekly" ? weekly : monthly;
  const days = data?.days ?? [];
  const visible = period === "monthly" ? days.slice(-14) : days;

  const makeData = (key: "calories" | "protein" | "carbs" | "fat"): BarItem[] =>
    visible.map((d) => ({
      label: period === "weekly" ? shortDay(d.date) : shortDate(d.date),
      value: d[key],
    }));

  const avgCalories = data?.averageCalories ?? 0;
  const avgProtein = data?.averageProtein ?? 0;
  const avgCarbs = data?.averageCarbs ?? 0;
  const avgFat = data?.averageFat ?? 0;

  const CHARTS = [
    { label: "Calories", color: colors.primary, key: "calories" as const },
    { label: "Protein", color: colors.protein, key: "protein" as const },
    { label: "Carbs", color: colors.carbs, key: "carbs" as const },
    { label: "Fat", color: colors.fat, key: "fat" as const },
  ];

  const AVG_STATS = [
    { label: "Avg Calories", value: `${avgCalories}`, unit: "kcal", color: colors.primary },
    { label: "Avg Protein", value: `${avgProtein}g`, unit: "", color: colors.protein },
    { label: "Avg Carbs", value: `${avgCarbs}g`, unit: "", color: colors.carbs },
    { label: "Avg Fat", value: `${avgFat}g`, unit: "", color: colors.fat },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPad + 100 }}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <Text style={[styles.title, { color: colors.foreground }]}>Analytics</Text>
        </View>

        {/* Period toggle */}
        <View style={[styles.toggle, { backgroundColor: colors.card }]}>
          {(["weekly", "monthly"] as const).map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.toggleBtn, period === p && { backgroundColor: colors.primary }]}
              onPress={() => setPeriod(p)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.toggleBtnText,
                  { color: period === p ? "#FFF" : colors.mutedForeground },
                ]}
              >
                {p === "weekly" ? "7 Days" : "30 Days"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Avg stat grid */}
        <View style={styles.statGrid}>
          {AVG_STATS.map((s) => (
            <View key={s.label} style={[styles.statCard, { backgroundColor: colors.card }]}>
              <View style={[styles.statDot, { backgroundColor: s.color }]} />
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              <Text style={[styles.statValue, { color: colors.foreground }]}>
                {s.value}
                {s.unit && (
                  <Text style={{ color: colors.mutedForeground, fontSize: 12 }}> {s.unit}</Text>
                )}
              </Text>
            </View>
          ))}
        </View>

        {/* Charts */}
        {CHARTS.map((c) => (
          <View key={c.label} style={[styles.chartCard, { backgroundColor: colors.card }]}>
            <View style={styles.chartHeader}>
              <View style={[styles.chartDot, { backgroundColor: c.color }]} />
              <Text style={[styles.chartLabel, { color: colors.foreground }]}>{c.label}</Text>
            </View>
            <MiniBarChart data={makeData(c.key)} color={c.color} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },

  toggle: {
    flexDirection: "row",
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  toggleBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statCard: {
    width: "47%",
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
  statDot: { width: 8, height: 8, borderRadius: 4 },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },

  chartCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },
  chartHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  chartDot: { width: 8, height: 8, borderRadius: 4 },
  chartLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
