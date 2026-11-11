import { useColorScheme } from "react-native";

import { colors, type ColorToken, type ThemePalette } from "@/constants/theme";

export function useThemeColors(): ThemePalette {
  const scheme = useColorScheme();
  const mode = scheme === "dark" ? "dark" : "light";

  return Object.fromEntries(
    (Object.keys(colors) as ColorToken[]).map((token) => [
      token,
      colors[token][mode],
    ]),
  ) as ThemePalette;
}
