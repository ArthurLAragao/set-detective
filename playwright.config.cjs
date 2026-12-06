/**
 * Configuração do Playwright para os testes de navegador.
 * O servidor estático local é iniciado automaticamente e reutilizado fora da CI.
 */
const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    // Guarda o trace apenas quando um teste falha e é repetido.
    trace: "on-first-retry",
  },
  // Sobe o servidor de arquivos estáticos usado por todos os testes E2E.
  webServer: {
    command: "node tests/server.cjs",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
  // Um único navegador mantém a validação rápida e suficiente para o projeto.
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
