const { test, expect } = require("@playwright/test");

const MISSIONS = [
  { a: 15, ab: 10, b: 8, none: 7, union: 33 },
  { a: 34, ab: 28, b: 27, none: 11, union: 89 },
  { a: 40, b: 30, c: 25, ab: 30, ac: 25, bc: 20, abc: 25, none: 5, union: 195 },
];

async function solveMission(page, values) {
  for (const [key, value] of Object.entries(values)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  await page.locator("#next-button").click();
}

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
  await page.addInitScript(() => {
    let state = 682 >>> 0;
    Math.random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
  for (const mission of MISSIONS) {
    await solveMission(page, mission);
  }

  await expect(page.locator("#diagram-mode")).toHaveText("3 CONJUNTOS");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(await smallTargets(page)).toEqual([]);
});
