import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
for (const width of [1440, 390]) {
  test("Navegação " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("http://127.0.0.1:3042/previa");
    await expect(page.locator(".recharts-area-curve")).toBeVisible();
    await page.screenshot({
      path: "/tmp/p4-" + width + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByRole("combobox").selectOption("30");
    await page.getByText("156").waitFor();
    await page.getByText("Ver classificação").click();
    await expect(page.locator("h1")).toHaveText("Performance Week");
    if (width < 1100) await page.getByLabel("Menu", { exact: true }).click();
    await page.getByText("Ranking de testes", { exact: true }).click();
    await expect(page.locator("h1")).toHaveText("Ranking de testes");
    await page.getByText("Power Test 1.0").click();
    await page.getByRole("button", { name: "Fitness" }).click();
    await expect(
      page.getByRole("heading", { name: /Masculino|Feminino/ }),
    ).toHaveCount(2);
    await expect(page.locator("button[aria-pressed=true]")).toHaveText(
      "Fitness",
    );
    await page.screenshot({
      path: "/tmp/rank-" + width + ".png",
      fullPage: true,
    });
  });
}
test("Acesso administrativo", async ({ page, context, request }) => {
  const url = "http://127.0.0.1:3042";
  await context.addCookies([{ name: "p4_session", value: "invalid", url }]);
  await page.goto(url);
  await expect(page.getByText("Entrar com Google")).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);
  const headers = { origin: url, "x-p4-action": "session" };
  expect((await request.post(url + "/api/session", { headers })).status()).toBe(
    401,
  );
  expect(
    (
      await request.post(url + "/api/session", {
        headers: { ...headers, origin: "https://example.org" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (await request.delete(url + "/api/session", { headers })).status(),
  ).toBe(200);
});
test("Busca de alunos e acesso restrito", async ({ page, request }) => {
  const url = "http://127.0.0.1:3042";
  expect((await request.get(url + "/api/students")).status()).toBe(401);
  await page.goto(url + "/previa#alunos");
  const field = page.getByRole("searchbox");
  await field.fill("béatriz");
  await expect(page.getByText("1 de 8 alunos")).toBeVisible();
  await field.fill("aluno0@");
  await expect(page.getByText("Marina Costa")).toBeVisible();
  await field.fill("inexistente");
  await expect(page.getByText("Nenhum aluno encontrado.")).toBeVisible();
});
for (const width of [1440, 390]) {
  test("Ordenação dos alunos " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("http://127.0.0.1:3042/previa#alunos");
    const first = page.locator("article b").first();
    await expect(first).toHaveText("Ana Martins");
    await page.getByRole("searchbox").fill("aluno");
    for (const [column, desc, asc] of [
      ["Aluno", "Rafael Mendes", "Ana Martins"],
      ["Cadastro", "Pedro Nunes", "Marina Costa"],
      ["Último login", "Marina Costa", "Pedro Nunes"],
    ]) {
      const button = page.getByRole("button", {
        name: new RegExp("^" + column + ","),
      });
      for (const [direction, name] of [
        ["decrescente", desc],
        ["crescente", asc],
      ]) {
        await button.click();
        await expect(button).toHaveAccessibleName(
          column + ", ordem " + direction,
        );
        await expect(first).toHaveText(name);
      }
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
test("Iniciais na lista de alunos", async ({ page }) => {
  await page.goto("http://127.0.0.1:3042/previa#alunos");
  await page.getByRole("searchbox").fill("Marina Costa");
  await expect(page.locator("article .avatar")).toHaveText("MC");
});
for (const width of [1440, 390]) {
  test("Ficha do aluno " + width, async ({ page, request }) => {
    const base = "http://127.0.0.1:3042";
    expect((await request.get(base + "/api/students/demo-0")).status()).toBe(
      401,
    );
    await page.setViewportSize({ width, height: 950 });
    await page.goto(base + "/previa#alunos");
    await page.getByRole("searchbox").fill("marina");
    await page.getByText("Marina Costa").click();
    await expect(page.getByText("Atividades recentes")).toBeVisible();
    await page.getByRole("button", { name: "Hipertrofia" }).click();
    await expect(page.locator(".recharts-area-curve")).toHaveCount(2);
    await page.screenshot({
      path: "/tmp/profile-" + width + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByLabel("Exercício").selectOption("Supino");
    await expect(page.getByText(/O gráfico aparece/)).toBeVisible();
    await page.getByRole("button", { name: "Condicionamento" }).click();
    await expect(page.getByText("Histórico · 4")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page
      .getByLabel("Categoria e divisão")
      .selectOption("Fitness · Feminino");
    await expect(page.getByText("Histórico · 1")).toBeVisible();
    await page.getByText("Voltar aos alunos").click();
    await expect(page.getByRole("searchbox")).toHaveValue("marina");
  });
}
