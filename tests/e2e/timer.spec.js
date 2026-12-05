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

test("aplica 90s ao desafio de três conjuntos e 60s ao de dois", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.addInitScript(() => {
    let state = 682 >>> 0;
    Math.random = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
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
