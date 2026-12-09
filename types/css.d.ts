// Side-effect CSS imports (e.g. `import "../../global.css"`) are resolved by
// Metro at runtime. Declared here so `tsc` also works in CI, where Expo's
// generated `expo-env.d.ts` is absent because it is gitignored.
declare module "*.css";
