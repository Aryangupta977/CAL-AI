import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useUpdateCurrentUser } from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";

const GOAL_FIELDS = [
  { key: "dailyCalorieGoal", label: "Calories", unit: "kcal", icon: "zap" as const, colorKey: "primary" },
  { key: "dailyProteinGoal", label: "Protein", unit: "g", icon: "zap" as const, colorKey: "protein" },
  { key: "dailyCarbsGoal", label: "Carbs", unit: "g", icon: "sun" as const, colorKey: "carbs" },
  { key: "dailyFatGoal", label: "Fat", unit: "g", icon: "droplet" as const, colorKey: "fat" },
] as const;

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout, updateUser } = useAuth();
  const [calorieGoal, setCalorieGoal] = useState(String(user?.dailyCalorieGoal ?? 2000));
  const [proteinGoal, setProteinGoal] = useState(String(user?.dailyProteinGoal ?? 150));
  const [carbsGoal, setCarbsGoal] = useState(String(user?.dailyCarbsGoal ?? 250));
  const [fatGoal, setFatGoal] = useState(String(user?.dailyFatGoal ?? 65));
  const [saving, setSaving] = useState(false);
  const { mutateAsync } = useUpdateCurrentUser();
  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const values: Record<string, string> = {
    dailyCalorieGoal: calorieGoal,
    dailyProteinGoal: proteinGoal,
    dailyCarbsGoal: carbsGoal,
    dailyFatGoal: fatGoal,
  };
  const setters: Record<string, (v: string) => void> = {
    dailyCalorieGoal: setCalorieGoal,
    dailyProteinGoal: setProteinGoal,
    dailyCarbsGoal: setCarbsGoal,
    dailyFatGoal: setFatGoal,
  };

  const fieldColor = (colorKey: string): string => {
    const map: Record<string, string> = {
      primary: colors.primary,
      protein: colors.protein,
      carbs: colors.carbs,
      fat: colors.fat,
    };
    return map[colorKey] ?? colors.primary;
  };

  const handleSave = async () => {
    const goals = {
      dailyCalorieGoal: parseInt(calorieGoal) || 2000,
      dailyProteinGoal: parseInt(proteinGoal) || 150,
      dailyCarbsGoal: parseInt(carbsGoal) || 250,
      dailyFatGoal: parseInt(fatGoal) || 65,
    };
    setSaving(true);
    try {
      const updated = await mutateAsync({ data: goals });
      if (updated) updateUser(updated);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved", "Your goals have been updated!");
    } catch {
      Alert.alert("Error", "Failed to save goals. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          logout();
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPad + 100 }}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad + 12 }]}>
          <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        </View>

        {/* Profile card */}
        <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarLetter}>
              {user?.name?.charAt(0).toUpperCase() ?? "U"}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.foreground }]}>{user?.name}</Text>
            <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>
              {user?.email}
            </Text>
          </View>
          <View style={[styles.profileBadge, { backgroundColor: "#30D15820" }]}>
            <Text style={[styles.profileBadgeText, { color: "#30D158" }]}>Active</Text>
          </View>
        </View>

        {/* Goals section */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DAILY GOALS</Text>
        <View style={[styles.goalsCard, { backgroundColor: colors.card }]}>
          {GOAL_FIELDS.map((field, idx) => {
            const color = fieldColor(field.colorKey);
            return (
              <React.Fragment key={field.key}>
                {idx > 0 && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}
                <View style={styles.goalRow}>
                  <View style={[styles.goalIcon, { backgroundColor: `${color}22` }]}>
                    <Feather name={field.icon} size={15} color={color} />
                  </View>
                  <Text style={[styles.goalLabel, { color: colors.foreground }]}>
                    {field.label}
                  </Text>
                  <View style={styles.goalInputRow}>
                    <TextInput
                      style={[styles.goalInput, { color: colors.foreground }]}
                      value={values[field.key]}
                      onChangeText={setters[field.key]}
                      keyboardType="number-pad"
                      selectTextOnFocus
                    />
                    <Text style={[styles.goalUnit, { color: colors.mutedForeground }]}>
                      {field.unit}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            );
          })}
        </View>

        {/* Save button */}
        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Feather name="check" size={18} color="#FFF" />
              <Text style={styles.saveBtnText}>Save Goals</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Account section */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ACCOUNT</Text>
        <View style={[styles.accountCard, { backgroundColor: colors.card }]}>
          <TouchableOpacity style={styles.accountRow} onPress={handleLogout} activeOpacity={0.75}>
            <View style={[styles.goalIcon, { backgroundColor: "#FF453A22" }]}>
              <Feather name="log-out" size={15} color={colors.destructive} />
            </View>
            <Text style={[styles.accountLabel, { color: colors.destructive }]}>Log Out</Text>
            <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },

  profileCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 24,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarLetter: { fontSize: 22, fontFamily: "Inter_700Bold", color: "#FFF" },
  profileInfo: { flex: 1, gap: 3 },
  profileName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  profileEmail: { fontSize: 13, fontFamily: "Inter_400Regular" },
  profileBadge: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  profileBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  goalsCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  goalRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    gap: 12,
  },
  goalIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  goalLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
  goalInputRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  goalInput: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    minWidth: 52,
    textAlign: "right",
  },
  goalUnit: { fontSize: 13, fontFamily: "Inter_400Regular" },
  divider: { height: 1 },

  saveBtn: {
    marginHorizontal: 16,
    height: 54,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 28,
  },
  saveBtnText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },

  accountCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    gap: 12,
  },
  accountLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
});
