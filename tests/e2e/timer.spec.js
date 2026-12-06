/**
 * Comportamento do relógio no desafio: duração por quantidade de conjuntos,
 * aviso de 10 segundos, expiração e troca de caso.
 */
const { test, expect } = require("@playwright/test");
const { MISSIONS, installSeed, solveMission, startGame } = require("./helpers.cjs");

test("aplica 90s ao desafio de três conjuntos e 60s ao de dois", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await installSeed(page);
  await startGame(page);
  await expect(page.locator("#timer-bar")).toBeHidden();
  await expect(page.locator("#timer")).toHaveText("00:00");

  for (const mission of MISSIONS) {
    await solveMission(page, mission);
  }

  await expect(page.locator("#diagram-mode")).toHaveText("3 CONJUNTOS");
  await expect(page.locator("#timer")).toHaveText("01:30");
  await expect(page.locator("#timer-bar")).toBeVisible();
  await expect(page.locator("#timer-progress")).toHaveCSS("width", /[1-9]/);

  await page.clock.fastForward(80000);
  await expect(page.locator("#timer")).toHaveText("00:10");
  await expect(page.locator(".timer-stat")).toHaveClass(/urgent/);
  await expect(page.locator("#timer-announcement")).toContainText("10 segundos");
  const progress = await page
    .locator("#timer-progress")
    .evaluate((element) => parseFloat(element.style.width));
  expect(progress).toBeGreaterThan(0);
  expect(progress).toBeLessThan(20);

  await page.clock.fastForward(10000);
  await expect(page.locator("#timer")).toHaveText("00:00");
  await expect(page.locator("#feedback")).toContainText("Tempo esgotado");
  await expect(page.locator("#next-button")).toBeEnabled();

  await page.locator("#next-button").click();
  await expect(page.locator("#diagram-mode")).toHaveText("2 CONJUNTOS");
  await expect(page.locator("#timer")).toHaveText("01:00");
});
