import tseslint from "typescript-eslint";
export default [
  ...tseslint.configs.recommended,
  { rules: { "no-console": "error" } },
];
