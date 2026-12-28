import { defineConfig, globalIgnores } from "eslint/config";
import core from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";
export default defineConfig([
  ...core,
  ...typescript,
  globalIgnores([".next/**", ".design/**", "reports/**", "next-env.d.ts"]),
  {
    files: ["components/Media.tsx", "components/rebuild/Picture.tsx", "components/rebuild/StayArt.tsx"],
    // Original assets are optimized offline into responsive WebP sets.
    rules: { "@next/next/no-img-element": "off" },
  },
]);
