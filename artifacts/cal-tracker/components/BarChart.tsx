import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Rect, G } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

interface BarData {
  label: string;
  value: number;
}

interface BarChartProps {
  data: BarData[];
  height?: number;
  barColor?: string;
  goal?: number;
}

export function BarChart({ data, height = 120, barColor, goal }: BarChartProps) {
  const colors = useColors();
  const color = barColor ?? colors.primary;
  const maxVal = Math.max(...data.map((d) => d.value), goal ?? 0, 1);
  const chartWidth = data.length * 36;
  const barWidth = 20;

  return (
    <View>
      <Svg width={chartWidth} height={height}>
        <G>
          {data.map((item, i) => {
            const barHeight = Math.max((item.value / maxVal) * (height - 8), item.value > 0 ? 3 : 0);
            const x = i * 36 + 8;
            const y = height - barHeight;
            return (
              <Rect
                key={i}
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={6}
                fill={item.value === 0 ? colors.border : color}
              />
            );
          })}
        </G>
      </Svg>
      <View style={styles.labels}>
        {data.map((item, i) => (
          <View key={i} style={styles.labelContainer}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: {
    flexDirection: "row",
    marginTop: 4,
  },
  labelContainer: {
    width: 36,
    alignItems: "center",
  },
  label: {
    fontSize: 10,
  },
});
