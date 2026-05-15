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
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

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
    Alert.alert("Log Out", "Are you sure you want to log out?", [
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
        <View style={[styles.header, { paddingTop: topPad + 16 }]}>
          <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
        </View>

        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.card }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0).toUpperCase() ?? "U"}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.profileName, { color: colors.foreground }]}>{user?.name}</Text>
            <Text style={[styles.profileEmail, { color: colors.mutedForeground }]}>{user?.email}</Text>
          </View>
        </View>

        {/* Daily Goals */}
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DAILY GOALS</Text>
        <View style={[styles.goalsCard, { backgroundColor: colors.card }]}>
          <GoalRow
            label="Calories"
            value={calorieGoal}
            onChange={setCalorieGoal}
            unit="kcal"
            color={colors.primary}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <GoalRow
            label="Protein"
            value={proteinGoal}
            onChange={setProteinGoal}
            unit="g"
            color={colors.protein}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <GoalRow
            label="Carbs"
            value={carbsGoal}
            onChange={setCarbsGoal}
            unit="g"
            color={colors.carbs}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <GoalRow
            label="Fat"
            value={fatGoal}
            onChange={setFatGoal}
            unit="g"
            color={colors.fat}
          />
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.saveBtnText}>Save Goals</Text>
          )}
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: colors.card }]}
          onPress={handleLogout}
          activeOpacity={0.85}
        >
          <Feather name="log-out" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function GoalRow({
  label,
  value,
  onChange,
  unit,
  color,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  unit: string;
  color: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.goalRow}>
      <View style={[styles.goalDot, { backgroundColor: color }]} />
      <Text style={[styles.goalLabel, { color: colors.foreground }]}>{label}</Text>
      <View style={styles.goalInput}>
        <TextInput
          style={[styles.goalValue, { color: colors.foreground }]}
          value={value}
          onChangeText={onChange}
          keyboardType="number-pad"
          selectTextOnFocus
        />
        <Text style={[styles.goalUnit, { color: colors.mutedForeground }]}>{unit}</Text>
      </View>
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
  avatarText: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  profileInfo: { gap: 3 },
  profileName: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  profileEmail: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginHorizontal: 20,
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
  goalDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  goalLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  goalInput: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  goalValue: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    minWidth: 50,
    textAlign: "right",
  },
  goalUnit: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  divider: {
    height: 1,
  },
  saveBtn: {
    marginHorizontal: 16,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  saveBtnText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  logoutBtn: {
    marginHorizontal: 16,
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
});
