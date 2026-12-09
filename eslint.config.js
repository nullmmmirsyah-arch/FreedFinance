// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      "dist/*",
      ".expo/*",
      "node_modules/*",
      "convex/_generated/*",
      ".agents/*",
    ],
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // Impor tipe tidak boleh ikut ke bundle runtime.
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      // Log debug hanya boleh lewat gerbang __DEV__.
      "no-console": "error",
    },
  },
  {
    files: ["__tests__/**/*.{ts,mjs}", "scripts/**/*.mjs"],
    rules: {
      "no-console": "off",
    },
  },
]);
