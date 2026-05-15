import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { useColors } from "@/hooks/useColors";
import { useCreateFoodLog } from "@workspace/api-client-react";
import * as Haptics from "expo-haptics";
import { useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface NutritionResult {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  healthScore: number;
  ingredients: string[];
}

type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";

const MEAL_TYPES: { label: MealType; icon: string }[] = [
  { label: "Breakfast", icon: "☀️" },
  { label: "Lunch", icon: "🥗" },
  { label: "Dinner", icon: "🌙" },
  { label: "Snack", icon: "🍿" },
];

async function getStoredToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem("@cal_tracker_token");
  } catch {
    return null;
  }
}

const BASE_URL = process.env["EXPO_PUBLIC_DOMAIN"]
  ? `https://${process.env["EXPO_PUBLIC_DOMAIN"]}`
  : "";

function CornerBrackets({ color }: { color: string }) {
  const size = 24;
  const thickness = 3;
  const corner: Record<string, object> = {
    tl: { top: 0, left: 0, borderTopWidth: thickness, borderLeftWidth: thickness },
    tr: { top: 0, right: 0, borderTopWidth: thickness, borderRightWidth: thickness },
    bl: { bottom: 0, left: 0, borderBottomWidth: thickness, borderLeftWidth: thickness },
    br: { bottom: 0, right: 0, borderBottomWidth: thickness, borderRightWidth: thickness },
  };
  return (
    <>
      {Object.entries(corner).map(([key, style]) => (
        <View
          key={key}
          style={[
            styles.corner,
            { width: size, height: size, borderColor: color },
            style,
          ]}
        />
      ))}
    </>
  );
}

function healthScoreColor(score: number): string {
  if (score >= 8) return "#30D158";
  if (score >= 6) return "#FFD60A";
  if (score >= 4) return "#FF9F0A";
  return "#FF453A";
}

export default function ScanScreen() {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<NutritionResult | null>(null);
  const [mealType, setMealType] = useState<MealType>("Snack");
  const { mutateAsync: createFoodLog } = useCreateFoodLog();
  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const pickImage = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission needed",
        useCamera ? "Camera access is required." : "Photo library access is required.",
      );
      return;
    }

    const picked = await (useCamera
      ? ImagePicker.launchCameraAsync({ mediaTypes: "images", quality: 0.75, base64: true })
      : ImagePicker.launchImageLibraryAsync({ mediaTypes: "images", quality: 0.75, base64: true }));

    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      setImageUri(asset.uri);
      setResult(null);
      if (asset.base64) {
        const mime = asset.mimeType ?? "image/jpeg";
        const dataUrl = `data:${mime};base64,${asset.base64}`;
        setImageBase64(dataUrl);
        analyzeImage(dataUrl);
      }
    }
  };

  const analyzeImage = async (base64: string) => {
    setAnalyzing(true);
    try {
      const token = await getStoredToken();
      const response = await fetch(`${BASE_URL}/api/food-logs/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ imageBase64: base64 }),
      });
      if (!response.ok) {
        const err = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Analysis failed");
      }
      const data = (await response.json()) as NutritionResult;
      setResult(data);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Analysis failed", (e as Error).message ?? "Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!result) return;
    setSaving(true);
    try {
      await createFoodLog({
        data: {
          imageData: imageBase64 ?? undefined,
          foodName: result.foodName,
          calories: result.calories,
          protein: result.protein,
          carbs: result.carbs,
          fat: result.fat,
          healthScore: result.healthScore,
          ingredients: result.ingredients,
        },
      });
      await queryClient.invalidateQueries();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      Alert.alert("Error", "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="chevron-left" size={26} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Scan Food</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPad + 40 }}
      >
        {/* ── Viewfinder / Image preview ── */}
        {result ? (
          <View style={styles.resultImageContainer}>
            {imageUri && (
              <Image source={{ uri: imageUri }} style={styles.resultImage} resizeMode="cover" />
            )}
          </View>
        ) : (
          <View style={[styles.viewfinder, { backgroundColor: "#1A1A1C" }]}>
            {imageUri ? (
              <>
                <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFillObject} />
                {analyzing && (
                  <View style={styles.analyzingOverlay}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.analyzingText}>Analyzing nutrition...</Text>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.viewfinderContent}>
                <Feather name="camera-off" size={36} color="#555" />
                <Text style={styles.viewfinderText}>Take a photo of your meal</Text>
              </View>
            )}
            <CornerBrackets color={colors.primary} />
          </View>
        )}

        {/* ── Meal type (only before result) ── */}
        {!result && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Meal type</Text>
            <View style={styles.mealTypeRow}>
              {MEAL_TYPES.map((m) => {
                const active = mealType === m.label;
                return (
                  <TouchableOpacity
                    key={m.label}
                    style={[
                      styles.mealPill,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setMealType(m.label)}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.mealPillEmoji}>{m.icon}</Text>
                    <Text
                      style={[
                        styles.mealPillLabel,
                        { color: active ? "#FFF" : colors.mutedForeground },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Add photo</Text>
            <TouchableOpacity
              style={[styles.takePhotoBtn, { backgroundColor: colors.primary }]}
              onPress={() => pickImage(true)}
              activeOpacity={0.85}
            >
              <Feather name="camera" size={20} color="#FFF" />
              <Text style={styles.takeBtnText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.libraryBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => pickImage(false)}
              activeOpacity={0.85}
            >
              <Feather name="image" size={18} color={colors.mutedForeground} />
              <Text style={[styles.libraryBtnText, { color: colors.foreground }]}>
                Choose from Library
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── Nutrition Result ── */}
        {result && !analyzing && (
          <View style={styles.resultSection}>
            <View style={styles.resultTitleRow}>
              <Text style={[styles.resultFoodName, { color: colors.foreground }]}>
                {result.foodName}
              </Text>
              <View
                style={[
                  styles.healthBadge,
                  { backgroundColor: `${healthScoreColor(result.healthScore)}22` },
                ]}
              >
                <Text style={[styles.healthScore, { color: healthScoreColor(result.healthScore) }]}>
                  {result.healthScore.toFixed(0)}/10
                </Text>
              </View>
            </View>

            {/* Calorie big card */}
            <View style={[styles.bigCalCard, { backgroundColor: colors.card }]}>
              <View style={styles.bigCalLeft}>
                <Feather name="zap" size={20} color={colors.primary} />
                <Text style={[styles.bigCalLabel, { color: colors.mutedForeground }]}>
                  Calories
                </Text>
              </View>
              <Text style={[styles.bigCalValue, { color: colors.foreground }]}>
                {result.calories}
              </Text>
            </View>

            {/* Macro grid */}
            <View style={styles.macroGrid}>
              <NutrientBlock
                label="Protein"
                value={result.protein}
                color={colors.protein}
                icon="zap"
              />
              <NutrientBlock
                label="Carbs"
                value={result.carbs}
                color={colors.carbs}
                icon="sun"
              />
              <NutrientBlock
                label="Fat"
                value={result.fat}
                color={colors.fat}
                icon="droplet"
              />
            </View>

            {/* Health bar */}
            <View style={[styles.healthCard, { backgroundColor: colors.card }]}>
              <View style={styles.healthHeader}>
                <Feather name="heart" size={15} color={healthScoreColor(result.healthScore)} />
                <Text style={[styles.healthTitle, { color: colors.foreground }]}>
                  Health Score
                </Text>
                <Text
                  style={[styles.healthScoreText, { color: healthScoreColor(result.healthScore) }]}
                >
                  {result.healthScore.toFixed(1)}/10
                </Text>
              </View>
              <View style={[styles.healthBarBg, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.healthBarFill,
                    {
                      width: `${result.healthScore * 10}%` as `${number}%`,
                      backgroundColor: healthScoreColor(result.healthScore),
                    },
                  ]}
                />
              </View>
            </View>

            {/* Ingredients */}
            {result.ingredients.length > 0 && (
              <View style={[styles.ingredientsCard, { backgroundColor: colors.card }]}>
                <Text style={[styles.ingredientsTitle, { color: colors.foreground }]}>
                  Ingredients
                </Text>
                <View style={styles.tagsWrap}>
                  {result.ingredients.map((ing, i) => (
                    <View key={i} style={[styles.tag, { backgroundColor: colors.secondary }]}>
                      <Text style={[styles.tagText, { color: colors.mutedForeground }]}>{ing}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Actions */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.retakeBtn, { borderColor: colors.border }]}
                onPress={() => {
                  setResult(null);
                  setImageUri(null);
                  setImageBase64(null);
                }}
                activeOpacity={0.8}
              >
                <Text style={[styles.retakeBtnText, { color: colors.foreground }]}>Try Again</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  { backgroundColor: colors.primary, opacity: saving ? 0.7 : 1 },
                ]}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Log Meal</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function NutrientBlock({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: number;
  color: string;
  icon: "zap" | "sun" | "droplet";
}) {
  const colors = useColors();
  return (
    <View style={[styles.nutrientBlock, { backgroundColor: colors.card }]}>
      <View style={[styles.nutrientIconBg, { backgroundColor: `${color}22` }]}>
        <Feather name={icon} size={16} color={color} />
      </View>
      <Text style={[styles.nutrientValue, { color: colors.foreground }]}>
        {value.toFixed(1)}g
      </Text>
      <Text style={[styles.nutrientLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },

  /* Viewfinder */
  viewfinder: {
    marginHorizontal: 20,
    borderRadius: 20,
    height: 240,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    position: "relative",
  },
  viewfinderContent: {
    alignItems: "center",
    gap: 12,
  },
  viewfinderText: {
    color: "#555",
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  analyzingText: {
    color: "#FFF",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  corner: {
    position: "absolute",
    borderRadius: 4,
  },

  /* Meal type */
  sectionLabel: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  mealTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  mealPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  mealPillEmoji: {
    fontSize: 14,
  },
  mealPillLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },

  /* Photo buttons */
  takePhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginHorizontal: 20,
    height: 54,
    borderRadius: 16,
    marginBottom: 12,
  },
  takeBtnText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  libraryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginHorizontal: 20,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
  },
  libraryBtnText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },

  /* Result */
  resultImageContainer: {
    marginHorizontal: 20,
    borderRadius: 20,
    overflow: "hidden",
    height: 200,
    marginBottom: 16,
  },
  resultImage: {
    width: "100%",
    height: "100%",
  },
  resultSection: {
    paddingHorizontal: 16,
    gap: 12,
  },
  resultTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  resultFoodName: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    flex: 1,
    marginRight: 10,
  },
  healthBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  healthScore: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
  },
  bigCalCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bigCalLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  bigCalLabel: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  bigCalValue: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
  },
  macroGrid: {
    flexDirection: "row",
    gap: 10,
  },
  nutrientBlock: {
    flex: 1,
    borderRadius: 16,
    padding: 14,
    gap: 6,
  },
  nutrientIconBg: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  nutrientValue: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  nutrientLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  healthCard: {
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  healthHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  healthTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  healthScoreText: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
  healthBarBg: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  healthBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  ingredientsCard: {
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  ingredientsTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tag: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  retakeBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  retakeBtnText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  saveBtn: {
    flex: 2,
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  saveBtnText: {
    color: "#FFF",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
