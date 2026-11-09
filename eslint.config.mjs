import tseslint from "typescript-eslint";
export default tseslint.config(
  { ignores: ["implementation/**", ".next/**", "dist/**", "release/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["desktop/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
);
