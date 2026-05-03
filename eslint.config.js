import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "node_modules/",
      "dist/",
      "miniprogram_dist/",
      "cloudfunctions/**/node_modules/",
      "**/*.json"
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-empty-object-type": "off"
    }
  },
  {
    files: ["eslint.config.js"],
    languageOptions: {
      globals: {
        console: "readonly"
      }
    }
  }
);
