import colors from "@/constants/colors";

/**
 * Always returns the dark palette to match the CalAI dark-first design.
 */
export function useColors() {
  return { ...colors.dark, radius: colors.radius };
}
