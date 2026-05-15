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
  loggedAt: string;
  onDelete?: (id: number) => void;
}

export function FoodLogItem({
  id,
  imageData,
  foodName,
  calories,
  protein,
  carbs,
  fat,
  loggedAt,
  onDelete,
}: FoodLogItemProps) {
  const colors = useColors();
  const time = new Date(loggedAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {imageData ? (
        <Image source={{ uri: imageData }} style={styles.image} />
      ) : (
        <View style={[styles.imagePlaceholder, { backgroundColor: colors.muted }]}>
          <Feather name="image" size={20} color={colors.mutedForeground} />
        </View>
      )}
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
            {foodName}
          </Text>
          <Text style={[styles.time, { color: colors.mutedForeground }]}>{time}</Text>
        </View>
        <View style={styles.macroRow}>
          <View style={styles.calRow}>
            <Feather name="zap" size={13} color={colors.primary} />
            <Text style={[styles.calText, { color: colors.foreground }]}>{calories} kcal</Text>
          </View>
          <View style={styles.macros}>
            <MacroBadge label="P" value={Math.round(protein)} color={colors.protein} />
            <MacroBadge label="C" value={Math.round(carbs)} color={colors.carbs} />
            <MacroBadge label="F" value={Math.round(fat)} color={colors.fat} />
          </View>
        </View>
      </View>
      {onDelete && (
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => onDelete(id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="trash-2" size={16} color={colors.mutedForeground} />
        </TouchableOpacity>
      )}
    </View>
  );
}

function MacroBadge({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.macroBadge}>
      <View style={[styles.macroDot, { backgroundColor: color }]} />
      <Text style={[styles.macroText, { color: "#8E8E93" }]}>
        {value}g
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 0,
    gap: 12,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 10,
  },
  imagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    gap: 6,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  macroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  calRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  calText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  macros: {
    flexDirection: "row",
    gap: 8,
  },
  macroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  macroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  macroText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  deleteBtn: {
    padding: 4,
  },
});
