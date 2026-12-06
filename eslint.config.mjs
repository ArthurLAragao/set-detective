/**
 * Regras de análise estática do projeto.
 * Os arquivos do jogo rodam no navegador; testes e configurações rodam no Node.
 */
import js from "@eslint/js";
import globals from "globals";

export default [
  {
    // Pastas geradas e documentação não passam pela análise estática.
    ignores: [
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "docs/**",
      "package-lock.json",
    ],
  },
  js.configs.recommended,
  {
    // Código do jogo: sintaxe moderna, escopo global do navegador e Node nos testes de módulo.
    files: ["js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      eqeqeq: "error",
      "no-var": "error",
      "prefer-const": "error",
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
  },
  {
    // Testes e configurações usam CommonJS e podem escrever no console.
    files: ["tests/**/*.cjs", "tests/**/*.js", "playwright.config.cjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      "no-console": "off",
    },
  },
];
