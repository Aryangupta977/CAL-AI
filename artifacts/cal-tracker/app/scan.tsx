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
import { DonutChart } from "@/components/DonutChart";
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
  const { mutateAsync: createFoodLog } = useCreateFoodLog();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const pickImage = async (useCamera: boolean) => {
    let permission;
    if (useCamera) {
      permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Camera permission is required to scan food.");
        return;
      }
    } else {
      permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Photo library access is required.");
        return;
      }
    }

    const picked = await (useCamera
      ? ImagePicker.launchCameraAsync({
          mediaTypes: "images",
          quality: 0.7,
          base64: true,
        })
      : ImagePicker.launchImageLibraryAsync({
          mediaTypes: "images",
          quality: 0.7,
          base64: true,
        }));

    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      setImageUri(asset.uri);
      setResult(null);

      if (asset.base64) {
        const mimeType = asset.mimeType ?? "image/jpeg";
        const dataUrl = `data:${mimeType};base64,${asset.base64}`;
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
      Alert.alert(
        "Analysis failed",
        (e as Error).message ?? "Could not analyze the image. Please try again.",
      );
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
      Alert.alert("Error", "Failed to save food log. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
          <Feather name="x" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Scan Food</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottomPad + 32 }}
      >
        {/* Image Preview */}
        {imageUri ? (
          <View style={styles.imageContainer}>
            <Image source={{ uri: imageUri }} style={styles.foodImage} resizeMode="cover" />
            {analyzing && (
              <View style={styles.analyzingOverlay}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.analyzingText}>Analyzing nutrition...</Text>
              </View>
            )}
          </View>
        ) : (
          <View
            style={[
              styles.placeholder,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="camera" size={48} color={colors.mutedForeground} />
            <Text style={[styles.placeholderText, { color: colors.mutedForeground }]}>
              Take or pick a photo of your meal
            </Text>
          </View>
        )}

        {/* Camera buttons */}
        {!result && (
          <View style={styles.cameraButtons}>
            <TouchableOpacity
              style={[styles.cameraBtn, { backgroundColor: colors.primary }]}
              onPress={() => pickImage(true)}
              activeOpacity={0.85}
            >
              <Feather name="camera" size={20} color="#FFF" />
              <Text style={styles.cameraBtnText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.galleryBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => pickImage(false)}
              activeOpacity={0.85}
            >
              <Feather name="image" size={20} color={colors.foreground} />
              <Text style={[styles.galleryBtnText, { color: colors.foreground }]}>Gallery</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Nutrition Result */}
        {result && !analyzing && (
          <View style={styles.resultSection}>
            <Text style={[styles.foodName, { color: colors.foreground }]}>{result.foodName}</Text>

            {/* Calories big card */}
            <View style={[styles.caloriesCard, { backgroundColor: colors.card }]}>
              <Feather name="zap" size={20} color={colors.primary} />
              <Text style={[styles.caloriesLabel, { color: colors.mutedForeground }]}>
                Calories
              </Text>
              <Text style={[styles.caloriesValue, { color: colors.foreground }]}>
                {result.calories}
              </Text>
            </View>

            {/* Macros */}
            <View style={styles.macroGrid}>
              <MacroBlock label="Protein" value={result.protein} color={colors.protein} />
              <MacroBlock label="Carbs" value={result.carbs} color={colors.carbs} />
              <MacroBlock label="Fat" value={result.fat} color={colors.fat} />
            </View>

            {/* Health score */}
            <View style={[styles.healthCard, { backgroundColor: colors.card }]}>
              <View style={styles.healthHeader}>
                <Feather name="heart" size={16} color={colors.destructive} />
                <Text style={[styles.healthTitle, { color: colors.foreground }]}>
                  Health Score
                </Text>
                <Text style={[styles.healthScore, { color: colors.foreground }]}>
                  {result.healthScore.toFixed(1)}/10
                </Text>
              </View>
              <View style={[styles.healthBar, { backgroundColor: colors.border }]}>
                <View
                  style={[
                    styles.healthFill,
                    {
                      width: `${result.healthScore * 10}%` as `${number}%`,
                      backgroundColor:
                        result.healthScore >= 7
                          ? colors.success
                          : result.healthScore >= 5
                            ? colors.carbs
                            : colors.destructive,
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
                <View style={styles.ingredientsTags}>
                  {result.ingredients.map((ing, i) => (
                    <View key={i} style={[styles.tag, { backgroundColor: colors.secondary }]}>
                      <Text style={[styles.tagText, { color: colors.secondaryForeground }]}>
                        {ing}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Action buttons */}
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.retakeBtn, { borderColor: colors.border }]}
                onPress={() => {
                  setResult(null);
                  setImageUri(null);
                  setImageBase64(null);
                }}
                activeOpacity={0.85}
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
                  <Text style={styles.saveBtnText}>Done</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function MacroBlock({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.macroBlock, { backgroundColor: colors.card }]}>
      <Text style={[styles.macroLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.macroValue, { color: colors.foreground }]}>{value.toFixed(1)}g</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  imageContainer: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: "hidden",
    height: 260,
    marginBottom: 16,
    position: "relative",
  },
  foodImage: {
    width: "100%",
    height: "100%",
  },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  analyzingText: {
    color: "#FFF",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  placeholder: {
    marginHorizontal: 16,
    height: 200,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    borderWidth: 2,
    borderStyle: "dashed",
    marginBottom: 20,
  },
  placeholderText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    paddingHorizontal: 32,
  },
  cameraButtons: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  cameraBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  cameraBtnText: {
    color: "#FFF",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  galleryBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
  },
  galleryBtnText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  resultSection: {
    paddingHorizontal: 16,
    gap: 12,
  },
  foodName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  caloriesCard: {
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  caloriesLabel: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  caloriesValue: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  macroGrid: {
    flexDirection: "row",
    gap: 10,
  },
  macroBlock: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  macroLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  macroValue: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  healthCard: {
    borderRadius: 16,
    padding: 16,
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
  healthScore: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  healthBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  healthFill: {
    height: "100%",
    borderRadius: 4,
  },
  ingredientsCard: {
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  ingredientsTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  ingredientsTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tag: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  tagText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  retakeBtn: {
    flex: 1,
    height: 50,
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
    flex: 1,
    height: 50,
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
