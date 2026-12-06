/**
 * Verificação rápida de carregamento pelo servidor local e por file://.
 * Confirma que a abertura funciona nos dois modos de execução do jogo.
 */
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { test, expect } = require("@playwright/test");

test("carrega a tela inicial no servidor local", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Set Detective/);
  await expect(page.getByRole("heading", { name: /Set Detective/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Jogar", exact: true })).toBeVisible();
});

test("carrega a tela inicial diretamente por file://", async ({ page }) => {
  const url = pathToFileURL(path.resolve(__dirname, "../../index.html")).href;
  await page.goto(url);
  await expect(page.getByRole("heading", { name: /Set Detective/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Jogar", exact: true })).toBeVisible();
});
