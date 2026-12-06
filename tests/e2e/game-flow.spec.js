/**
 * Fluxos educacionais da missão: acerto, erro, validação e dicas.
 * Também garante que nenhum erro de JavaScript chega ao console da página.
 */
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

test("explica o erro por categoria sem revelar o gabarito", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();

  const values = { a: 14, ab: 10, b: 8, none: 7, union: 33 };
  for (const [key, value] of Object.entries(values)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
  await page.locator("#verify-bottom").click();
  const feedback = page.locator("#feedback");
  await expect(feedback).toHaveClass(/error/);
  await expect(feedback).toContainText("regiões de um só conjunto");
  await expect(feedback).not.toContainText("A resposta correta");
  await expect(feedback).not.toContainText("15");
  await expect(page.locator("#case-value")).toHaveText("270");
  await expect(page.locator("#score")).toHaveText("0");

  await page.locator('[data-region="a"]').first().fill("15");
  await page.locator("#verify-bottom").click();
  await expect(feedback).toHaveClass(/success/);
  await expect(page.locator("#score")).toHaveText("270");
});

test("bloqueia campos vazios sem descontar pontos", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();

  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toContainText(
    "Preencha todos os campos antes de verificar. Nenhum ponto foi descontado."
  );
  await expect(page.locator("#score")).toHaveText("0");
  await expect(page.locator('[data-region="a"]').first()).toHaveClass(/needs-value/);
  await expect(page.locator('[data-region="a"]').first()).toHaveAttribute("aria-invalid", "true");

  const answer = { a: 15, ab: 10, b: 8, none: 7, union: 33 };
  for (const [key, value] of Object.entries(answer)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  await expect(page.locator("#score")).toHaveText("300");
});

test("confirma o custo da dica e permite reler sem cobrar de novo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar", exact: true }).click();
  await expect(page.locator("#case-value")).toHaveText("300");

  await page.locator("#hint-bottom").click();
  await expect(page.locator("#hint-dialog")).toBeVisible();
  await expect(page.locator("#hint-dialog-cost")).toContainText("−20 pts");
  await expect(page.locator("#hint-dialog-cost")).toContainText("300 → 280");
  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page.locator("#hint-dialog")).not.toBeVisible();
  await expect(page.locator("#hint-area")).toBeHidden();
  await expect(page.locator("#case-value")).toHaveText("300");

  for (let index = 1; index <= 4; index++) {
    await page.locator("#hint-bottom").click();
    await expect(page.locator("#hint-dialog")).toBeVisible();
    await page.locator("#confirm-hint").click();
    await expect(page.locator("#hint-dialog")).not.toBeVisible();
    await expect(page.locator("#hint-area")).toContainText(`Dicas liberadas · ${index} de 4`);
  }
  await expect(page.locator("#case-value")).toHaveText("220");

  await page.locator("#hint-bottom").click();
  await expect(page.locator("#hint-dialog")).not.toBeVisible();
  await expect(page.locator("#hint-area")).toContainText("Dicas liberadas · 4 de 4");
  await expect(page.locator("#hint-area")).toContainText(
    "Reler dicas já liberadas não custa pontos."
  );

  const answer = { a: 15, ab: 10, b: 8, none: 7, union: 33 };
  for (const [key, value] of Object.entries(answer)) {
    await page.locator(`[data-region="${key}"]`).first().fill(String(value));
  }
  await page.locator("#verify-bottom").click();
  await expect(page.locator("#feedback")).toHaveClass(/success/);
  await expect(page.locator("#score")).toHaveText("220");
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
