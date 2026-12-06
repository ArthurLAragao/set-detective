/**
 * Responsividade em 320, 390 e 760 px.
 * Exige ausência de rolagem horizontal e alvos de toque com pelo menos 44 px.
 */
const { test, expect } = require("@playwright/test");
const { MISSIONS, installSeed, solveMission, startGame } = require("./helpers.cjs");

/** Lista botões e campos visíveis menores que o alvo mínimo de acessibilidade. */
async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("button, input")]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return (
          style.display !== "none" &&
          style.visibility !== "hidden" &&
          rect.width > 0 &&
          rect.height > 0 &&
          (Math.round(rect.width) < 44 || Math.round(rect.height) < 44)
        );
      })
      .map((element) => ({
        tag: element.tagName,
        id: element.id,
        width: Math.round(element.getBoundingClientRect().width),
        height: Math.round(element.getBoundingClientRect().height),
      }))
  );
}

for (const width of [320, 390, 760]) {
  test(`mantém a tela inicial e o jogo sem rolagem horizontal em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator("#start-title")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );

    await page.getByRole("button", { name: "Jogar", exact: true }).click();
    await expect(page.locator("#case-title")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
    expect(await smallTargets(page)).toEqual([]);
  });
}

test("mantém o desafio de três conjuntos sem rolagem horizontal em 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await installSeed(page);
  await startGame(page);
  for (const mission of MISSIONS) {
    await solveMission(page, mission);
  }

  await expect(page.locator("#diagram-mode")).toHaveText("3 CONJUNTOS");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await smallTargets(page)).toEqual([]);
});
