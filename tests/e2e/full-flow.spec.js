/**
 * Partida completa e navegação por teclado.
 * Usa relógio simulado e semente fixa para validar a pontuação máxima de 1.400.
 */
const { test, expect } = require("@playwright/test");
const {
  CHALLENGES,
  MISSIONS,
  installSeed,
  solveChallenge,
  solveMission,
  startGame,
} = require("./helpers.cjs");

test("conclui missões e desafio, mostra o resultado e reinicia", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await installSeed(page);
  await startGame(page);

  for (const mission of MISSIONS) {
    await solveMission(page, mission);
  }

  await expect(page.locator("#diagram-mode")).toHaveText("3 CONJUNTOS");

  for (const challenge of CHALLENGES) {
    await expect(page.locator("#challenge-question")).toContainText(challenge.question.text);
    await solveChallenge(page, challenge.question.answer);
    await page.locator("#next-button").click();
  }

  await expect(page.locator("#results-screen")).toBeVisible();
  await expect(page.locator("#results-title")).toBeFocused();
  await expect(page.locator("#final-score")).toHaveText("1.400");
  await expect(page.locator("#final-accuracy")).toHaveText("100%");
  await expect(page.locator("#accuracy-detail")).toHaveText("8 acertos em 8 verificações");
  await expect(page.locator("#personal-message")).toContainText("Olhar de mestre");
  await expect(page.locator("#result-breakdown")).toContainText("Desafio final");
  await expect(page.locator("#result-breakdown")).toContainText("5/5");
  await expect(page.locator("#result-breakdown")).toContainText("500 pts");

  await page.getByRole("button", { name: "Jogar Novamente" }).click();
  await expect(page.locator("#game-screen")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Clube Escolar" })).toBeVisible();
  await expect(page.locator("#score")).toHaveText("0");
  await expect(page.locator("#timer")).toHaveText("00:00");
  await expect(page.locator("#timer-bar")).toBeHidden();
});

test("inicia, pede dica, verifica e avança usando apenas o teclado", async ({ page }) => {
  await page.goto("/");

  await page.locator("#play-button").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#case-title")).toBeFocused();

  await page.locator("#hint-bottom").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#hint-dialog")).toBeVisible();
  await page.locator("#confirm-hint").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#hint-area")).toContainText("Dicas liberadas · 1 de 4");
  await expect(page.locator("#hint-area")).toBeFocused();

  for (const [key, value] of Object.entries(MISSIONS[0])) {
    await page.locator(`[data-region="${key}"]`).first().focus();
    await page.keyboard.type(String(value));
  }

  await page.locator("#verify-bottom").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  await expect(page.locator("#explanation-title")).toBeFocused();
  await expect(page.locator("#score")).toHaveText("280");

  await page.locator("#next-button").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#case-title")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Redes Sociais" })).toBeVisible();
});
