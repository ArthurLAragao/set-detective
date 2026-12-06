/**
 * Acessibilidade automatizada com axe e verificação manual de foco.
 * Cobre WCAG A/AA nas telas, nos diálogos e na explicação.
 */
const { test, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

/** Executa o axe com as regras WCAG 2.0 e 2.1 níveis A e AA. */
async function scan(page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  return results.violations;
}

test("não tem violações WCAG A/AA nas telas e diálogos principais", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  expect(await scan(page)).toEqual([]);

  await page.locator('[data-action="how"]').first().click();
  expect(await scan(page)).toEqual([]);
  await page.locator("#how-screen .back-link").click();

  await page.locator('[data-action="theory"]').first().click();
  expect(await scan(page)).toEqual([]);
  await page.locator("#theory-screen .back-link").click();

  await page.getByRole("button", { name: "Jogar", exact: true }).click();
  expect(await scan(page)).toEqual([]);

  await page.locator(".help-button").click();
  expect(await scan(page)).toEqual([]);
  await page.keyboard.press("Escape");

  await page.locator("#hint-bottom").click();
  expect(await scan(page)).toEqual([]);
  await page.keyboard.press("Escape");

  await page.evaluate(() => {
    window.SD.render.renderResults({
      score: 1120,
      accuracy: 80,
      accuracyDetail: "12 de 15 verificações",
      best: { title: "Festa de Lançamento" },
      bestDetail: "Festa de Lançamento · 2min 14s",
      personalMessage: "Você seguiu as pistas com método.",
      missions: [
        { title: "Clube Escolar", points: 300 },
        { title: "Redes Sociais", points: 270 },
        { title: "Festa de Lançamento", points: 280 },
      ],
      finalHits: 4,
    });
    for (const id of ["start-screen", "how-screen", "theory-screen", "game-screen"]) {
      document.getElementById(id).hidden = true;
    }
    document.getElementById("results-screen").hidden = false;
  });
  expect(await scan(page)).toEqual([]);
});

test("move o foco para títulos, explicação e de volta ao fechar diálogos", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();

  await page.locator('[data-action="how"]').first().click();
  await expect(page.locator("#how-title")).toBeFocused();
  await page.locator("#how-screen .back-link").click();
  await expect(page.locator("#start-title")).toBeFocused();

  await page.locator('[data-action="theory"]').first().click();
  await expect(page.locator("#theory-title")).toBeFocused();
  await page.locator("#theory-screen .back-link").click();
  await expect(page.locator("#start-title")).toBeFocused();

  await page.getByRole("button", { name: "Jogar", exact: true }).click();
  await expect(page.locator("#case-title")).toBeFocused();

  await page.locator(".help-button").click();
  await expect(page.locator("#help-dialog")).toBeVisible();
  expect(await page.evaluate(() => document.activeElement?.closest("dialog")?.id || "")).toBe(
    "help-dialog"
  );
  await page.keyboard.press("Escape");
  await expect(page.locator("#help-dialog")).toBeHidden();
  await expect(page.locator(".help-button")).toBeFocused();

  await page.locator("#hint-bottom").click();
  await expect(page.locator("#hint-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#hint-dialog")).toBeHidden();
  await expect(page.locator("#hint-bottom")).toBeFocused();

  const answer = { a: 15, ab: 10, b: 8, none: 7, union: 33 };
  for (const [key, value] of Object.entries(answer)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  await expect(page.locator("#explanation-title")).toBeFocused();

  await page.locator("#next-button").click();
  await expect(page.locator("#case-title")).toBeFocused();
});
