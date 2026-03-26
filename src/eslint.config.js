import eslint from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** Workspace root (`src/`), where `tsconfig.json` lives. */
const workspaceRoot = dirname(fileURLToPath(import.meta.url));

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "coverage/**",
      "eslint.config.js",
      "**/vite.config.ts",
      "packages/web/playwright.config.ts",
      "packages/mobile/babel.config.js",
      "packages/mobile/metro.config.js",
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: workspaceRoot,
      },
      globals: {
        ...globals.node,
      },
    },
  },
  {
    files: ["tests/**/*.ts", "packages/**/*.test.ts", "vitest.config.ts"],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    files: ["packages/web/**/*.ts", "packages/web/**/*.tsx"],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
  {
    files: ["packages/mobile/**/*.ts", "packages/mobile/**/*.tsx"],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
);
