import React from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";

interface FoodLogItemProps {
  id: number;
  imageData?: string | null;
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  healthScore?: number;
  loggedAt: string;
  onDelete?: (id: number) => void;
}

function healthScoreColor(score: number): string {
  if (score >= 8) return "#30D158";
  if (score >= 6) return "#FFD60A";
  if (score >= 4) return "#FF9F0A";
  return "#FF453A";
}

export function FoodLogItem({
  id,
  imageData,
  foodName,
  calories,
  protein,
  carbs,
  fat,
  healthScore,
  loggedAt,
  onDelete,
}: FoodLogItemProps) {
  const colors = useColors();
  const time = new Date(loggedAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const scoreColor = healthScore ? healthScoreColor(healthScore) : colors.mutedForeground;

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onLongPress={() => onDelete?.(id)}
      style={[styles.container, { backgroundColor: colors.card }]}
    >
      {imageData ? (
        <Image source={{ uri: imageData }} style={styles.image} />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: colors.secondary }]}>
          <Feather name="image" size={20} color={colors.mutedForeground} />
        </View>
      )}

      <View style={styles.content}>
        {/* Top row: name + time */}
        <View style={styles.topRow}>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
            {foodName}
          </Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>{time}</Text>
        </View>

        {/* Calories row */}
        <View style={styles.calRow}>
          <Feather name="zap" size={12} color={colors.primary} />
          <Text style={[styles.calText, { color: colors.foreground }]}>{calories} kcal</Text>
        </View>

        {/* Macros row */}
        <View style={styles.macroRow}>
          <MacroChip icon="zap" value={Math.round(protein)} color={colors.protein} />
          <Text style={[styles.dot, { color: colors.mutedForeground }]}>•</Text>
          <MacroChip icon="sun" value={Math.round(carbs)} color={colors.carbs} />
          <Text style={[styles.dot, { color: colors.mutedForeground }]}>•</Text>
          <MacroChip icon="droplet" value={Math.round(fat)} color={colors.fat} />
        </View>
      </View>

      {/* Health score */}
      {healthScore !== undefined && (
        <View style={styles.scoreContainer}>
          <Text style={[styles.score, { color: scoreColor }]}>
            {healthScore.toFixed(0)}/10
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function MacroChip({
  icon,
  value,
  color,
}: {
  icon: "zap" | "sun" | "droplet";
  value: number;
  color: string;
}) {
  return (
    <View style={styles.macroChip}>
      <Feather name={icon} size={11} color={color} />
      <Text style={[styles.macroText, { color: "#8E8E93" }]}>{value}g</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  image: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  imagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    gap: 4,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    marginRight: 6,
  },
  time: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  calRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  calText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  macroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  macroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  macroText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  dot: {
    fontSize: 10,
  },
  scoreContainer: {
    alignItems: "flex-end",
    justifyContent: "center",
    minWidth: 32,
  },
  score: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
});
