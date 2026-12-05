const { test, expect } = require("@playwright/test");

test("inicia a investigação e resolve a primeira missão", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Clube Escolar" })).toBeVisible();
  await expect(page.getByText("O mistério da quadra")).toBeVisible();

  const answer = { a: 15, ab: 10, b: 8, none: 7, union: 33 };
  for (const [key, value] of Object.entries(answer)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }

  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  await expect(page.locator("#score")).toHaveText("300");
  await expect(page.locator("#next-button")).toBeEnabled();
  await expect(page.locator("#explanation")).toBeVisible();
  await expect(page.locator("#next-button")).toContainText("Próxima Missão");
  expect(pageErrors).toEqual([]);
});

test("pausa o relógio ao abrir a ajuda e retoma ao fechar", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
  const timer = page.locator("#timer");
  await expect(timer).toHaveText("00:00");
  await page.getByRole("button", { name: "Abrir ajuda" }).click();
  await expect(page.locator("#help-dialog")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Fechar ajuda" }).click();
  await expect(page.locator("#help-dialog")).not.toBeVisible();
  await expect(timer).toHaveText("00:00");
});
